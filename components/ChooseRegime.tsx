"use client";
import { useState } from "react";
import type { Explanation } from "@/lib/agent/explain";
import type { Comparison } from "@/lib/tax/calculate";
import { rupees } from "@/lib/tax/fields";
import { Sources } from "./Sources";
import { useAction } from "./useAction";

export function ChooseRegime({ id, comparison: c, explanation }: { id: string; comparison: Comparison; explanation: Explanation }) {
  const { answer, error, busy } = useAction();
  const [regime, setRegime] = useState(c.recommended);
  const sum = (r: "new" | "old") => c[r].deductions.reduce((s, d) => s + d.amount, 0);
  const rows: [string, (r: "new" | "old") => string][] = [
    ["Income", (r) => rupees(c[r].grossIncome)],
    ["Deductions", (r) => rupees(sum(r))],
    ["Taxable income", (r) => rupees(c[r].taxableIncome)],
    ["Total tax", (r) => rupees(c[r].tax)],
    ...(c.new.lateFee || c.old.lateFee ? [["Late fee", (r) => rupees(c[r].lateFee)] as [string, (r: "new" | "old") => string]] : []),
    ["Already paid", (r) => rupees(c[r].paid)],
    ["You get or pay", (r) => (c[r].balance > 0 ? `Pay ${rupees(c[r].balance)}` : `Refund ${rupees(-c[r].balance)}`)],
  ];
  return (
    <>
      <h1>{c.available.length === 1 ? "Only the new regime is available" : c.saving ? `The ${c.recommended} regime saves you ${rupees(c.saving)}` : "Both regimes cost you the same"}</h1>
      <p className="mt-4 max-w-[62ch]">{explanation.text}</p>
      <Sources sources={explanation.sources} />
      <div className="mt-7 overflow-x-auto">
        <table className="sheet w-full border-collapse">
          <thead><tr className="border-b-[1.5px] border-ink">
            <td className="px-3 py-3 sm:px-5" />
            {(["new", "old"] as const).map((r) => (
              <th key={r} scope="col" className={`px-3 py-3 text-right sm:px-5 ${regime === r ? "bg-ink text-white" : ""}`}>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input type="radio" name="regime" className="size-5 accent-stamp" checked={regime === r} disabled={!c.available.includes(r)} onChange={() => setRegime(r)} />
                  {r === "new" ? "New" : "Old"}<span className="hidden sm:inline"> regime</span>
                </label>
              </th>
            ))}
          </tr></thead>
          <tbody>{rows.map(([label, value]) => (
            <tr key={label} className={`border-b border-rule last:border-b-0 ${label === "Total tax" || label.startsWith("You") ? "font-bold" : ""}`}>
              <th scope="row" className="px-3 py-2.5 text-left font-[inherit] sm:px-5">{label}</th>
              {(["new", "old"] as const).map((r) => <td key={r} className={`px-3 py-2.5 text-right tabular-nums sm:px-5 ${c.available.includes(r) ? "" : "text-soft line-through"}`}>{value(r)}</td>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
      <details className="mt-5"><summary className="cursor-pointer font-medium">See the deductions counted in each regime</summary>
        <div className="mt-3 grid gap-6 sm:grid-cols-2">{(["new", "old"] as const).map((r) => (
          <div key={r}><h3 className="font-semibold">{r === "new" ? "New regime" : "Old regime"}</h3>
            {c[r].deductions.map((d) => <p key={d.label} className="flex justify-between gap-3 border-b border-rule py-1.5"><span>{d.label}</span><span className="tabular-nums">{rupees(d.amount)}</span></p>)}
          </div>
        ))}</div>
      </details>
      {error && <p role="alert" className="notice notice-bad mt-5">{error}</p>}
      <div className="mt-8 flex flex-wrap gap-4">
        <button className="btn" disabled={busy} onClick={() => answer(id, "choose_regime", { regime })}>{busy ? "One moment…" : `Use the ${regime} regime`}</button>
        <button className="btn btn-quiet" disabled={busy} onClick={() => answer(id, "choose_regime", { back: true })}>Change the figures</button>
      </div>
    </>
  );
}
