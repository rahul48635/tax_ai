"use client";
import { motion } from "motion/react";
import { useStill } from "./ui/story";

const STEPS = ["Documents", "Figures", "Regime", "Final form"];

/** Where your return is. The yellow box is the stop that needs you, and a violet stamp marks each one you've finished. */
export function Track({ step }: { step: number }) {
  const still = useStill();
  return (
    <ol className="flex items-center gap-3 py-6 sm:gap-4">
      {STEPS.map((name, i) => {
        const now = i === step, done = i < step;
        return (
          <li key={name} className={`flex items-center gap-3 sm:gap-4 ${i ? "flex-1" : ""}`} aria-current={now ? "step" : undefined}>
            {i > 0 && (
              <span className="relative h-0.5 flex-1 bg-white/20">
                <motion.span className="absolute inset-0 origin-left bg-white" initial={false} animate={{ scaleX: i <= step ? 1 : 0 }} transition={{ duration: 0.6, ease: "easeInOut" }} />
              </span>
            )}
            <span className={`relative grid size-8 shrink-0 place-items-center rounded-lg border-2 transition-colors duration-300 ${done ? "border-violet" : now ? "border-marker" : "border-white/35"}`}>
              {now && !still && <motion.span className="absolute inset-0 rounded-lg border-2 border-marker" animate={{ scale: [1, 1.5], opacity: [0.8, 0] }} transition={{ duration: 1.5, repeat: 3 }} />}
              {done && <motion.span className="size-4 rounded-[4px] bg-violet" initial={{ scale: 2.4, rotate: -14, opacity: 0 }} animate={{ scale: 1, rotate: -4, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 18, delay: i * 0.08 }} />}
            </span>
            <span className={now ? "font-semibold whitespace-nowrap" : "sr-only text-dim md:not-sr-only"}>{name}{done && <span className="sr-only"> (done)</span>}</span>
          </li>
        );
      })}
    </ol>
  );
}
