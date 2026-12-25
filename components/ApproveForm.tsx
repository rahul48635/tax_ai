"use client";
import { motion } from "motion/react";
import { useState } from "react";
import { rupees } from "@/lib/tax/fields";
import type { ReturnForm } from "@/lib/tax/form";
import { FormSheet } from "./FormSheet";
import { useAction } from "./useAction";

export function ApproveForm({ id, form, formHash }: { id: string; form: ReturnForm; formHash: string }) {
  const { answer, error, busy } = useAction();
  const [agreed, setAgreed] = useState(false);
  const [sent, setSent] = useState(false);
  const t = form.taxpayer;
  const who = [["Name", t.fullName], ["PAN", t.pan], ["Address", t.address], ["Refund account", `${t.bankAccount}, ${t.ifsc}`]];
  async function approve() {
    setSent(true);
    if (!(await answer(id, "approve_form", { formHash }))) setSent(false);
  }
  return (
    <>
      <h1>Read the finished form</h1>
      <p className="mt-3 max-w-[60ch] text-dim">This is everything that will be submitted, under the {form.regime} regime{form.belated ? ", as a late return" : ""}.</p>
      <div className="mt-7">
        <FormSheet
          heading={`${form.form}, assessment year ${form.assessmentYear}`}
          top={<dl className="grid gap-x-8 gap-y-2.5 border-b-[1.5px] border-ink px-5 py-4 sm:grid-cols-2">{who.map(([k, v]) => <div key={k}><dt className="text-soft">{k}</dt><dd className="font-medium wrap-anywhere">{v}</dd></div>)}</dl>}
          sections={form.sections}
          footer={
            <>
              <p className="flex justify-between bg-ink px-5 py-3 text-xl font-bold text-white"><span>{form.balance > 0 ? "Tax to pay" : "Refund due"}</span><span className="tabular-nums">{rupees(Math.abs(form.balance))}</span></p>
              <StampHere agreed={agreed} sent={sent} />
            </>
          }
        />
      </div>
      {form.balance > 0 && <p className="mt-4">Interest for late or short payment (sections 234A, 234B and 234C) isn&apos;t included in this amount.</p>}
      <label className="mt-7 flex cursor-pointer items-start gap-3"><input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-violet" checked={agreed} disabled={sent} onChange={(e) => setAgreed(e.target.checked)} />I have read this form, and the figures are correct and complete.</label>
      {error && <p role="alert" className="notice notice-bad mt-5">{error}</p>}
      <div className="mt-6 flex flex-wrap gap-4">
        <button className="btn" disabled={busy || !agreed} onClick={approve}>{sent ? "Submitting…" : "Approve and submit to practice portal"}</button>
        <button className="btn btn-quiet" disabled={busy} onClick={() => answer(id, "approve_form", { back: true })}>Change the regime</button>
      </div>
    </>
  );
}

/** The box at the foot of the form. Your tick brings the stamp over it, and approving presses it down. */
function StampHere({ agreed, sent }: { agreed: boolean; sent: boolean }) {
  return (
    <div className="flex items-center justify-between gap-6 px-5 py-5" aria-hidden>
      <span className="whitespace-nowrap text-soft">Your approval</span>
      <span className={`relative grid h-20 w-44 place-items-center sm:w-52 rounded border-[1.5px] border-dashed transition-colors duration-300 ${agreed ? "border-stamp/50" : "border-ink/50 bg-marker/70"}`}>
        <motion.span className="font-medium" initial={false} animate={{ opacity: agreed ? 0 : 1 }}>Waiting for you</motion.span>
        <motion.span className="stamp absolute animate-none! bg-white/80" initial={false} animate={sent ? { scale: 1, y: 0, rotate: -4, opacity: 1 } : { scale: 1.22, y: agreed ? -20 : -70, rotate: -9, opacity: agreed ? 0.55 : 0 }} transition={sent ? { type: "spring", stiffness: 700, damping: 26 } : { type: "spring", stiffness: 200, damping: 20 }}>Form approved<small>by you</small></motion.span>
      </span>
    </div>
  );
}
