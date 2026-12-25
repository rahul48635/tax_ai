"use client";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { useStill } from "./story";

const LINES = [90, 66, 82, 94, 58, 76, 88, 50];
const KEPT = [2, 5]; // the lines worth keeping

/** Pages being read. The light moves from one to the next, and the lines it keeps turn yellow. */
export function Pages({ names }: { names: string[] }) {
  const still = useStill();
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (still) return;
    const timer = setInterval(() => setAt((n) => n + 1), 2300);
    return () => clearInterval(timer);
  }, [still]);
  return (
    <div className="flex flex-wrap gap-4 py-6" aria-hidden>
      {names.map((name, i) => {
        const on = still || i === at % names.length;
        return (
          <motion.div key={i} className="paper relative h-52 w-36 overflow-hidden px-3.5 py-3" initial={false} animate={{ y: on ? -10 : 0, filter: `brightness(${on ? 1 : 0.4})` }} transition={{ duration: 0.35 }}>
            <p className="truncate font-bold">{name}</p>
            {LINES.map((width, line) => (
              <span key={line} className="relative mt-3 block h-1.5 bg-rule" style={{ width: `${width}%` }}>
                {KEPT.includes(line) && <motion.span className="absolute -inset-x-1 -inset-y-1.5 origin-left bg-marker" initial={false} animate={{ scaleX: on ? 1 : 0 }} transition={{ duration: 0.3, delay: on && !still ? 0.4 + line * 0.19 : 0 }} />}
                <span className={`absolute inset-0 ${KEPT.includes(line) && on ? "bg-ink" : "bg-rule"}`} />
              </span>
            ))}
            {on && !still && <motion.span key={at} className="absolute inset-x-0 h-9 bg-marker/60 mix-blend-multiply" initial={{ top: "4%" }} animate={{ top: "104%" }} transition={{ duration: 2.1, ease: "linear" }} />}
          </motion.div>
        );
      })}
    </div>
  );
}
