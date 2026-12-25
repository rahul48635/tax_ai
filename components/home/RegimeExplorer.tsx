"use client";
import { useMemo, useState } from "react";
import { compute } from "@/lib/tax/calculate";
import { FIELD_KEYS, rupees, type Amounts } from "@/lib/tax/fields";
import type { Regime } from "@/lib/tax/rules";
import { Staircase } from "../Staircase";
import { Money } from "../ui/Money";

const LAKH = 100_000;
const NONE = Object.fromEntries(FIELD_KEYS.map((k) => [k, 0])) as Amounts;
const tax = (salary: number, deductions: number, regime: Regime) =>
  compute({ ...NONE, grossSalary: salary, exemptAllowances: deductions }, regime, "under60", "onTime");

/** The smallest deductions, to the nearest thousand, that make the old regime cheaper. */
function breakEven(salary: number) {
  const target = tax(salary, 0, "new").tax;
  if (!target || tax(salary, salary, "old").tax >= target) return null;
  let low = 0, high = salary;
  while (high - low > 500) {
    const middle = (low + high) / 2;
    if (tax(salary, middle, "old").tax < target) high = middle;
    else low = middle;
  }
  return Math.ceil(high / 1000) * 1000;
}

/** A working comparison, using the same calculator that prepares the return. */
export function RegimeExplorer() {
  const [salary, setSalary] = useState(15 * LAKH);
  const [deductions, setDeductions] = useState(2.5 * LAKH);
  const results = { new: tax(salary, deductions, "new"), old: tax(salary, deductions, "old") };
  const gap = results.old.tax - results.new.tax;
  const turn = useMemo(() => breakEven(salary), [salary]);
  const reach = Math.max(salary, 24 * LAKH);
  return (
    <div className="panel p-5 sm:p-8 lg:p-10">
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[1fr_1.9fr]">
        <div className="flex flex-col gap-7">
          <p className="min-h-[5.2rem] text-[1.75rem] leading-tight font-semibold" aria-live="polite">
            {gap === 0 ? "Both regimes cost you the same" : <>The {gap > 0 ? "new" : "old"} regime saves you <Money value={Math.abs(gap)} className="block text-marker" /></>}
          </p>
          <Slider label="Your salary" value={salary} min={5 * LAKH} max={50 * LAKH} step={LAKH / 2} onChange={setSalary} />
          <Slider label="Deductions in the old regime" value={deductions} min={0} max={10 * LAKH} step={LAKH / 10} onChange={setDeductions} mark={turn !== null && turn <= 10 * LAKH ? turn : undefined} />
          <p className="text-dim">
            {turn === null ? "At this salary, deductions can't make the old regime cheaper." : <>At this salary, the old regime wins above about <strong className="font-semibold text-white">{rupees(turn)}</strong> of deductions, such as 80C, HRA and home loan interest.</>}
          </p>
        </div>
        <div className="grid gap-8">
          {(["new", "old"] as const).map((r) => {
            const cheaper = r === "new" ? gap >= 0 : gap <= 0;
            return (
              <div key={r}>
                <p className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
                  <span className={`text-xl font-semibold ${cheaper ? "" : "text-dim"}`}>{r === "new" ? "New regime" : "Old regime"}</span>
                  <span className={cheaper ? "" : "text-dim"}>Tax <Money value={results[r].tax} className="text-xl font-semibold" /></span>
                </p>
                <div className="hidden sm:block"><Staircase result={results[r]} reach={reach} lit={cheaper} /></div>
                <div className="sm:hidden"><Staircase result={results[r]} reach={reach} lit={cheaper} width={310} /></div>
              </div>
            );
          })}
        </div>
      </div>
      <p className="mt-8 border-t border-line pt-4 text-dim">
        Each step is a tax slab, as wide as the income in it and as tall as its rate. The lit area is your tax. The bar below
        shows income that deductions keep untaxed. This is for someone under 60 with only a salary, filing on time.
      </p>
    </div>
  );
}

function Slider({ label, value, min, max, step, onChange, mark }: { label: string; value: number; min: number; max: number; step: number; onChange: (n: number) => void; mark?: number }) {
  const at = (n: number) => ((n - min) / (max - min)) * 100;
  return (
    <label className="block">
      <span className="flex justify-between gap-3"><span>{label}</span><span className="font-semibold tabular-nums">{rupees(value)}</span></span>
      <span className="relative mt-2 block">
        <input type="range" className="slider" min={min} max={max} step={step} value={value} aria-valuetext={rupees(value)} onChange={(e) => onChange(Number(e.target.value))} style={{ "--filled": `${at(value)}%` } as React.CSSProperties} />
        {mark !== undefined && <span className="pointer-events-none absolute top-1/2 h-5 w-0.5 -translate-y-1/2 bg-marker" style={{ left: `calc(${at(mark)}% + ${11 - at(mark) * 0.22}px)` }} />}
      </span>
    </label>
  );
}
