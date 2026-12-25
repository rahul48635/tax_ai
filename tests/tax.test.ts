import { describe, expect, it } from "vitest";
import { blockers, compare, compute, slabTax } from "@/lib/tax/calculate";
import { FIELD_KEYS, type Amounts } from "@/lib/tax/fields";
import { ageBand, RULES, timing } from "@/lib/tax/rules";

const amounts = (a: Partial<Amounts>) =>
  ({ ...Object.fromEntries(FIELD_KEYS.map((k) => [k, 0])), ...a }) as Amounts;
const onTime = new Date("2026-07-15T12:00:00+05:30");
const late = new Date("2026-12-25T12:00:00+05:30");
const DOB = "1995-06-01";

describe("slabs", () => {
  // Cumulative figures published by the Income Tax Department for AY 2026-27.
  it.each([[800_000, 20_000], [1_200_000, 60_000], [1_600_000, 120_000], [2_000_000, 200_000], [2_400_000, 300_000]])("new regime tax on %i is %i", (income, tax) => {
    expect(slabTax(income, RULES.slabs.new)).toBe(tax);
  });
  it.each([[500_000, 12_500], [1_000_000, 112_500]])("old regime tax on %i is %i", (income, tax) => {
    expect(slabTax(income, RULES.slabs.old.under60)).toBe(tax);
  });
});

describe("compute", () => {
  it("charges nothing on a salary of 12.75 lakh in the new regime", () => {
    expect(compute(amounts({ grossSalary: 1_275_000 }), "new", "under60", "onTime").tax).toBe(0);
  });
  it("applies marginal relief just above the rebate limit", () => {
    const c = compute(amounts({ grossSalary: 1_285_000 }), "new", "under60", "onTime");
    expect(c.slabTax - c.rebate).toBe(10_000);
    expect(c.tax).toBe(10_400);
  });
  it("caps 80C and ignores it in the new regime", () => {
    const a = amounts({ grossSalary: 1_500_000, sec80C: 400_000 });
    expect(compute(a, "old", "under60", "onTime").taxableIncome).toBe(1_300_000);
    expect(compute(a, "new", "under60", "onTime").taxableIncome).toBe(1_425_000);
  });
  it("allows the employer's NPS in both regimes", () => {
    const a = amounts({ grossSalary: 1_500_000, sec80CCD2: 100_000 });
    expect(compute(a, "new", "under60", "onTime").taxableIncome).toBe(1_325_000);
    expect(compute(a, "old", "under60", "onTime").taxableIncome).toBe(1_350_000);
  });
  it("shows a refund as a negative balance", () => {
    expect(compute(amounts({ grossSalary: 900_000, tds: 20_000 }), "new", "under60", "onTime").balance).toBe(-20_000);
  });
});

describe("compare", () => {
  it("recommends the old regime when deductions are large", () => {
    const c = compare(amounts({ grossSalary: 1_600_000, exemptAllowances: 400_000, sec80C: 150_000, sec80CCD1B: 50_000, homeLoanInterest: 200_000, sec80D: 25_000 }), DOB, onTime);
    expect(c.recommended).toBe("old");
    expect(c.saving).toBe(c.new.tax - c.old.tax);
  });
  it("offers only the new regime on a late return, with the fee", () => {
    const c = compare(amounts({ grossSalary: 1_600_000, exemptAllowances: 900_000 }), DOB, late);
    expect(c.available).toEqual(["new"]);
    expect(c.recommended).toBe("new");
    expect(c.new.lateFee).toBe(5_000);
  });
  it("charges the smaller late fee up to 5 lakh, and none below the exemption limit", () => {
    expect(compute(amounts({ grossSalary: 550_000 }), "new", "under60", "belated").lateFee).toBe(1_000);
    expect(compute(amounts({ grossSalary: 390_000 }), "new", "under60", "belated").lateFee).toBe(0);
  });
});

describe("dates", () => {
  it("uses Indian time for the due date", () => {
    expect(timing(new Date("2026-07-31T18:29:00Z"))).toBe("onTime");
    expect(timing(new Date("2026-07-31T18:31:00Z"))).toBe("belated");
    expect(timing(new Date("2026-12-31T18:31:00Z"))).toBe("closed");
  });
  it("counts a 1 April birthday as reaching the age on 31 March", () => {
    expect(ageBand("1966-04-01")).toBe("senior");
    expect(ageBand("1966-04-02")).toBe("under60");
    expect(ageBand("1946-04-01")).toBe("superSenior");
  });
});

describe("blockers", () => {
  it("stops unsupported returns", () => {
    expect(blockers(amounts({ grossSalary: 5_100_000 }), [], onTime)).toHaveLength(1);
    expect(blockers(amounts({ grossSalary: 900_000 }), ["business"], onTime)).toHaveLength(1);
    expect(blockers(amounts({ grossSalary: 900_000 }), [], new Date("2027-01-02"))).toHaveLength(1);
    expect(blockers(amounts({ grossSalary: 900_000 }), [], onTime)).toEqual([]);
  });
});
