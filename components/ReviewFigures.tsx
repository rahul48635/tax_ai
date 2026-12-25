"use client";
import { useState } from "react";
import type { Fact } from "@/lib/agent/reconcile";
import { FIELDS, FIELD_KEYS, rupees, type Field } from "@/lib/tax/fields";
import { useAction } from "./useAction";

const GROUPS = [["income", "Income"], ["deduction", "Deductions"], ["paid", "Tax already paid"]] as const;

export function ReviewFigures({ id, facts }: { id: string; facts: Fact[] }) {
  const { answer, error, busy } = useAction();
  const [values, setValues] = useState(() => Object.fromEntries(facts.map((f) => [f.field, String(f.amount)])) as Record<Field, string>);
  const [checked, setChecked] = useState<Field[]>([]);
  const [showAll, setShowAll] = useState(false);
  const factOf = (k: Field) => facts.find((f) => f.field === k)!;
  const waiting = facts.filter((f) => f.check && !checked.includes(f.field)).length;
  const shown = (k: Field) => showAll || factOf(k).amount > 0 || factOf(k).check || Number(values[k]) > 0;
  const hidden = FIELD_KEYS.filter((k) => !shown(k)).length;

  return (
    <>
      <h1>Check the figures</h1>
      <p className="mt-3 max-w-[62ch]">Each amount shows the words it came from. Correct anything that&apos;s wrong. Highlighted figures need a closer look.</p>
      {GROUPS.map(([group, title]) => {
        const keys = FIELD_KEYS.filter((k) => FIELDS[k].group === group && shown(k));
        return keys.length > 0 && (
          <section key={group} className="mt-8">
            <h2>{title}</h2>
            <ul className="sheet mt-3">
              {keys.map((k) => {
                const fact = factOf(k);
                const open = fact.check && !checked.includes(k);
                return (
                  <li key={k} className={`border-b border-rule px-5 py-4 last:border-b-0 ${open ? "marked" : ""}`}>
                    <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
                      <label htmlFor={k} className="font-semibold">{FIELDS[k].label}</label>
                      <span className="flex items-center gap-2"><span aria-hidden>₹</span>
                        <input id={k} className="field w-36! text-right tabular-nums" inputMode="numeric" value={values[k]} onChange={(e) => setValues({ ...values, [k]: e.target.value.replace(/\D/g, "").slice(0, 9) })} />
                      </span>
                    </div>
                    {fact.sources.length
                      ? fact.sources.map((s, i) => <p key={i} className="mt-1.5 text-soft wrap-anywhere">{s.docName}: “{s.quote}”</p>)
                      : <p className="mt-1 text-soft">{FIELDS[k].hint}. Not found in your documents.</p>}
                    {fact.check && (
                      <label className="mt-2 flex cursor-pointer items-start gap-2.5">
                        <input type="checkbox" className="mt-1 size-5 shrink-0 accent-ink" checked={checked.includes(k)} onChange={(e) => setChecked(e.target.checked ? [...checked, k] : checked.filter((x) => x !== k))} />
                        <span>{fact.check} <strong>I&apos;ve checked that {rupees(Number(values[k]))} is right.</strong></span>
                      </label>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {hidden > 0 && <button className="link mt-5" onClick={() => setShowAll(true)}>Add something that&apos;s missing</button>}
      {error && <p role="alert" className="notice notice-bad mt-5">{error}</p>}
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <button className="btn" disabled={busy || waiting > 0} onClick={() => answer(id, "review_figures", { amounts: Object.fromEntries(FIELD_KEYS.map((k) => [k, Number(values[k])])) })}>
          {busy ? "Comparing regimes…" : "Approve figures"}
        </button>
        {waiting > 0 && <span>{waiting} highlighted {waiting === 1 ? "figure" : "figures"} left to check</span>}
      </div>
    </>
  );
}
