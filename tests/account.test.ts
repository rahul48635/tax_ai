import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { authOptions } from "@/lib/auth";
import { checkPassword, encrypt, fingerprint, hashPassword, signInStamp } from "@/lib/crypto";
import { db } from "@/lib/db";
import { answerStop, deleteAccount, loadFiling, startFiling } from "@/lib/filings";
import { sendPasswordLink, setPassword } from "@/lib/password";
import { saveProfile } from "@/lib/profile";
import { toAmounts } from "@/lib/agent/reconcile";
import { databaseUrl } from "@/lib/database-url.mjs";

// Its own setting, so the tests never write to the database in DATABASE_URL.
const { TEST_DATABASE_URL } = process.env;
if (TEST_DATABASE_URL) process.env.DATABASE_URL = TEST_DATABASE_URL;
const tables = () => db().orm.public;

/** The app's own mail, which is printed when SMTP_URL isn't set. */
async function linkFor(email: string) {
  const printed = vi.spyOn(console, "log").mockImplementation(() => {});
  await sendPasswordLink(email);
  const text = String(printed.mock.calls[0][0]);
  printed.mockRestore();
  return { text, token: text.match(/http:\/\/localhost:3000\/password#(\S+)/)![1] };
}

describe.runIf(TEST_DATABASE_URL)("accounts", () => {
  let email: string;
  beforeAll(() => {
    vi.stubEnv("ENCRYPTION_KEY", "ab".repeat(32));
    vi.stubEnv("NEXTAUTH_URL", "http://localhost:3000");
    vi.stubEnv("SMTP_URL", "");
    vi.stubEnv("DEMO_READER", "true");
    vi.stubEnv("DEMO_FILING_DATE", "2026-07-15");
  });
  beforeEach(() => void (email = `${randomUUID()}@example.com`));
  afterEach(() => void vi.useRealTimers());
  const find = () => tables().User.where({ email }).first();

  it("creates an account only once its address is proved", async () => {
    const { text, token } = await linkFor(email.toUpperCase());
    expect(text).toContain("Create your TaxAI account");
    expect(await find()).toBeNull();
    await setPassword(token, "a long password");
    expect(await checkPassword("a long password", (await find())!.passwordHash)).toBe(true);
    await expect(setPassword(token, "another password")).rejects.toMatchObject({ status: 410 });
  });

  it("replaces a forgotten password once, and ends the older links", async () => {
    await tables().User.create({ email, passwordHash: await hashPassword("the old password") });
    const first = await linkFor(email), second = await linkFor(email);
    expect(first.text).toContain("Choose a new TaxAI password");
    const tries = await Promise.allSettled([setPassword(first.token, "password number 1"), setPassword(first.token, "password number 2")]);
    expect(tries.map((t) => t.status).sort()).toEqual(["fulfilled", "rejected"]);
    await expect(setPassword(second.token, "password number 3")).rejects.toMatchObject({ status: 410 });
    expect(await checkPassword("the old password", (await find())!.passwordHash)).toBe(false);
  });

  it("adds a password to an account that only used Google", async () => {
    await tables().User.create({ email });
    await setPassword((await linkFor(email)).token, "a long password");
    expect(await checkPassword("a long password", (await find())!.passwordHash)).toBe(true);
  });

  it("refuses a link that is old, changed or made up", async () => {
    const { token } = await linkFor(email);
    for (const bad of ["", "nonsense", token.slice(0, -4), `${token[0] === "A" ? "B" : "A"}${token.slice(1)}`])
      await expect(setPassword(bad, "a long password")).rejects.toMatchObject({ status: 410 });
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 61 * 60_000 });
    await expect(setPassword(token, "a long password")).rejects.toMatchObject({ status: 410 });
    expect(await find()).toBeNull();
  });

  it("ends sessions when the password changes or the account is deleted", async () => {
    await setPassword((await linkFor(email)).token, "a long password");
    const user = (await find())!;
    const token = { sub: user.id, stamp: signInStamp(user) };
    const signedIn = async (cookie = token) => {
      const session = await authOptions.callbacks!.session!({ session: { user: { email }, expires: "" }, token: cookie } as never);
      return (session.user as { id?: string }).id;
    };
    expect(await signedIn()).toBe(user.id);
    await setPassword((await linkFor(email)).token, "a newer password");
    expect(await signedIn()).toBeUndefined();
    const again = { sub: user.id, stamp: signInStamp((await find())!) };
    expect(await signedIn(again)).toBe(user.id);
    await deleteAccount(user.id);
    expect(await signedIn(again)).toBeUndefined();
  });

  it("deletes everything about one person, and nothing about another", async () => {
    const file = async () => {
      const userId = (await tables().User.create({ email: `${randomUUID()}@example.com` })).id;
      await saveProfile(userId, {
        fullName: "Asha Example", pan: "ABCPE1234F", dob: "1995-06-01", address: "1 Test Road, Noida 201301",
        bankAccount: "123456789012", ifsc: "HDFC0001234", situations: [],
      });
      const text = "Certificate of interest from the bank. Nothing in it is a figure the reader knows.";
      await tables().Document.create({ userId, kind: "bank", fileName: "bank.txt", textEnc: encrypt(text, `${userId}:document`) });
      await startFiling(userId);
      const now = async () => (await loadFiling(userId)) as { filing: { id: string }; state: NonNullable<Awaited<ReturnType<typeof loadFiling>>["state"]> };
      const { filing: { id }, state } = await now();
      await answerStop(userId, id, "review_figures", { amounts: { ...toAmounts(state.facts), grossSalary: 900_000 } });
      await answerStop(userId, id, "choose_regime", { regime: "new" });
      await answerStop(userId, id, "approve_form", { formHash: fingerprint((await now()).state.form) });
      return { userId, id };
    };
    const [gone, kept] = [await file(), await file()];
    const client = new Client({ connectionString: databaseUrl() });
    await client.connect();
    const count = async ({ userId, id }: typeof gone) => {
      const { rows } = await client.query(
        `SELECT (SELECT count(*) FROM public."User" WHERE id = $1)::int "user",
          (SELECT count(*) FROM public."Profile" WHERE "userId" = $1)::int profile,
          (SELECT count(*) FROM public."Document" WHERE "userId" = $1)::int document,
          (SELECT count(*) FROM public."Filing" WHERE "userId" = $1)::int filing,
          (SELECT count(*) FROM public."AuditEvent" WHERE "filingId" = $2)::int audit,
          (SELECT count(*) FROM public."PracticeSubmission" WHERE "filingId" = $2)::int submission,
          (SELECT count(*) FROM taxai_agent.checkpoints WHERE thread_id = $2)::int checkpoints,
          (SELECT count(*) FROM taxai_agent.checkpoint_blobs WHERE thread_id = $2)::int blobs,
          (SELECT count(*) FROM taxai_agent.checkpoint_writes WHERE thread_id = $2)::int writes`, [userId, id]);
      return Object.values(rows[0] as Record<string, number>);
    };
    const before = await count(kept);
    expect((await count(gone)).every((n) => n > 0)).toBe(true);
    await deleteAccount(gone.userId);
    expect((await count(gone)).every((n) => n === 0)).toBe(true);
    expect(await count(kept)).toEqual(before);
    await client.end();
  });

  it("waits for a step that is being worked on", async () => {
    const { id: userId } = await tables().User.create({ email });
    await tables().Filing.create({ userId, assessmentYear: "2026-27", status: "working" });
    await expect(deleteAccount(userId)).rejects.toMatchObject({ status: 409 });
    expect(await find()).not.toBeNull();
  });
});
