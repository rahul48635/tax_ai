"use client";
import { useState } from "react";
import type { Explanation } from "@/lib/agent/explain";
import type { Comparison } from "@/lib/tax/calculate";
import { rupees } from "@/lib/tax/fields";
import type { AgeBand, Regime } from "@/lib/tax/rules";
import { Sources } from "./Sources";
import { Staircase } from "./Staircase";
import { useAction } from "./useAction";

const REGIMES = ["new", "old"] as const;
const NAME = { new: "New regime", old: "Old regime" };
const LAKH = 100_000;

export function ChooseRegime({ id, comparison: c, explanation, band }: { id: string; comparison: Comparison; explanation: Explanation; band: AgeBand }) {
  const { answer, error, busy } = useAction();
  const [regime, setRegime] = useState(c.recommended);
  const sum = (r: Regime) => c[r].deductions.reduce((s, d) => s + d.amount, 0);
  const rows: [string, (r: Regime) => string][] = [
    ["Income", (r) => rupees(c[r].grossIncome)],
    ["Deductions", (r) => rupees(sum(r))],
    ["Taxable income", (r) => rupees(c[r].taxableIncome)],
    ["Total tax", (r) => rupees(c[r].tax)],
    ...(c.new.lateFee || c.old.lateFee ? [["Late fee", (r) => rupees(c[r].lateFee)] as [string, (r: Regime) => string]] : []),
    ["Already paid", (r) => rupees(c[r].paid)],
    ["You get or pay", (r) => (c[r].balance > 0 ? `Pay ${rupees(c[r].balance)}` : `Refund ${rupees(-c[r].balance)}`)],
  ];
  // Both drawings share one scale, so their lit areas can be compared.
  const reach = Math.max(12, Math.ceil(c.new.grossIncome / LAKH) + 2) * LAKH;
  return (
    <>
      <h1>{c.available.length === 1 ? "Only the new regime is available" : c.saving ? `The ${c.recommended} regime saves you ${rupees(c.saving)}` : "Both regimes cost you the same"}</h1>
      <p className="mt-4 max-w-[62ch] text-lg">{explanation.text}</p>
      <Sources sources={explanation.sources} />

      <fieldset className="mt-8 grid gap-4 sm:grid-cols-2">
        <legend className="sr-only">Regime</legend>
        {REGIMES.map((r) => {
          const on = regime === r, can = c.available.includes(r);
          return (
            <label key={r} className={`panel flex flex-col p-5 transition-colors duration-300 ${on ? "border-white! bg-white/10!" : ""} ${can ? "cursor-pointer hover:border-white/60" : "opacity-60"}`}>
              <span className="flex items-center gap-2.5 text-lg font-semibold">
                <input type="radio" name="regime" className="size-5 accent-white" checked={on} disabled={!can} onChange={() => setRegime(r)} />{NAME[r]}
              </span>
              <span className="mt-2 text-3xl font-semibold tabular-nums">{can ? rupees(c[r].tax) : <span className="text-xl">Not on a late return</span>}</span>
              <span className="text-dim">{can ? "Total tax" : "It has to be chosen by 31 July"}</span>
              <span className="mt-auto block pt-6"><Staircase result={c[r]} reach={reach} lit={on} band={band} width={310} /></span>
            </label>
          );
        })}
      </fieldset>
      <p className="mt-3 text-dim">Each step is a tax slab, as wide as the income in it and as tall as its rate. The lit area is your tax.</p>

      <table className="mt-8 w-full border-collapse">
        <thead><tr className="border-b border-white/40">
          <td />
          {REGIMES.map((r) => <th key={r} scope="col" className={`py-2.5 pl-4 text-right font-semibold transition-colors ${regime === r ? "" : "text-dim"}`}>{r === "new" ? "New" : "Old"}<span className="hidden sm:inline"> regime</span></th>)}
        </tr></thead>
        <tbody>{rows.map(([label, value]) => {
          const strong = label === "Total tax" || label.startsWith("You") ? "font-semibold" : "";
          return (
            <tr key={label} className="border-b border-line">
              <th scope="row" className={`py-2.5 text-left font-normal ${strong}`}>{label}</th>
              {REGIMES.map((r) => <td key={r} className={`py-2.5 pl-4 text-right tabular-nums transition-colors ${strong} ${regime === r ? "" : "text-dim"} ${c.available.includes(r) ? "" : "line-through"}`}>{value(r)}</td>)}
            </tr>
          );
        })}</tbody>
      </table>
      <details className="mt-6"><summary className="cursor-pointer font-medium">See the deductions counted in each regime</summary>
        <div className="mt-4 grid gap-x-10 gap-y-6 sm:grid-cols-2">{REGIMES.map((r) => (
          <div key={r}><h3>{NAME[r]}</h3>
            {c[r].deductions.map((d) => <p key={d.label} className="flex justify-between gap-3 border-b border-line py-2"><span>{d.label}</span><span className="tabular-nums">{rupees(d.amount)}</span></p>)}
          </div>
        ))}</div>
      </details>

      {error && <p role="alert" className="notice notice-bad mt-6">{error}</p>}
      <div className="mt-9 flex flex-wrap gap-4">
        <button className="btn" disabled={busy} onClick={() => answer(id, "choose_regime", { regime })}>{busy ? "One moment…" : `Use the ${regime} regime`}</button>
        <button className="btn btn-quiet" disabled={busy} onClick={() => answer(id, "choose_regime", { back: true })}>Change the figures</button>
      </div>
    </>
  );
}
