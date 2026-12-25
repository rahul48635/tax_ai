"use client";
import { motion } from "motion/react";

/** The rule notes as a drawer of index cards, seen from above. It riffles while searching, and the cards it used stand up. */
export function CardDrawer({ titles, used, busy }: { titles: string[]; used: string[]; busy: boolean }) {
  return (
    <div className="flex h-12 items-end gap-1.5 border-b-2 border-white/35 px-2" aria-hidden>
      {titles.map((title, i) => {
        const up = used.includes(title);
        return <motion.span key={title} className="h-7 max-w-5 flex-1 rounded-t-[2px]" initial={false} animate={{ y: busy ? [0, -11, 0] : 0, height: up ? 44 : 28, backgroundColor: up ? "#ffffff" : "#4a4c55" }} transition={{ y: busy ? { duration: 0.7, repeat: Infinity, delay: i * 0.05, repeatDelay: 0.25 } : { duration: 0.2 }, height: { type: "spring", stiffness: 320, damping: 20 }, backgroundColor: { duration: 0.25 } }} />;
      })}
    </div>
  );
}
