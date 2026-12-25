"use client";
import { motion } from "motion/react";

/** The steps of a story, in words. The current one is open, and choosing one stops the story there. */
export function StoryList({ steps, seconds, step, choose }: { steps: readonly (readonly [string, string])[]; seconds: readonly number[]; step: number; choose: (n: number) => void }) {
  return (
    <ol>
      {steps.map(([title, text], i) => {
        const on = i === step;
        return (
          <li key={title} className="relative border-b border-line">
            <button className="block w-full cursor-pointer py-4 text-left" aria-expanded={on} onClick={() => choose(i)}>
              <span className={`text-xl font-semibold transition-colors ${on ? "" : "text-dim hover:text-white"}`}>{title}</span>
              <motion.span className="block overflow-hidden text-dim" initial={false} animate={{ height: on ? "auto" : 0, opacity: on ? 1 : 0 }} transition={{ duration: 0.3 }}>
                <span className="block max-w-[46ch] pt-1.5">{text}</span>
              </motion.span>
            </button>
            {on && <motion.span key={step} className="absolute bottom-[-1px] left-0 h-px w-full origin-left bg-white" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: seconds[i], ease: "linear" }} />}
          </li>
        );
      })}
    </ol>
  );
}
