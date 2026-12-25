"use client";
import { AnimatePresence, motion, useInView } from "motion/react";
import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { FormSheet } from "../FormSheet";
import { useStill } from "../ui/story";

const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false });

/** Three rounds of: figures arrive, it asks, the stamp lands. Then the return is sent, and the form is replaced. */
const ASKS = [
  ["These figures came from your documents. Are they right?", "Approve the figures"],
  ["The new regime saves you ₹54,740. Use it?", "Use the new regime"],
  ["This is the finished form. Your refund is ₹630.", "Approve the form"],
] as const;
const SECONDS = { fill: 1.9, ask: 3.4, stamp: 1.35, done: 4, leave: 1.1 };
const LAST = 10;
const partOf = (step: number) => (step === 9 ? "done" : step === LAST ? "leave" : (["fill", "ask", "stamp"] as const)[step % 3]);

const WIDE = "(min-width: 768px)";
const useWide = () => useSyncExternalStore((f) => { const m = matchMedia(WIDE); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, () => matchMedia(WIDE).matches, () => false);

/** If 3D can't run on this device, the paper version below it simply stays. */
class Quietly extends Component<{ children: React.ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function HeroStage() {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { amount: 0.3 });
  const still = useStill();
  const wide = useWide();
  const [step, setStep] = useState(0);
  const [mine, setMine] = useState(false); // after your first yes, it really waits for you
  const [solid, setSolid] = useState(false); // the 3D form is on screen
  const part = partOf(step);
  useEffect(() => {
    if (!visible || still || (part === "ask" && mine)) return;
    const timer = setTimeout(() => setStep(step === LAST ? 0 : step + 1), SECONDS[part] * 1000);
    return () => clearTimeout(timer);
  }, [visible, still, mine, step, part]);

  const now = still ? 9 : step;
  const has = (round: number) => now < LAST && now >= round * 3 + 1;
  const yes = (round: number) => now < LAST && now >= round * 3 + 2;
  const sections = [
    { title: "Income", lines: [{ label: "Gross salary", amount: has(0) ? 1450000 : null }, { label: "Interest and dividends", amount: has(0) ? 33500 : null }], stamp: yes(0) ? { text: "Figures approved", when: "by you" } : undefined },
    { title: "Old or new regime", lines: [{ label: "New regime tax", amount: has(1) ? 85570 : null }, { label: "Old regime tax", amount: has(1) ? 140310 : null }], stamp: yes(1) ? { text: "New regime", when: "chosen by you" } : undefined },
    { title: "Final form", lines: [{ label: "Tax already deducted", amount: has(2) ? 86200 : null }, { label: "Refund due", amount: has(2) ? 630 : null }], stamp: yes(2) ? { text: "Form approved", when: "by you" } : undefined },
  ];
  const ask = now % 3 === 1 && now < 9 ? ASKS[Math.floor(now / 3)] : null;

  return (
    <div ref={ref} className="relative">
      <div className="relative min-h-[33rem] md:h-[41rem]">
        <div className={`mx-auto max-w-sm pt-2 transition-opacity duration-700 md:pt-10 ${solid ? "opacity-0" : ""}`}>
          <div className="min-h-[31rem]"><FormSheet heading="Your ITR-1, 2026-27" sections={sections} /></div>
        </div>
        {wide && !still && (
          <Quietly onFail={() => setSolid(false)}>
            <div className={`absolute inset-y-0 -right-8 -left-8 transition-opacity duration-700 xl:-left-16 ${solid ? "" : "opacity-0"}`} aria-hidden>
              <HeroScene step={step} playing={visible} onReady={() => setSolid(true)} />
            </div>
          </Quietly>
        )}
      </div>
      <div className="relative z-10 mt-3 min-h-28 md:absolute md:inset-x-0 md:bottom-0 md:mt-0">
        <AnimatePresence mode="wait">
          {(ask || now === 9) && (
            <motion.div key={now} className="mx-auto flex max-w-lg flex-wrap items-center justify-between gap-x-5 gap-y-3 rounded-2xl border border-white/25 bg-black/80 px-5 py-4 backdrop-blur-md" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.2 }}>
              <p className="min-w-52 flex-1 leading-snug">{ask ? ask[0] : "Three approvals, and it's sent to the practice portal."}</p>
              {ask ? <button className="btn" onClick={() => { setMine(true); setStep(step + 1); }}>{ask[1]}</button>
                : !still && <button className="btn btn-quiet" onClick={() => { setMine(true); setStep(LAST); }}>Play it again</button>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
