"use client";
import { motion } from "motion/react";

/** The one form TaxAI can fill in. It loses its light when your year needs a different one. */
export function OneForm({ fits }: { fits: boolean }) {
  return (
    <motion.div className="paper h-44 w-32 shrink-0 px-3 py-2.5" initial={false} animate={{ rotate: fits ? 0 : -9, y: fits ? 0 : 6, filter: `brightness(${fits ? 1 : 0.34})` }} transition={{ type: "spring", stiffness: 210, damping: 17 }} aria-hidden>
      <p className="border-b-[1.5px] border-ink pb-1 text-lg font-bold">ITR-1</p>
      {[92, 64, 80, 55, 88, 70, 46].map((w) => <span key={w} className="mt-2.5 block h-1.5 bg-rule" style={{ width: `${w}%` }} />)}
    </motion.div>
  );
}
