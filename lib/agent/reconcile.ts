import { DOCUMENT_KINDS, FIELD_KEYS, FIELDS, rupees, type Amounts, type Field } from "../tax/fields";
import type { Finding } from "./extract";

export interface Fact {
  field: Field;
  amount: number;
  sources: { docName: string; amount: number; quote: string }[];
  /** Why a person should look at this figure. */
  check?: string;
}

// Which document wins when several report the same figure.
const TRUST: Record<Field, Finding["kind"][]> = {
  grossSalary: ["form16", "ais", "form26as"],
  exemptAllowances: ["form16"],
  professionalTax: ["form16"],
  homeLoanInterest: ["proof", "form16"],
  sec80C: ["form16", "proof"],
  sec80CCD1B: ["form16", "proof"],
  sec80CCD2: ["form16"],
  sec80D: ["form16", "proof"],
  savingsInterest: ["ais", "bank"],
  depositInterest: ["ais", "bank"],
  dividends: ["ais"],
  tds: ["form26as", "ais", "form16"],
  selfPaidTax: ["form26as", "ais"],
};

/**
 * One document's total for a figure. A Form 16 states each figure once, so when several amounts
 * turn up, the largest is the total and the others are its parts. Other documents list separate
 * accounts and deductors, which add up.
 */
function documentTotal(found: Finding[]) {
  const amounts = [...new Set(found.map((f) => f.amount))];
  const { docName, kind } = found[0];
  if (kind === "form16")
    return {
      amount: Math.max(...amounts),
      note: amounts.length > 1 && `${docName} shows more than one amount for this, so the largest is used.`,
    };
  return {
    amount: amounts.reduce((s, n) => s + n, 0),
    note: amounts.length < found.length && `${docName} shows the same amount more than once. It is counted once.`,
  };
}

/** Merges what each document says. Plain rules, so the same input gives the same result. */
export function reconcile(findings: Finding[]): Fact[] {
  return FIELD_KEYS.map((field) => {
    const all = findings.filter((f) => f.field === field);
    const totals = TRUST[field]
      .map((kind) => {
        const found = all.filter((f) => f.kind === kind);
        const docs = [...new Set(found.map((f) => f.docId))].map((id) =>
          documentTotal(found.filter((f) => f.docId === id)),
        );
        // Two employers means two Form 16s, so documents of one kind add up.
        return { kind, docs, amount: docs.reduce((s, d) => s + d.amount, 0) };
      })
      .filter((t) => t.docs.length > 0);
    const others = all.filter((f) => !TRUST[field].includes(f.kind));
    const chosen = totals[0];
    const checks: string[] = chosen?.docs.flatMap((d) => d.note || []) ?? [];

    const differing = totals.slice(1).filter((t) => Math.abs(t.amount - chosen.amount) > 1);
    if (differing.length)
      checks.push(
        `${DOCUMENT_KINDS[chosen.kind]} says ${rupees(chosen.amount)}, but ${differing
          .map((t) => `${DOCUMENT_KINDS[t.kind]} says ${rupees(t.amount)}`)
          .join(" and ")}.`,
      );
    if (all.some((f) => f.kind === chosen?.kind && !f.grounded))
      checks.push("This figure couldn't be matched to the exact words in your document.");
    if (chosen && (chosen.kind === "ais" || chosen.kind === "form26as") && chosen.docs.length > 1)
      checks.push(`You uploaded ${chosen.docs.length} copies of ${DOCUMENT_KINDS[chosen.kind]}, so this may be counted twice.`);
    if (!chosen && others.length)
      checks.push(`Only found in ${others[0].docName}, where it isn't expected. Enter it if it's right.`);

    return {
      field,
      amount: chosen?.amount ?? 0,
      sources: all.map(({ docName, amount, quote }) => ({ docName, amount, quote })),
      ...(checks.length ? { check: checks.join(" ") } : {}),
    };
  });
}

export const toAmounts = (facts: Fact[]) =>
  Object.fromEntries(
    FIELD_KEYS.map((k) => [k, facts.find((f) => f.field === k)?.amount ?? 0]),
  ) as Amounts;

export const labelOf = (field: Field) => FIELDS[field].label;
