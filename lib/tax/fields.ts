/** Every figure the agent can read. `oldOnly` figures count only in the old regime. */
export const FIELDS = {
  grossSalary: { label: "Gross salary", group: "income", hint: "Total under section 17, before any exemption or deduction" },
  savingsInterest: { label: "Savings account interest", group: "income", hint: "Interest on savings accounts" },
  depositInterest: { label: "Deposit interest", group: "income", hint: "Interest on fixed and recurring deposits" },
  dividends: { label: "Dividends", group: "income", hint: "Dividends from shares and mutual funds" },
  exemptAllowances: { label: "Exempt allowances", group: "deduction", oldOnly: true, hint: "HRA, LTA and similar, exempt under section 10" },
  professionalTax: { label: "Professional tax", group: "deduction", oldOnly: true, hint: "Tax on employment under section 16(iii)" },
  homeLoanInterest: { label: "Home loan interest", group: "deduction", oldOnly: true, hint: "For a house you live in" },
  sec80C: { label: "80C investments", group: "deduction", oldOnly: true, hint: "PF, PPF, ELSS, life insurance and similar" },
  sec80CCD1B: { label: "Your own NPS (80CCD(1B))", group: "deduction", oldOnly: true, hint: "Extra NPS contribution by the employee" },
  sec80D: { label: "Health insurance (80D)", group: "deduction", oldOnly: true, hint: "Premium for the taxpayer, spouse and children" },
  sec80CCD2: { label: "Employer's NPS (80CCD(2))", group: "deduction", hint: "Employer's NPS contribution; counts in both regimes" },
  tds: { label: "Tax already deducted (TDS)", group: "paid", hint: "Total tax deducted at source" },
  selfPaidTax: { label: "Tax you paid yourself", group: "paid", hint: "Advance tax and self-assessment tax" },
} as const satisfies Record<
  string,
  { label: string; group: "income" | "deduction" | "paid"; hint: string; oldOnly?: boolean }
>;

export type Field = keyof typeof FIELDS;
export const FIELD_KEYS = Object.keys(FIELDS) as [Field, ...Field[]];
export type Amounts = Record<Field, number>;

export const SITUATIONS = {
  notResident: "I was not a resident of India for the whole year's tax purposes",
  rent: "I earned rent from a property",
  capitalGains: "I sold shares, mutual funds, property or crypto",
  business: "I had freelance, business or F&O trading income",
  foreign: "I hold assets or earn income outside India",
  director: "I am a company director or hold unlisted shares",
} as const;
export type Situation = keyof typeof SITUATIONS;

export const DOCUMENT_KINDS = {
  form16: "Form 16",
  ais: "Annual Information Statement (AIS)",
  form26as: "Form 26AS",
  bank: "Bank interest certificate",
  proof: "Investment or insurance proof",
} as const;
export type DocumentKind = keyof typeof DOCUMENT_KINDS;

export const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
