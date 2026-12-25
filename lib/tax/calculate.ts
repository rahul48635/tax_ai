import type { Amounts, Situation } from "./fields";
import { RULES, ageBand, timing, type AgeBand, type Regime, type Timing } from "./rules";

export interface Computation {
  regime: Regime;
  grossIncome: number;
  deductions: { label: string; amount: number }[];
  taxableIncome: number;
  slabTax: number;
  rebate: number;
  cess: number;
  tax: number;
  lateFee: number;
  paid: number;
  /** Positive: still to pay. Negative: refund. */
  balance: number;
}
export interface Comparison {
  timing: Timing;
  new: Computation;
  old: Computation;
  available: Regime[];
  recommended: Regime;
  saving: number;
}

const round10 = (n: number) => Math.round(n / 10) * 10; // sections 288A and 288B
const sum = (list: { amount: number }[]) => list.reduce((s, x) => s + x.amount, 0);

export function slabTax(income: number, slabs: readonly (readonly [number, number])[]) {
  let tax = 0;
  let from = 0;
  for (const [upTo, rate] of slabs) {
    if (income <= from) break;
    tax += (Math.min(income, upTo) - from) * rate;
    from = upTo;
  }
  return tax;
}

function deductionsFor(a: Amounts, regime: Regime, band: AgeBand) {
  const salaryLeft = Math.max(0, a.grossSalary - (regime === "old" ? a.exemptAllowances : 0));
  const list = [
    { label: "Standard deduction", amount: Math.min(RULES.standardDeduction[regime], salaryLeft) },
    { label: "Employer's NPS, 80CCD(2)", amount: a.sec80CCD2 },
  ];
  if (regime === "old") {
    const { caps } = RULES;
    list.push(
      { label: "Exempt allowances", amount: Math.min(a.exemptAllowances, a.grossSalary) },
      { label: "Professional tax", amount: a.professionalTax },
      { label: "Home loan interest", amount: Math.min(a.homeLoanInterest, caps.homeLoanInterest) },
      { label: "80C investments", amount: Math.min(a.sec80C, caps.sec80C) },
      { label: "Own NPS, 80CCD(1B)", amount: Math.min(a.sec80CCD1B, caps.sec80CCD1B) },
      { label: "Health insurance, 80D", amount: Math.min(a.sec80D, caps.sec80D[band]) },
      band === "under60"
        ? { label: "Savings interest, 80TTA", amount: Math.min(a.savingsInterest, caps.sec80TTA) }
        : {
            label: "Interest, 80TTB",
            amount: Math.min(a.savingsInterest + a.depositInterest, caps.sec80TTB),
          },
    );
  }
  return list.filter((d) => d.amount > 0);
}

const grossIncome = (a: Amounts) =>
  a.grossSalary + a.savingsInterest + a.depositInterest + a.dividends;

export function compute(a: Amounts, regime: Regime, band: AgeBand, when: Timing): Computation {
  const gross = grossIncome(a);
  const deductions = deductionsFor(a, regime, band);
  const taxableIncome = round10(Math.max(0, gross - sum(deductions)));
  const slabs = regime === "new" ? RULES.slabs.new : RULES.slabs.old[band];
  const base = Math.round(slabTax(taxableIncome, slabs));

  const { upTo, max } = RULES.rebate[regime];
  let rebate = 0;
  if (taxableIncome <= upTo) rebate = Math.min(base, max);
  // Marginal relief: tax cannot exceed the income above the rebate limit.
  else if (regime === "new") rebate = Math.max(0, base - (taxableIncome - upTo));

  const cess = Math.round((base - rebate) * RULES.cess);
  const tax = round10(base - rebate + cess);
  const { lateFee: fee } = RULES;
  // No fee when income is within the basic exemption limit.
  const lateFee =
    when === "onTime" || gross <= slabs[0][0]
      ? 0
      : taxableIncome <= fee.upTo
        ? fee.small
        : fee.full;
  const paid = a.tds + a.selfPaidTax;
  return {
    regime,
    grossIncome: gross,
    deductions,
    taxableIncome,
    slabTax: base,
    rebate,
    cess,
    tax,
    lateFee,
    paid,
    balance: tax + lateFee - paid,
  };
}

export function compare(a: Amounts, dob: string, date: Date): Comparison {
  const when = timing(date);
  const band = ageBand(dob);
  const n = compute(a, "new", band, when);
  const o = compute(a, "old", band, when);
  // The old regime can only be chosen in a return filed by the due date.
  const available: Regime[] = when === "onTime" ? ["new", "old"] : ["new"];
  const recommended: Regime = available.includes("old") && o.tax < n.tax ? "old" : "new";
  return {
    timing: when,
    new: n,
    old: o,
    available,
    recommended,
    saving: available.length > 1 ? Math.abs(n.tax - o.tax) : 0,
  };
}

const REASONS: Record<Situation, string> = {
  notResident: "ITR-1 is only for people who are ordinarily resident in India.",
  rent: "Rental income isn't supported in this version.",
  capitalGains: "Capital gains aren't supported in this version. You may need ITR-2.",
  business: "Freelance, business and trading income needs ITR-3 or ITR-4.",
  foreign: "Foreign assets or income need ITR-2 or ITR-3.",
  director: "Company directors and holders of unlisted shares can't use ITR-1.",
};

/** Reasons this return can't go ahead here. An empty list means it can. */
export function blockers(a: Amounts, situations: Situation[], date: Date): string[] {
  const reasons = situations.map((s) => REASONS[s]);
  if (grossIncome(a) > RULES.incomeLimit)
    reasons.push("Income above ₹50 lakh needs a different form and a surcharge calculation.");
  if (grossIncome(a) === 0) reasons.push("There is no income to report yet.");
  if (timing(date) === "closed")
    reasons.push(
      "The last date for a late return was 31 December 2026. After that, only an updated return (ITR-U) may be possible.",
    );
  return reasons;
}
