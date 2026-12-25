import { readFileSync } from "node:fs";
import { Command, MemorySaver } from "@langchain/langgraph";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createExplainer, numbersAreGrounded, answerQuestion } from "@/lib/agent/explain";
import { demoReader, toFindings, type Finding } from "@/lib/agent/extract";
import { buildGraph, type AgentDeps, type FilingState } from "@/lib/agent/graph";
import { reconcile, toAmounts } from "@/lib/agent/reconcile";
import { fingerprint } from "@/lib/crypto";
import { likelyPasswords, readText, redact, type SourceDocument } from "@/lib/documents";
import type { FilingPortal } from "@/lib/portal";

const sample = async (file: string, kind: SourceDocument["kind"]): Promise<SourceDocument> => ({
  id: file, name: file, kind, text: redact(await readText(readFileSync(`samples/${file}`), [])),
});
const taxpayer = { fullName: "Asha Example", pan: "ABCPE1234F", dob: "1995-06-01", address: "1 Test Road, Noida 201301", bankAccount: "123456789012", ifsc: "HDFC0001234", situations: [] };

let submit: ReturnType<typeof vi.fn<FilingPortal["submit"]>>;
let deps: AgentDeps;
beforeEach(async () => {
  const docs = [await sample("sample-form16.pdf", "form16"), await sample("sample-ais.pdf", "ais"), await sample("sample-26as.pdf", "form26as"), await sample("sample-health-insurance.pdf", "proof")];
  submit = vi.fn<FilingPortal["submit"]>(async () => ({ ackNumber: "PRACTICE-1", submittedAt: "2026-07-15T00:00:00Z" }));
  deps = { loadDocuments: async () => docs, loadTaxpayer: async () => taxpayer, read: demoReader, stillReading: async () => {}, explain: createExplainer(false), portal: { submit }, now: () => new Date("2026-07-15T12:00:00+05:30") };
});
const cfg = { configurable: { thread_id: "t" } };
const run = async () => {
  const graph = buildGraph(deps, new MemorySaver());
  await graph.invoke({ filingId: "f1", userId: "u1" }, cfg);
  const look = async () => {
    const s = await graph.getState(cfg);
    return { stop: (s.tasks.flatMap((t) => t.interrupts)[0]?.value as { stop: string })?.stop, state: s.values as FilingState };
  };
  const answer = async (resume: unknown) => { await graph.invoke(new Command({ resume }), cfg); return look(); };
  return { look, answer };
};

describe("agent", () => {
  it("stops three times and submits only after the last approval", async () => {
    const { look, answer } = await run();
    let now = await look();
    expect(now.stop).toBe("review_figures");
    const amounts = toAmounts(now.state.facts);
    expect(amounts).toMatchObject({ grossSalary: 1_450_000, savingsInterest: 8_400, depositInterest: 22_000, dividends: 3_100, tds: 86_200, sec80C: 150_000, sec80D: 18_000, sec80CCD2: 60_000 });
    now = await answer({ amounts });
    expect(now.stop).toBe("choose_regime");
    now = await answer({ regime: "new" });
    expect(now.stop).toBe("approve_form");
    expect(submit).not.toHaveBeenCalled();
    now = await answer({ formHash: fingerprint(now.state.form) });
    expect(now.stop).toBeUndefined();
    expect(submit).toHaveBeenCalledOnce();
    expect(now.state.receipt?.ackNumber).toBe("PRACTICE-1");
  });
  it("lets the person go back and correct a figure", async () => {
    const { look, answer } = await run();
    const amounts = toAmounts((await look()).state.facts);
    await answer({ amounts });
    expect((await answer({ back: true })).stop).toBe("review_figures");
    const now = await answer({ amounts: { ...amounts, grossSalary: 900_000 } });
    expect(now.state.comparison?.new.grossIncome).toBe(933_500);
  });
  it("refuses an approval for a different form", async () => {
    const { look, answer } = await run();
    await answer({ amounts: toAmounts((await look()).state.facts) });
    await answer({ regime: "new" });
    await expect(answer({ formHash: "something else" })).rejects.toThrow();
    expect(submit).not.toHaveBeenCalled();
  });
  it("finishes on a retry when the portal fails once", async () => {
    submit.mockRejectedValueOnce(new Error("down"));
    const { look, answer } = await run();
    await answer({ amounts: toAmounts((await look()).state.facts) });
    const hash = fingerprint((await answer({ regime: "new" })).state.form);
    await expect(answer({ formHash: hash })).rejects.toThrow("down");
    expect((await answer({ formHash: hash })).state.receipt?.ackNumber).toBe("PRACTICE-1");
  });
  it("stops before the comparison when ITR-1 doesn't fit", async () => {
    deps.loadTaxpayer = async () => ({ ...taxpayer, situations: ["business"] });
    const { look, answer } = await run();
    const now = await answer({ amounts: toAmounts((await look()).state.facts) });
    expect(now.stop).toBeUndefined();
    expect(now.state.blockers).toHaveLength(1);
  });
  it("keeps the full PAN and bank account out of saved state", async () => {
    const { look, answer } = await run();
    await answer({ amounts: toAmounts((await look()).state.facts) });
    const saved = JSON.stringify((await answer({ regime: "new" })).state);
    expect(saved).not.toContain(taxpayer.pan);
    expect(saved).not.toContain(taxpayer.bankAccount);
  });
});

describe("reading", () => {
  const doc: SourceDocument = { id: "d", name: "d", kind: "form16", text: "Gross salary: 9,00,000 in total" };
  it("marks a figure the document doesn't contain", () => {
    const [real, invented] = toFindings({ figures: [{ field: "grossSalary", amount: 900000, quote: "Gross salary: 9,00,000" }, { field: "tds", amount: 50000, quote: "TDS: 50,000" }] }, doc);
    expect(real.grounded).toBe(true);
    expect(invented.grounded).toBe(false);
    expect(reconcile([invented]).find((f) => f.field === "tds")?.check).toBeTruthy();
  });
  const finding = (f: Partial<Finding>): Finding => ({ field: "tds", amount: 1, quote: "", docId: "a", docName: "a", kind: "form16", grounded: true, ...f });
  it("adds up two employers and flags a TDS mismatch", () => {
    const facts = reconcile([finding({ field: "grossSalary", amount: 500_000 }), finding({ field: "grossSalary", amount: 300_000, docId: "b" }), finding({ amount: 84_000 }), finding({ amount: 86_200, kind: "form26as", docId: "c" })]);
    expect(toAmounts(facts)).toMatchObject({ grossSalary: 800_000, tds: 86_200 });
    expect(facts.find((f) => f.field === "tds")?.check).toContain("₹84,000");
  });
  it("doesn't double count a total and its parts in one Form 16", () => {
    const fact = reconcile([finding({ field: "grossSalary", amount: 1_400_000 }), finding({ field: "grossSalary", amount: 1_450_000 })]).find((f) => f.field === "grossSalary");
    expect(fact?.amount).toBe(1_450_000);
    expect(fact?.check).toContain("largest");
  });
  it("adds up separate accounts, but counts a repeated amount once", () => {
    const interest = (amount: number, quote: string) => finding({ field: "savingsInterest", kind: "ais", amount, quote });
    const total = (list: Finding[]) => reconcile(list).find((f) => f.field === "savingsInterest");
    expect(total([interest(8_400, "SBI"), interest(2_100, "HDFC")])).toMatchObject({ amount: 10_500 });
    expect(total([interest(8_400, "SBI"), interest(2_100, "HDFC")])?.check).toBeUndefined();
    expect(total([interest(8_400, "SBI"), interest(8_400, "SBI savings")])).toMatchObject({ amount: 8_400, check: expect.stringContaining("counted once") });
  });
  it("removes personal identifiers but keeps amounts", () => {
    const out = redact("Asha Example ABCPE1234F 1234 5678 9012 a@b.com 9876543210 Salary 14,50,000", ["Asha Example"]);
    expect(out).toBe("[NAME] [PAN] [ID] [EMAIL] [PHONE] Salary 14,50,000");
  });
  it("builds the portal's AIS password", () => {
    expect(likelyPasswords("ABCPE1234F", "1990-08-15")[0]).toBe("abcpe1234f15081990");
  });
});

describe("explanations", () => {
  it("rejects numbers that were not supplied", () => {
    expect(numbersAreGrounded("You save ₹12,000", "tax 12000")).toBe(true);
    expect(numbersAreGrounded("You save ₹13,000", "tax 12000")).toBe(false);
  });
  it.each([["Does 80C count in the new regime?", "Section 80C"], ["Can I claim HRA?", "House rent allowance (HRA)"], ["What is the late filing fee?", "Late filing fee"], ["who can use ITR-1", "Who can use ITR-1"], ["is there tax on 12 lakh income", "Section 87A rebate"], ["tax on fd interest", "Savings and deposit interest"]])("%s", async (q, title) => {
    expect((await answerQuestion(q, false)).sources[0].title).toBe(title);
  });
  it("supports the regime choice with the tax rates", async () => {
    const { look, answer } = await run();
    const { state } = await answer({ amounts: toAmounts((await look()).state.facts) });
    const titles = state.explanation?.sources.map((s) => s.title);
    expect(titles).toEqual(expect.arrayContaining(["New regime tax rates", "Old regime tax rates", "Section 87A rebate", "Section 80C"]));
  });
  it("says so when no rule matches", async () => {
    expect((await answerQuestion("best pizza in Delhi", false)).sources).toEqual([]);
  });
});
