"use client";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { Lock } from "../ui/Lock";
import { useStory } from "../ui/story";
import { StoryList } from "./StoryList";

const SECONDS = [2.6, 2.8, 3.6, 5] as const;
const STEPS = [
  ["It opens locked PDFs", "Portal passwords are made from your PAN and date of birth, so those files open by themselves."],
  ["It reads every line", "Long documents are read in parts, so nothing near the end gets skipped."],
  ["It keeps the exact words", "Every figure arrives with the line it came from, so you can check it yourself."],
  ["It compares your documents", "When two of them disagree, the figure turns yellow and waits for you."],
] as const;

const LINES = [
  { id: "salary", text: "Gross salary under section 17:", amount: "14,50,000.00" },
  { text: "Allowances exempt under section 10:", amount: "1,20,000.00" },
  { id: "80c", text: "Deduction under section 80C:", amount: "1,50,000.00" },
  { text: "Employer contribution, 80CCD(2):", amount: "60,000.00" },
  { id: "tds", text: "Total tax deducted at source:", amount: "84,000.00" },
];
const FIGURES = [
  { id: "salary", label: "Gross salary", amount: "₹14,50,000" },
  { id: "80c", label: "80C investments", amount: "₹1,50,000" },
  { id: "tds", label: "Tax already deducted", amount: "₹84,000", better: "₹86,200" },
];

/** Upload, unlock, read, compare: what happens to your documents after you add them. */
export function ReadingStory() {
  const { ref, step, choose } = useStory(SECONDS);
  const differs = step === 3;
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.35fr] lg:gap-16">
      <StoryList steps={STEPS} seconds={SECONDS} step={step} choose={choose} />
      <div ref={ref} className="panel @container overflow-hidden p-5 sm:p-8" aria-hidden>
        <LayoutGroup id="reading">
          <div className="grid gap-6 @xl:grid-cols-[1.12fr_1fr] @xl:gap-8">
            <div className="relative">
              <motion.div className="paper relative overflow-hidden" initial={false} animate={{ rotate: differs ? -2.5 : 0, x: differs ? -6 : 0 }}>
                <p className="border-b-[1.5px] border-ink px-4 py-2.5 text-lg font-bold">Form 16</p>
                <motion.ul className="space-y-1 px-4 py-3" initial={false} animate={{ filter: step === 0 ? "blur(7px)" : "blur(0px)" }} transition={{ duration: 0.5 }}>
                  {LINES.map(({ id, text, amount }) => (
                    <li key={text} className="relative border-b border-rule py-1.5 text-[.95rem] leading-snug last:border-0">
                      {text} <span className={`px-0.5 transition-colors duration-500 ${id && step >= 2 ? "marked" : ""}`}>{amount}</span>
                      {id && step < 2 && <motion.span layoutId={id} className="absolute inset-0 opacity-0" />}
                    </li>
                  ))}
                </motion.ul>
                {step === 1 && <span className="beam absolute inset-x-0 h-9 bg-marker/70 mix-blend-multiply" />}
                <AnimatePresence>
                  {step === 0 && (
                    <motion.div className="absolute inset-0 grid place-content-center justify-items-center gap-3 text-ink" exit={{ opacity: 0 }} transition={{ delay: 0.35, duration: 0.25 }}>
                      <Lock open={false} className="size-14" />
                      <Password />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
              <AnimatePresence>
                {differs && (
                  <motion.div className="paper absolute -right-1 -bottom-5 w-[82%] px-4 py-3 shadow-[0_12px_40px_rgb(0_0_0/.35)] @xl:-right-5" initial={{ y: 60, rotate: 9, opacity: 0 }} animate={{ y: 0, rotate: 2.5, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: "spring", stiffness: 190, damping: 20 }}>
                    <p className="text-lg font-bold">Form 26AS</p>
                    <p className="text-[.95rem] leading-snug">Total tax deducted at source: <span className="marked px-0.5">86,200</span></p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <ul className="space-y-3 self-center">
              {FIGURES.map(({ id, label, amount, better }) => {
                const mine = step >= 2, waiting = differs && Boolean(better);
                return (
                  <li key={id} className={`relative rounded-lg border px-4 py-3 transition-colors duration-500 ${waiting ? "border-marker" : "border-line"}`}>
                    <p className="flex justify-between gap-3"><span className={mine ? "" : "text-dim"}>{label}</span><span className={`font-semibold tabular-nums ${mine ? "" : "text-dim"}`}>{mine ? (waiting ? better : amount) : "…"}</span></p>
                    {mine && <motion.span layoutId={id} className="absolute inset-0 rounded-lg bg-marker" initial={{ opacity: 0.85 }} animate={{ opacity: 0 }} transition={{ layout: { type: "spring", stiffness: 120, damping: 19 }, opacity: { delay: 0.55, duration: 0.6 } }} />}
                    <AnimatePresence initial={false}>
                      {waiting && <motion.p className="overflow-hidden text-[.95rem] leading-snug text-marker" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ delay: 0.5 }}>Form 26AS says ₹86,200, but Form 16 says ₹84,000.</motion.p>}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ul>
          </div>
        </LayoutGroup>
      </div>
    </div>
  );
}

/** The password being put together from the two details you already gave. */
function Password() {
  return (
    <p className="flex overflow-hidden rounded-[3px] border-[1.5px] border-ink bg-white text-[.95rem] font-semibold">
      <motion.span className="px-2.5 py-1" initial={{ x: -50, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.5, type: "spring", stiffness: 200, damping: 20 }}>Your PAN</motion.span>
      <motion.span className="border-l-[1.5px] border-ink px-2.5 py-1" initial={{ x: 50, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.9, type: "spring", stiffness: 200, damping: 20 }}>Date of birth</motion.span>
    </p>
  );
}
