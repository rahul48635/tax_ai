"use client";
import { motion } from "motion/react";

/** The three approvals land one after another when you reach the end of the page. */
export function ThreeYeses() {
  return (
    <motion.div className="paper mx-auto grid w-full max-w-lg gap-px bg-ink!" initial="wait" whileInView="yes" viewport={{ amount: 0.6, once: true }} transition={{ staggerChildren: 0.42, delayChildren: 0.25 }} aria-hidden>
      {[["Your figures", "Figures approved"], ["Your regime", "New regime"], ["Your form", "Form approved"]].map(([what, yes]) => (
        <motion.div key={what} className="flex min-h-24 items-center justify-between gap-4 bg-white px-6">
          <span className="text-xl font-semibold">{what}</span>
          <motion.span className="stamp animate-none!" variants={{ wait: { scale: 1.8, rotate: -12, opacity: 0 }, yes: { scale: 1, rotate: -4, opacity: 1, transition: { type: "spring", stiffness: 420, damping: 22 } } }}>{yes}<small>by you</small></motion.span>
        </motion.div>
      ))}
    </motion.div>
  );
}
