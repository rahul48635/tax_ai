"use client";
import { AnimatePresence, motion } from "motion/react";
import { PASSAGES } from "@/lib/rag/knowledge";
import { Cipher } from "../ui/Cipher";
import { Lock } from "../ui/Lock";
import { Notes } from "../ui/Notes";
import { useStory } from "../ui/story";

const VAULT = [3.2, 2.2] as const;
/** Personal details turn into code as the lock closes. */
export function VaultStory() {
  const { ref, step } = useStory(VAULT);
  const locked = step === 1;
  return (
    <div ref={ref} aria-hidden>
      <Lock open={!locked} className={`mb-5 size-11 transition-colors duration-500 ${locked ? "text-white" : "text-dim"}`} />
      <dl className="divide-y divide-line border-y border-line">
        {[["PAN", "ABCPE1234F"], ["Date of birth", "15 June 1990"], ["Bank account", "123456789012"]].map(([name, value]) => (
          <div key={name} className="flex justify-between gap-4 py-2"><dt className="text-dim">{name}</dt><dd><Cipher text={value} locked={locked} className="font-medium tabular-nums" /></dd></div>
        ))}
      </dl>
    </div>
  );
}

const KEPT = [1.6, 1.8, 3.4] as const;
/** The file goes in. Only its text comes out, already locked. */
export function KeptStory() {
  const { ref, step } = useStory(KEPT);
  return (
    <div ref={ref} className="mx-auto w-full max-w-72" aria-hidden>
      <div className="relative h-32 overflow-hidden">
        <motion.div className="paper absolute inset-x-10 top-3 h-40 px-4 py-3" initial={false} animate={{ y: step === 0 ? 0 : 130 }} transition={{ duration: step === 0 ? 0 : 1.3, ease: "easeIn" }}>
          <p className="font-bold">sample-form16.pdf</p>
          {[88, 70, 94, 60].map((w) => <span key={w} className="mt-2.5 block h-1.5 bg-rule" style={{ width: `${w}%` }} />)}
        </motion.div>
      </div>
      <div className="h-2.5 rounded-full bg-white" />
      <ul className="h-28 space-y-1.5 overflow-hidden pt-4 text-center text-[.95rem] text-dim">
        {["Gross salary under section 17", "Deduction under section 80C", "Tax deducted at source"].map((line, i) => (
          <motion.li key={line} initial={false} animate={{ y: step === 0 ? -50 : 0, opacity: step === 0 ? 0 : 1 }} transition={{ delay: step === 0 ? 0 : 0.5 + i * 0.22, duration: step === 0 ? 0 : 0.4 }}><Cipher text={line} locked={step === 2} /></motion.li>
        ))}
      </ul>
    </div>
  );
}

const ASK = [2.4, 1.9, 5.2] as const;
const QUESTION = "Does 80C count in the new regime?";
const NOTE = PASSAGES.find((p) => p.id === "80c")!;
const TITLES = ["The new regime is the default", "Section 87A rebate", "Standard deduction", "Section 80C", "Section 80D health insurance", "House rent allowance (HRA)", "Home loan interest", "Late filing fee"];
/** A question finds its rule note first. The answer is written from that note. */
export function AskStory() {
  const { ref, step } = useStory(ASK);
  return (
    <div ref={ref} aria-hidden>
      <p className="field flex items-center">
        <span>{Array.from(QUESTION, (c, i) => <motion.span key={`${step === 0}-${i}`} initial={{ opacity: step === 0 ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ delay: step === 0 ? i * 0.045 : 0, duration: 0 }}>{c}</motion.span>)}</span>
      </p>
      <div className="my-5"><Notes titles={TITLES} used={step > 0 ? [NOTE.title] : []} /></div>
      <div className="min-h-32 sm:min-h-24">
        <AnimatePresence>
          {step === 2 && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <p>No. Section 80C covers provident fund, PPF, ELSS and similar, up to ₹1,50,000, and it counts only in the old regime.</p>
              <p className="mt-1.5 text-dim">From the note “{NOTE.title}”, {NOTE.source}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

const SEAL = [2.8, 1.5, 3.4] as const;
/** An approval belongs to one exact form. Change a number and the approval falls off. */
export function SealStory() {
  const { ref, step } = useStory(SEAL);
  const changed = step > 0;
  return (
    <div ref={ref} className="paper mx-auto w-full max-w-72 px-5 py-4" aria-hidden>
      <p className="border-b-[1.5px] border-ink pb-2 font-bold">ITR-1, 2026-27</p>
      <p className="flex justify-between border-b border-rule py-2"><span className="text-soft">Total tax</span><span className="font-semibold">₹85,570</span></p>
      <p className="flex justify-between py-2"><span className="text-soft">Refund due</span><span className={`-mr-1 px-1 font-semibold transition-colors duration-300 ${changed ? "marked" : ""}`}>{changed ? "₹6,300" : "₹630"}</span></p>
      <div className="relative grid h-16 place-items-end">
        <AnimatePresence mode="popLayout">
          {step < 2 ? <motion.span key="seal" className="stamp" exit={{ rotate: 26, y: 70, opacity: 0, transition: { duration: 0.6, ease: "easeIn" } }}>Form approved<small>by you</small></motion.span>
            : <motion.span key="again" className="self-center font-semibold" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.45 } }}>It asks you again.</motion.span>}
        </AnimatePresence>
      </div>
    </div>
  );
}

const LATER = [2.4, 1, 1.9, 3] as const;
/** Close the tab at a stop. Days later, it is still at that stop. */
export function LaterStory() {
  const { ref, step } = useStory(LATER);
  const open = step === 0 || step === 3, back = step >= 2;
  return (
    <div ref={ref} aria-hidden>
      <p className="mb-4 flex h-9 items-center gap-3 text-xl font-semibold tabular-nums">
        <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9.5" /><motion.path d="M12 12V5.5" style={{ originX: "12px", originY: "12px" }} initial={false} animate={{ rotate: back ? 1440 : 0 }} transition={{ duration: back ? 1.6 : 0, ease: "easeInOut" }} /><motion.path d="M12 12h4" style={{ originX: "12px", originY: "12px" }} initial={false} animate={{ rotate: back ? 120 : 0 }} transition={{ duration: back ? 1.6 : 0, ease: "easeInOut" }} /></svg>
        {step < 2 ? "Friday, 9:40 pm" : step === 2 ? "…" : "Sunday, 8:05 am"}
      </p>
      <div className="grid h-40 items-center">
        <motion.div className="overflow-hidden rounded-xl border border-white/35 bg-black" initial={false} animate={{ scaleY: open ? 1 : 0.015, opacity: step === 2 ? 0.35 : 1 }} transition={{ duration: 0.32, ease: "easeInOut" }}>
          <p className="flex gap-1.5 border-b border-line px-4 py-3">{[0, 1, 2].map((i) => <span key={i} className="size-2.5 rounded-full bg-white/30" />)}</p>
          <div className="px-4 py-4"><p className="text-dim">Stop 2 of 3</p><p className="mt-0.5 text-lg font-semibold">Which regime?</p><span className="mt-3 block h-2 w-24 rounded-full bg-marker" /></div>
        </motion.div>
      </div>
    </div>
  );
}
