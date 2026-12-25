"use client";
import { motion } from "motion/react";
import type { Computation } from "@/lib/tax/calculate";
import { rupees } from "@/lib/tax/fields";
import { RULES, type AgeBand } from "@/lib/tax/rules";

const H = 190, TOP = 26, BASE = H - 30;
const short = (n: number) => `₹${n / 100_000}L`;

/**
 * How a regime taxes you, drawn to scale. Each step is one slab: as wide as the income in it and as
 * tall as its rate, so the lit area is the tax. Deductions pull the light back from the right.
 * `width` is about how many pixels it will get, which keeps its labels at a readable size.
 */
export function Staircase({ result: r, reach, lit, band = "under60", width: W = 600 }: { result: Computation; reach: number; lit: boolean; band?: AgeBand; width?: number }) {
  const slabs = r.regime === "new" ? RULES.slabs.new : RULES.slabs.old[band];
  const x = (n: number) => (Math.min(n, reach) / reach) * W;
  const y = (rate: number) => BASE - (rate / 0.3) * (BASE - TOP);
  const free = r.slabTax > 0 && r.tax === 0; // the rebate cancels it
  const steps = slabs.map(([to, rate], i) => ({ from: i ? slabs[i - 1][0] : 0, to: Math.min(to, reach), rate })).filter((s) => s.from < reach);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full overflow-visible" role="img" aria-label={`${r.regime === "new" ? "New" : "Old"} regime: ${rupees(r.taxableIncome)} is taxable, and the tax is ${rupees(r.tax)}.`}>
      {steps.map(({ from, to, rate }) => rate > 0 && (
        <g key={from}>
          <rect x={x(from)} y={y(rate)} width={x(to) - x(from)} height={BASE - y(rate)} fill="#fff" opacity="0.07" />
          <motion.rect x={x(from)} y={y(rate)} height={BASE - y(rate)} fill="#fff" initial={false} animate={{ width: Math.max(0, x(Math.min(r.taxableIncome, to)) - x(from)), opacity: free ? 0.16 : lit ? 1 : 0.42 }} transition={{ type: "spring", stiffness: 170, damping: 26 }} />
          <path d={`M${x(from)} ${y(rate)}H${x(to)}`} stroke="#fff" strokeOpacity="0.45" strokeWidth="1.5" />
          {x(to) - x(from) > 26 && <text x={(x(from) + x(to)) / 2} y={y(rate) - 7} textAnchor="middle" fill="var(--color-dim)" fontSize="13" fontWeight="550">{Math.round(rate * 100)}%</text>}
        </g>
      ))}
      <path d={`M0 ${BASE}H${W}`} stroke="#fff" strokeOpacity="0.45" strokeWidth="1.5" />
      {/* The part of your income that deductions keep out of the slabs */}
      <motion.rect y={BASE + 4} height="6" rx="3" fill="#fff" fillOpacity="0.34" initial={false} animate={{ x: x(r.taxableIncome), width: Math.max(0, x(r.grossIncome) - x(r.taxableIncome)) }} transition={{ type: "spring", stiffness: 170, damping: 26 }} />
      {[0, 10, 20, 30, 40, 50].map((l) => l * 100_000).filter((n) => n <= reach).map((n) => (
        <text key={n} x={x(n)} y={H - 4} textAnchor={n === 0 ? "start" : n === reach ? "end" : "middle"} fill="var(--color-dim)" fontSize="13">{short(n)}</text>
      ))}
    </svg>
  );
}
