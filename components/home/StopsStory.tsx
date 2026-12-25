"use client";
import { AnimatePresence, motion } from "motion/react";
import { useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useStill } from "../ui/story";

const STEPS: { name: string; doing: string; ask?: string; yes?: string }[] = [
  { name: "Read", doing: "Reading your documents" },
  { name: "Match", doing: "Matching figures across them" },
  { name: "Figures", doing: "", ask: "Are these figures right?", yes: "Approve the figures" },
  { name: "Check", doing: "Checking that ITR-1 fits you" },
  { name: "Compare", doing: "Working out both regimes" },
  { name: "Regime", doing: "", ask: "The new regime costs you less. Use it?", yes: "Use the new regime" },
  { name: "Fill in", doing: "Filling in the form" },
  { name: "Form", doing: "", ask: "Is the finished form right?", yes: "Approve the form" },
  { name: "Submit", doing: "Sent to the practice portal" },
];

/** The whole run on one line. It stops at the three places that need you, and you can play it. */
export function StopsStory() {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { amount: 0.5 });
  const still = useStill();
  const [at, setAt] = useState(0);
  const [mine, setMine] = useState(false); // once you press a button, it waits for you every time
  const step = STEPS[at];
  useEffect(() => {
    if (!visible || still || (step.ask && mine)) return;
    const timer = setTimeout(() => setAt((at + 1) % STEPS.length), step.ask ? 3200 : at === STEPS.length - 1 ? 3400 : 1100);
    return () => clearTimeout(timer);
  }, [visible, still, step, at, mine]);
  return (
    <div ref={ref} className="panel p-5 sm:p-8 lg:p-10">
      <ol className="relative grid grid-cols-9">
        <span className="absolute top-1/2 right-[5.55%] left-[5.55%] h-px -translate-y-1/2 bg-line" aria-hidden />
        <motion.span className="absolute top-1/2 right-[5.55%] left-[5.55%] h-0.5 origin-left -translate-y-1/2 bg-white" aria-hidden initial={false} animate={{ scaleX: at / 8 }} transition={{ duration: 0.5, ease: "easeInOut" }} />
        {STEPS.map(({ name, ask }, i) => (
          <li key={name} className="relative grid h-14 place-items-center" aria-current={i === at ? "step" : undefined}>
            <span className="sr-only">{name}{ask ? ", needs your approval" : ""}</span>
            {ask ? (
              <span className={`relative grid size-9 place-items-center rounded-lg border-2 bg-black transition-colors duration-300 sm:size-12 ${i === at ? "border-marker" : i < at ? "border-violet" : "border-white/35"}`}>
                {i === at && !still && <motion.span className="absolute inset-0 rounded-lg border-2 border-marker" animate={{ scale: [1, 1.5], opacity: [0.8, 0] }} transition={{ duration: 1.5, repeat: Infinity }} />}
                <AnimatePresence>{i < at && <motion.span className="size-4 rounded-[4px] bg-violet sm:size-6" initial={{ scale: 2.4, rotate: -14, opacity: 0 }} animate={{ scale: 1, rotate: -4, opacity: 1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 18 }} />}</AnimatePresence>
              </span>
            ) : <span className={`size-3 rounded-full transition-colors duration-300 ${i <= at ? "bg-white" : "bg-[#55575f]"}`} />}
          </li>
        ))}
      </ol>
      <ol className="mt-1 hidden grid-cols-9 text-center sm:grid" aria-hidden>
        {STEPS.map(({ name, ask }, i) => <li key={name} className={`text-[.95rem] ${i === at ? "font-semibold" : ask ? "" : "text-dim"}`}>{name}</li>)}
      </ol>
      <div className="mt-6 flex min-h-24 items-center justify-center border-t border-line pt-6 text-center">
        <AnimatePresence mode="wait">
          <motion.div key={at} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.16 }} className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
            {step.ask ? (
              <>
                <p className="text-xl font-semibold">{step.ask}</p>
                <button className="btn" onClick={() => { setMine(true); setAt(at + 1); }}>{step.yes}</button>
              </>
            ) : <p className="text-xl text-dim">{step.doing}{at === 8 ? "." : "…"} {at === 8 && mine && <button className="link text-white" onClick={() => setAt(0)}>Play it again</button>}</p>}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
