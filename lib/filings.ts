import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import { Command } from "@langchain/langgraph";
import { Pool } from "pg";
import { createExplainer } from "./agent/explain";
import { createModelReader, demoReader } from "./agent/extract";
import { Answers, buildGraph, type AgentDeps, type FilingState, type Stop } from "./agent/graph";
import { usesDemoReader } from "./agent/llm";
import { decrypt, fingerprint } from "./crypto";
import { databaseUrl } from "./database-url.mjs";
import { breaksRule, db } from "./db";
import { redact } from "./documents";
import { filingDate } from "./env";
import { UserError } from "./http";
import { practicePortal } from "./portal";
import { getProfile } from "./profile";
import { RULES } from "./tax/rules";

const deps: AgentDeps = {
  async loadDocuments(userId) {
    const [rows, profile] = await Promise.all([
      db().orm.public.Document.where({ userId }).orderBy((d) => d.createdAt.asc()).all(),
      getProfile(userId),
    ]);
    return rows.map((r) => ({
      id: r.id,
      name: r.fileName,
      kind: r.kind,
      text: redact(decrypt(r.textEnc, `${userId}:document`), profile ? [profile.fullName] : []),
    }));
  },
  async loadTaxpayer(userId) {
    const profile = await getProfile(userId);
    if (!profile) throw new UserError("Complete your details first.");
    return profile;
  },
  read: (...args) => (usesDemoReader() ? demoReader : createModelReader())(...args),
  stillReading: (id) =>
    db().orm.public.Filing.where({ id, status: "reading" }).updateAndCount({ updatedAt: new Date() }),
  explain: (c) => createExplainer(!usesDemoReader())(c),
  portal: practicePortal,
  now: filingDate,
};

let agent: Promise<ReturnType<typeof buildGraph>> | undefined;
function getAgent() {
  agent ??= (async () => {
    const pool = new Pool({ connectionString: databaseUrl() });
    // Neon closes idle connections. The next query opens a new one, so that is no reason to crash.
    pool.on("error", () => {});
    const saver = new PostgresSaver(pool, undefined, { schema: "taxai_agent" });
    await saver.setup();
    return buildGraph(deps, saver);
  })().catch((error) => {
    agent = undefined; // let the next request try again
    throw error;
  });
  return agent;
}

const thread = (id: string) => ({ configurable: { thread_id: id } });
const STUCK_AFTER_MS = 3 * 60_000;

const log = (filingId: string, action: string, detail: string) =>
  db().orm.public.AuditEvent.create({ filingId, action, detail });

export const countDocuments = async (userId: string) =>
  (await db().orm.public.Document.where({ userId }).aggregate((a) => ({ total: a.count() }))).total;

export const currentFiling = (userId: string) =>
  db().orm.public.Filing.where({ userId })
    .where((f) => f.status.neq("discarded"))
    .orderBy((f) => f.createdAt.desc())
    .first();

/** Saves where the run stopped, as the status the interface shows. */
async function settle(id: string) {
  const snapshot = await (await getAgent()).getState(thread(id));
  const state = snapshot.values as FilingState;
  const stop = (snapshot.tasks.flatMap((t) => t.interrupts)[0]?.value as { stop?: Stop } | undefined)?.stop;
  const status = stop ?? (state.receipt ? "submitted" : state.blockers?.length ? "blocked" : "failed");
  await db().orm.public.Filing.where({ id })
    .where((f) => f.status.neq("discarded"))
    .updateAndCount({
      status,
      ...(state.receipt && {
        ackNumber: state.receipt.ackNumber,
        submittedAt: new Date(state.receipt.submittedAt),
      }),
    });
  return { status, state };
}

export async function startFiling(userId: string) {
  if (!(await getProfile(userId))) throw new UserError("Complete your details first.");
  if (!(await countDocuments(userId))) throw new UserError("Add at least one document first.");
  const open = await currentFiling(userId);
  if (open?.status === "reading" && Date.now() - open.updatedAt.getTime() < STUCK_AFTER_MS)
    throw new UserError("Your documents are already being read.", 409);
  if (open?.status === "working") throw new UserError("Wait for the current step to finish.", 409);
  if (open?.status === "submitted") throw new UserError("You have already submitted this return.", 409);

  const filing = await db().transaction(async (tx) => {
    // Only the return seen above, and only if nothing has moved it on since. Another request that got here
    // first keeps its return, and the database refuses a second open one.
    if (open)
      await tx.orm.public.Filing.where({ id: open.id, status: open.status }).updateAndCount({ status: "discarded" });
    // Starting again also replaces the older returns that the limit skips.
    await tx.orm.public.Filing.where({ userId, beforeLimit: true })
      .where((f) => f.status.notIn(["submitted", "discarded", "working"]))
      .updateAndCount({ status: "discarded" });
    return tx.orm.public.Filing.create({ userId, assessmentYear: RULES.assessmentYear, status: "reading" });
  }).catch((error) => {
    if (breaksRule(error, "Filing_one_open")) throw new UserError("Your documents are already being read.", 409);
    throw error;
  });
  try {
    await (await getAgent()).invoke({ filingId: filing.id, userId }, thread(filing.id));
    const { state } = await settle(filing.id);
    await log(filing.id, "read", `Read ${new Set(state.findings.map((f) => f.docId)).size} documents`);
  } catch (error) {
    await db().orm.public.Filing.where({ id: filing.id }).updateAndCount({ status: "discarded" });
    throw error;
  }
}

const describe: { [K in Stop]: (answer: never) => string } = {
  review_figures: () => "Approved the figures",
  choose_regime: (a: { regime?: string }) => (a.regime ? `Chose the ${a.regime} regime` : "Went back to the figures"),
  approve_form: (a: { formHash?: string }) =>
    a.formHash ? `Approved the final form (${a.formHash.slice(0, 12)})` : "Went back to the regimes",
};

export async function answerStop(userId: string, id: string, stop: string, raw: unknown) {
  if (!(stop in Answers)) throw new UserError("Unknown step.");
  const step = stop as Stop;
  const parsed = Answers[step].safeParse(raw);
  if (!parsed.success) throw new UserError("Check the amounts: use whole rupees, zero or more.");
  const answer = parsed.data;

  const agentRun = await getAgent();
  // Only one request can move a filing on from a given stop, so a double click is harmless.
  const claimed = await db().orm.public.Filing.where({ id, userId, status: step })
    .updateAndCount({ status: "working" });
  if (!claimed) throw new UserError("This step has already been completed. Refresh the page.", 409);
  try {
    const { values } = await agentRun.getState(thread(id));
    const state = values as FilingState;
    if ("regime" in answer && !state.comparison?.available.includes(answer.regime))
      throw new UserError("The old regime isn't available for a late return.");
    if ("formHash" in answer && answer.formHash !== fingerprint(state.form))
      throw new UserError("The form has changed since you opened it. Refresh and check it again.", 409);
    await log(id, step, describe[step](answer as never));
    await agentRun.invoke(new Command({ resume: answer }), thread(id));
    const result = await settle(id);
    if (result.state.receipt && result.status === "submitted")
      await log(id, "submitted", `Practice submission ${result.state.receipt.ackNumber}`);
  } catch (error) {
    await db().orm.public.Filing.where({ id, status: "working" }).updateAndCount({ status: step });
    throw error;
  }
}

/** Everything the filing page needs. Only the owner's filing is ever returned. */
export async function loadFiling(userId: string) {
  let filing = await currentFiling(userId);
  if (filing && Date.now() - filing.updatedAt.getTime() > STUCK_AFTER_MS) {
    // The app was closed or restarted in the middle of a step.
    if (filing.status === "reading")
      await db().orm.public.Filing.where({ id: filing.id, status: "reading" })
        .updateAndCount({ status: "failed" });
    else if (filing.status === "working") await settle(filing.id); // continue from the last checkpoint
    filing = (await currentFiling(userId))!;
  }
  if (!filing || filing.status === "reading") return { filing, state: null, formHash: null, events: [] };
  const [snapshot, events] = await Promise.all([
    getAgent().then((a) => a.getState(thread(filing.id))),
    db().orm.public.AuditEvent.where({ filingId: filing.id }).orderBy((e) => e.createdAt.asc()).all(),
  ]);
  const state = snapshot.values as FilingState;
  return { filing, state, formHash: state.form ? fingerprint(state.form) : null, events };
}

export async function discardFiling(userId: string) {
  await db().orm.public.Filing.where({ userId })
    .where((f) => f.status.notIn(["discarded", "working", "reading"]))
    .updateAndCount({ status: "discarded" });
}
