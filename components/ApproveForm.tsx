"use client";
import { useState } from "react";
import { rupees } from "@/lib/tax/fields";
import type { ReturnForm } from "@/lib/tax/form";
import { FormSheet } from "./FormSheet";
import { useAction } from "./useAction";

export function ApproveForm({ id, form, formHash }: { id: string; form: ReturnForm; formHash: string }) {
  const { answer, error, busy } = useAction();
  const [agreed, setAgreed] = useState(false);
  const t = form.taxpayer;
  return (
    <>
      <h1>Read the finished form</h1>
      <p className="mt-3 max-w-[62ch]">This is everything that will be submitted, under the {form.regime} regime{form.belated ? ", as a late return" : ""}.</p>
      <dl className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {[["Name", t.fullName], ["PAN", t.pan], ["Address", t.address], ["Refund account", `${t.bankAccount}, ${t.ifsc}`]].map(([k, v]) => <div key={k}><dt className="text-soft">{k}</dt><dd className="font-medium wrap-anywhere">{v}</dd></div>)}
      </dl>
      <div className="mt-6"><FormSheet heading={`${form.form}, assessment year ${form.assessmentYear}`} sections={form.sections} footer={
        <p className="flex justify-between border-t-[1.5px] border-ink bg-ink px-5 py-3 text-xl font-bold text-white"><span>{form.balance > 0 ? "Tax to pay" : "Refund due"}</span><span className="tabular-nums">{rupees(Math.abs(form.balance))}</span></p>
      } /></div>
      {form.balance > 0 && <p className="mt-4">Interest for late or short payment (sections 234A, 234B and 234C) isn&apos;t included in this amount.</p>}
      <label className="mt-7 flex cursor-pointer items-start gap-3"><input type="checkbox" className="mt-1 size-5 shrink-0 accent-ink" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />I have read this form, and the figures are correct and complete.</label>
      {error && <p role="alert" className="notice notice-bad mt-5">{error}</p>}
      <div className="mt-6 flex flex-wrap gap-4">
        <button className="btn" disabled={busy || !agreed} onClick={() => answer(id, "approve_form", { formHash })}>{busy ? "Submitting…" : "Approve and submit to practice portal"}</button>
        <button className="btn btn-quiet" disabled={busy} onClick={() => answer(id, "approve_form", { back: true })}>Change the regime</button>
      </div>
    </>
  );
}
