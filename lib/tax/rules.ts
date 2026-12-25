// Income earned in FY 2025-26 (AY 2026-27), under the Income-tax Act, 1961.
// Everything that changes from year to year is in this file.

export type Regime = "new" | "old";
export type AgeBand = "under60" | "senior" | "superSenior";
type Slabs = readonly (readonly [upTo: number, rate: number])[];

export const RULES = {
  assessmentYear: "2026-27",
  financialYear: "2025-26",
  yearEnd: "2026-03-31",
  dueDate: "2026-07-31",
  belatedDate: "2026-12-31",
  incomeLimit: 5_000_000,
  cess: 0.04,
  slabs: {
    new: [
      [400_000, 0],
      [800_000, 0.05],
      [1_200_000, 0.1],
      [1_600_000, 0.15],
      [2_000_000, 0.2],
      [2_400_000, 0.25],
      [Infinity, 0.3],
    ] as Slabs,
    old: {
      under60: [[250_000, 0], [500_000, 0.05], [1_000_000, 0.2], [Infinity, 0.3]],
      senior: [[300_000, 0], [500_000, 0.05], [1_000_000, 0.2], [Infinity, 0.3]],
      superSenior: [[500_000, 0], [1_000_000, 0.2], [Infinity, 0.3]],
    } as Record<AgeBand, Slabs>,
  },
  standardDeduction: { new: 75_000, old: 50_000 },
  rebate: {
    new: { upTo: 1_200_000, max: 60_000 },
    old: { upTo: 500_000, max: 12_500 },
  },
  caps: {
    homeLoanInterest: 200_000,
    sec80C: 150_000,
    sec80CCD1B: 50_000,
    sec80D: { under60: 25_000, senior: 50_000, superSenior: 50_000 },
    sec80TTA: 10_000,
    sec80TTB: 50_000,
  },
  lateFee: { upTo: 500_000, small: 1_000, full: 5_000 },
} as const;

const istDay = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);

export type Timing = "onTime" | "belated" | "closed";
export function timing(date: Date): Timing {
  const day = istDay(date);
  if (day <= RULES.dueDate) return "onTime";
  return day <= RULES.belatedDate ? "belated" : "closed";
}

/** A birthday on 1 April counts as reaching the age on 31 March. */
export function ageBand(dob: string): AgeBand {
  const reaches = (age: number) =>
    `${Number(dob.slice(0, 4)) + age}${dob.slice(4)}` <= "2026-04-01";
  return reaches(80) ? "superSenior" : reaches(60) ? "senior" : "under60";
}
