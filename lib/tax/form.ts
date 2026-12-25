import type { Computation } from "./calculate";
import { RULES, type Regime } from "./rules";

export interface ReturnForm {
  form: "ITR-1";
  assessmentYear: string;
  regime: Regime;
  belated: boolean;
  taxpayer: { fullName: string; pan: string; address: string; bankAccount: string; ifsc: string };
  sections: { title: string; lines: { label: string; amount: number }[] }[];
  balance: number;
}

/** Lays the approved figures out in the order the return asks for them. */
export function fillForm(taxpayer: ReturnForm["taxpayer"], c: Computation, belated: boolean, income: { label: string; amount: number }[], paid: { label: string; amount: number }[]): ReturnForm {
  const minus = (l: { label: string; amount: number }) => ({ ...l, amount: 0 - l.amount }); // 0 stays 0, not -0
  return {
    form: "ITR-1",
    assessmentYear: RULES.assessmentYear,
    regime: c.regime,
    belated,
    taxpayer,
    sections: [
      { title: "Income", lines: [...income, { label: "Total income before deductions", amount: c.grossIncome }] },
      { title: "Deductions", lines: [...c.deductions.map(minus), { label: "Taxable income", amount: c.taxableIncome }] },
      {
        title: "Tax",
        lines: [
          { label: "Tax at slab rates", amount: c.slabTax },
          { label: "Rebate and marginal relief", amount: -c.rebate },
          { label: "Health and education cess, 4%", amount: c.cess },
          { label: "Total tax", amount: c.tax },
          ...(c.lateFee ? [{ label: "Late filing fee, section 234F", amount: c.lateFee }] : []),
        ],
      },
      { title: "Tax already paid", lines: paid.map(minus) },
    ].map((s) => ({ ...s, lines: s.lines.filter((l, i) => l.amount !== 0 || i === s.lines.length - 1) })),
    balance: c.balance,
  };
}
