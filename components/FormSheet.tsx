"use client";
import { motion } from "motion/react";
import { useState } from "react";
import { rupees } from "@/lib/tax/fields";

export interface SheetSection {
  title: string;
  lines: { label: string; amount: number | null }[];
  stamp?: { text: string; when: string };
}

const signed = (n: number) => (n < 0 ? `− ${rupees(-n)}` : rupees(n));

/** An amount on the form. One that arrives while you watch is highlighted first, then dries. */
function Written({ amount }: { amount: number | null }) {
  const [first] = useState(amount);
  if (amount === null) return <span className="text-soft">Not filled yet</span>;
  if (first === amount) return signed(amount);
  return (
    <motion.span key={amount} className="-mx-1.5 px-1.5" initial={{ backgroundColor: "#ffe45c", opacity: 0 }} animate={{ backgroundColor: "#ffe45c00", opacity: 1 }} transition={{ backgroundColor: { duration: 1.2, delay: 0.7 }, opacity: { duration: 0.3 } }}>
      {signed(amount)}
    </motion.span>
  );
}

/** The return itself: a paper form that fills in as each part is approved. */
export function FormSheet({ heading, top, sections, footer }: { heading: string; top?: React.ReactNode; sections: SheetSection[]; footer?: React.ReactNode }) {
  return (
    <section className="paper" aria-label={heading}>
      <h2 className="border-b-[1.5px] border-ink px-5 py-3 text-xl">{heading}</h2>
      {top}
      {sections.map((s) => (
        <div key={s.title} className="border-b-[1.5px] border-ink px-5 py-3 last:border-b-0">
          <h3 className="text-base">{s.title}</h3>
          <dl>
            {s.lines.map((l) => (
              <div key={l.label} className="flex justify-between gap-4 border-b border-rule py-1.5 last:border-b-0">
                <dt className="text-soft">{l.label}</dt>
                <dd className="font-medium whitespace-nowrap tabular-nums"><Written amount={l.amount} /></dd>
              </div>
            ))}
          </dl>
          {s.stamp && (
            <p className="flex justify-end pt-2 pb-1">
              <span className="stamp">{s.stamp.text}<small>{s.stamp.when}</small></span>
            </p>
          )}
        </div>
      ))}
      {footer}
    </section>
  );
}
