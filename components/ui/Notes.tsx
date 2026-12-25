"use client";
import { motion } from "motion/react";

/** Rule notes laid out like index cards. The ones in use step forward and light up. */
export function Notes({ titles, used }: { titles: string[]; used: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Rule notes">
      {titles.map((title) => {
        const on = used.includes(title);
        return (
          <motion.li key={title} className={`rounded-[2px] border px-2.5 py-1 text-[.95rem] ${on ? "border-white bg-white font-medium text-ink" : "border-line text-dim"}`} initial={false} animate={{ y: on ? -3 : 0, opacity: used.length && !on ? 0.45 : 1 }} transition={{ type: "spring", stiffness: 300, damping: 22 }}>
            {title}
          </motion.li>
        );
      })}
    </ul>
  );
}
