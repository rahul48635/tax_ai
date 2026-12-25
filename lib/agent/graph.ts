import { Annotation, END, START, StateGraph, interrupt, type BaseCheckpointSaver } from "@langchain/langgraph";
import { z } from "zod";
import { fingerprint } from "../crypto";
import type { SourceDocument } from "../documents";
import type { FilingPortal, Receipt, TaxpayerIdentity } from "../portal";
import { blockers, compare, type Comparison } from "../tax/calculate";
import { FIELDS, FIELD_KEYS, type Situation } from "../tax/fields";
import { fillForm, type ReturnForm } from "../tax/form";
import type { Regime } from "../tax/rules";
import type { Explainer, Explanation } from "./explain";
import { toFindings, type Finding, type Reader } from "./extract";
import { reconcile, toAmounts, type Fact } from "./reconcile";

export interface AgentDeps {
  loadDocuments(userId: string): Promise<SourceDocument[]>;
  loadTaxpayer(userId: string): Promise<TaxpayerIdentity & { situations: Situation[] }>;
  read: Reader;
  /** Records that a long read is still going. */
  stillReading(filingId: string): Promise<unknown>;
  explain: Explainer;
  portal: FilingPortal;
  now(): Date;
}

/** What the person sends back at each stop. Checked again here, not only in the browser. */
export const Answers = {
  review_figures: z.object({
    amounts: z.object(
      Object.fromEntries(FIELD_KEYS.map((k) => [k, z.number().int().min(0).max(1e9)])) as Record<
        (typeof FIELD_KEYS)[number],
        z.ZodNumber
      >,
    ),
  }),
  choose_regime: z.union([z.object({ regime: z.enum(["new", "old"]) }), z.object({ back: z.literal(true) })]),
  approve_form: z.union([z.object({ formHash: z.string() }), z.object({ back: z.literal(true) })]),
};
export type Stop = keyof typeof Answers;

const State = Annotation.Root({
  filingId: Annotation<string>(),
  userId: Annotation<string>(),
  findings: Annotation<Finding[]>(),
  facts: Annotation<Fact[]>(),
  blockers: Annotation<string[]>(),
  comparison: Annotation<Comparison | null>(),
  explanation: Annotation<Explanation | null>(),
  regime: Annotation<Regime | null>(),
  form: Annotation<ReturnForm | null>(),
  goBack: Annotation<boolean>(),
  receipt: Annotation<Receipt | null>(),
});
export type FilingState = typeof State.State;

const mask = (s: string) => "•".repeat(Math.max(0, s.length - 4)) + s.slice(-4);

/**
 * The filing agent. It pauses at three stops and continues only with the person's answer.
 * A node restarts from its top when it resumes, so each stop has its own node and does
 * nothing else before pausing. Identity details are loaded when needed, never kept in state.
 */
export function buildGraph(deps: AgentDeps, checkpointer: BaseCheckpointSaver) {
  return new StateGraph(State)
    .addNode("readDocuments", async (s) => {
      const docs = await deps.loadDocuments(s.userId);
      const findings: Finding[] = [];
      for (const doc of docs) {
        const reading = await deps.read(doc, () => deps.stillReading(s.filingId));
        findings.push(...toFindings(reading, doc));
      }
      return { findings };
    })
    .addNode("matchFigures", (s) => ({ facts: reconcile(s.findings) }))
    .addNode("reviewFigures", (s) => {
      const { amounts } = Answers.review_figures.parse(interrupt({ stop: "review_figures" }));
      return {
        facts: s.facts.map((f) => ({ ...f, amount: amounts[f.field] })),
        goBack: false,
      };
    })
    .addNode("checkEligibility", async (s) => {
      const { situations } = await deps.loadTaxpayer(s.userId);
      return { blockers: blockers(toAmounts(s.facts), situations, deps.now()) };
    })
    .addNode("compareRegimes", async (s) => {
      const { dob } = await deps.loadTaxpayer(s.userId);
      const comparison = compare(toAmounts(s.facts), dob, deps.now());
      return { comparison, explanation: await deps.explain(comparison), regime: null };
    })
    .addNode("chooseRegime", (s) => {
      const answer = Answers.choose_regime.parse(interrupt({ stop: "choose_regime" }));
      if ("back" in answer) return { goBack: true };
      if (!s.comparison!.available.includes(answer.regime)) throw new Error("Regime not available");
      return { regime: answer.regime, goBack: false };
    })
    .addNode("fillForm", async (s) => {
      const t = await deps.loadTaxpayer(s.userId);
      const amounts = toAmounts(s.facts);
      const group = (g: string) =>
        FIELD_KEYS.filter((k) => FIELDS[k].group === g).map((k) => ({ label: FIELDS[k].label, amount: amounts[k] }));
      return {
        form: fillForm(
          { fullName: t.fullName, pan: mask(t.pan), address: t.address, bankAccount: mask(t.bankAccount), ifsc: t.ifsc },
          s.comparison![s.regime!],
          s.comparison!.timing !== "onTime",
          group("income"),
          group("paid"),
        ),
      };
    })
    .addNode("approveForm", (s) => {
      const answer = Answers.approve_form.parse(interrupt({ stop: "approve_form" }));
      if ("back" in answer) return { goBack: true };
      // The approval is only good for the exact form the person was shown.
      if (answer.formHash !== fingerprint(s.form)) throw new Error("Approved form does not match");
      return { goBack: false };
    })
    .addNode("submitReturn", async (s) => {
      const taxpayer = await deps.loadTaxpayer(s.userId);
      return { receipt: await deps.portal.submit(s.filingId, taxpayer, s.form!) };
    })
    .addEdge(START, "readDocuments")
    .addEdge("readDocuments", "matchFigures")
    .addEdge("matchFigures", "reviewFigures")
    .addEdge("reviewFigures", "checkEligibility")
    .addConditionalEdges("checkEligibility", (s) => (s.blockers.length ? END : "compareRegimes"), [END, "compareRegimes"])
    .addEdge("compareRegimes", "chooseRegime")
    .addConditionalEdges("chooseRegime", (s) => (s.goBack ? "reviewFigures" : "fillForm"), ["reviewFigures", "fillForm"])
    .addEdge("fillForm", "approveForm")
    .addConditionalEdges("approveForm", (s) => (s.goBack ? "chooseRegime" : "submitReturn"), ["chooseRegime", "submitReturn"])
    .addEdge("submitReturn", END)
    .compile({ checkpointer });
}
