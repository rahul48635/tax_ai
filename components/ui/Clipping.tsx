"use client";
import { motion } from "motion/react";

/** The words a figure came from, cut out of the document. The marker runs over them as they come into view. */
export function Clipping({ doc, quote, className = "" }: { doc: string; quote: string; className?: string }) {
  return (
    <p className={`paper w-fit max-w-full px-3 py-1.5 text-[.95rem] leading-snug shadow-none wrap-anywhere ${className}`}>
      <span className="text-soft">{doc}: </span>
      <motion.mark className="bg-transparent bg-[linear-gradient(var(--color-marker),var(--color-marker))] bg-no-repeat px-0.5 text-ink" initial={{ backgroundSize: "0% 100%" }} whileInView={{ backgroundSize: "100% 100%" }} viewport={{ once: true, amount: 0.8 }} transition={{ duration: 0.6, delay: 0.25, ease: "easeInOut" }}>{quote}</motion.mark>
    </p>
  );
}
