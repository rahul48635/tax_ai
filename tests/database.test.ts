import { randomUUID } from "node:crypto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { encrypt, fingerprint } from "@/lib/crypto";
import { breaksRule, db } from "@/lib/db";
import { answerStop, loadFiling, startFiling } from "@/lib/filings";
import { saveProfile } from "@/lib/profile";
import { toAmounts } from "@/lib/agent/reconcile";

// Its own setting, so the tests never write to the database in DATABASE_URL.
const { TEST_DATABASE_URL } = process.env;
if (TEST_DATABASE_URL) process.env.DATABASE_URL = TEST_DATABASE_URL;
const tables = () => db().orm.public;

const TEXT = "Certificate of interest from the bank. Nothing in it is a figure the reader knows.";

describe.runIf(TEST_DATABASE_URL)("database", () => {
  let userId: string;

  beforeAll(() => {
    vi.stubEnv("ENCRYPTION_KEY", "ab".repeat(32));
    vi.stubEnv("DEMO_READER", "true");
    vi.stubEnv("DEMO_FILING_DATE", "2026-07-15");
  });
  beforeEach(async () => {
    userId = (await tables().User.create({ email: `${randomUUID()}@example.com` })).id;
    await saveProfile(userId, {
      fullName: "Asha Example", pan: "ABCPE1234F", dob: "1995-06-01", address: "1 Test Road, Noida 201301",
      bankAccount: "123456789012", ifsc: "HDFC0001234", situations: [],
    });
    await tables().Document.create({ userId, kind: "bank", fileName: "bank.txt", textEnc: encrypt(TEXT, `${userId}:document`) });
  });
  const filings = () => tables().Filing.where({ userId }).all();
  const add = (data: { status: "failed" | "submitted"; ackNumber?: string; submittedAt?: Date }) =>
    tables().Filing.create({ userId, assessmentYear: "2026-27", ...data });

  it("keeps one open return when many requests arrive at once", async () => {
    await add({ status: "failed" });
    const results = await Promise.allSettled(Array.from({ length: 5 }, () => startFiling(userId)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    for (const r of results) if (r.status === "rejected") expect(r.reason).toMatchObject({ status: 409 });
    expect((await filings()).map((f) => f.status).sort()).toEqual(["discarded", "review_figures"]);
  });

  it("replaces older returns that were open before the limit when the person starts again", async () => {
    await tables().Filing.create({ userId, assessmentYear: "2026-27", status: "choose_regime", beforeLimit: true });
    await add({ status: "failed" });
    await startFiling(userId);
    expect((await filings()).map((f) => f.status).sort()).toEqual(["discarded", "discarded", "review_figures"]);
  });

  it("does not start again while a step is being worked on", async () => {
    await tables().Filing.create({ userId, assessmentYear: "2026-27", status: "working" });
    await expect(startFiling(userId)).rejects.toMatchObject({ status: 409 });
    expect((await filings()).map((f) => f.status)).toEqual(["working"]);
  });

  it("files a return from start to receipt, and removes it with the account", async () => {
    await startFiling(userId);
    const now = async () => {
      const { filing, state } = await loadFiling(userId);
      return { id: filing!.id, status: filing!.status, state: state! };
    };
    const first = await now();
    await answerStop(userId, first.id, "review_figures", { amounts: { ...toAmounts(first.state.facts), grossSalary: 900_000 } });
    await answerStop(userId, first.id, "choose_regime", { regime: "new" });
    await answerStop(userId, first.id, "approve_form", { formHash: fingerprint((await now()).state.form) });
    expect((await now()).status).toBe("submitted");
    expect(await tables().PracticeSubmission.where({ filingId: first.id }).all()).toHaveLength(1);

    await tables().User.where({ id: userId }).deleteAndCount();
    expect(await filings()).toEqual([]);
    expect(await tables().AuditEvent.where({ filingId: first.id }).all()).toEqual([]);
    expect(await tables().PracticeSubmission.where({ filingId: first.id }).all()).toEqual([]);
  });

  it("refuses a second submitted return for the same year, and one without a receipt", async () => {
    await expect(add({ status: "submitted" })).rejects.toMatchObject({ sqlState: "23514" });
    await add({ status: "submitted", ackNumber: "PRACTICE-1", submittedAt: new Date() });
    await expect(add({ status: "submitted", ackNumber: "PRACTICE-2", submittedAt: new Date() })).rejects.toSatisfy(
      (error) => breaksRule(error, "Filing_one_submitted"),
    );
  });

  it("refuses values outside the lists, and an address with capitals", async () => {
    await expect(tables().Filing.create({ userId, assessmentYear: "2026-27", status: "sumbitted" as never })).rejects.toThrow();
    await expect(tables().User.create({ email: `${randomUUID()}@Example.com` })).rejects.toMatchObject({ sqlState: "23514" });
  });
});
