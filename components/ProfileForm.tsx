"use client";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ProfileData } from "@/lib/profile";
import { SITUATIONS } from "@/lib/tax/fields";
import { send } from "./send";
import { OneForm } from "./ui/OneForm";
import { WhereItGoes, type Detail } from "./WhereItGoes";

const last4 = (s: string) => "•".repeat(Math.max(0, s.length - 4)) + s.slice(-4);
const asTyped = (s: string) => s;
interface TextField { key: Exclude<keyof ProfileData, "situations">; label: string; print: (value: string) => string; type?: string; autoComplete?: string; hint?: string; secret?: boolean; wide?: boolean }
const TEXT: TextField[] = [
  { key: "fullName", label: "Name on your PAN card", autoComplete: "name", wide: true, print: asTyped },
  { key: "pan", label: "PAN", hint: "10 characters, like ABCPE1234F", secret: true, print: last4 },
  { key: "dob", label: "Date of birth", type: "date", autoComplete: "bday", hint: "Also opens locked PDFs from the tax portal", secret: true, print: () => "Not printed" },
  { key: "address", label: "Address with PIN code", autoComplete: "street-address", wide: true, secret: true, print: asTyped },
  { key: "bankAccount", label: "Bank account for a refund", hint: "9 to 18 digits", secret: true, print: last4 },
  { key: "ifsc", label: "IFSC", hint: "11 characters, printed on your cheque book", print: asTyped },
];

export function ProfileForm({ profile, locked, inProgress }: { profile: ProfileData | null; locked: boolean; inProgress: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [detail, setDetail] = useState<Detail | null>(null); // the field you were last in
  const [typing, setTyping] = useState(false);
  const [ticked, setTicked] = useState(profile?.situations.length ?? 0);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    const problem = await send("/api/profile", "PUT", { ...Object.fromEntries(data), situations: data.getAll("situations") });
    if (!problem) return router.push("/filing");
    setError(problem);
    setBusy(false);
  }

  return (
    <div className="mt-9 grid items-start gap-x-16 gap-y-10 lg:grid-cols-[1.5fr_1fr]">
      <form onSubmit={submit}>
        <fieldset disabled={locked}>
          <div className="grid gap-5 sm:grid-cols-2">
            {TEXT.map(({ key, label, print, type = "text", autoComplete = "off", hint, secret = false, wide }) => {
              const follow = (value: string) => setDetail({ name: label, value, secret, printed: print(value) });
              return (
                <label key={key} className={`block ${wide ? "sm:col-span-2" : ""}`}>
                  <span className="font-medium">{label}</span>
                  <input className="field mt-1.5" name={key} type={type} autoComplete={autoComplete} defaultValue={profile?.[key] ?? ""} onFocus={(e) => { setTyping(true); follow(e.target.value); }} onBlur={() => setTyping(false)} onChange={(e) => follow(e.target.value)} required />
                  {hint && <span className="mt-1.5 block text-dim">{hint}</span>}
                </label>
              );
            })}
          </div>

          <fieldset className="mt-12" onChange={(e) => setTicked(e.currentTarget.querySelectorAll(":checked").length)}>
            <legend className="text-2xl font-semibold text-balance">Did any of these apply between April 2025 and March 2026?</legend>
            <p className="mt-2 text-dim">Leave them blank if none apply.</p>
            <div className="mt-4 flex items-center gap-8">
              <div className="flex-1 divide-y divide-line border-y border-line">
                {Object.entries(SITUATIONS).map(([key, label]) => (
                  <label key={key} className="flex cursor-pointer items-start gap-3 py-3">
                    <input className="mt-0.5 size-5 shrink-0 accent-violet" type="checkbox" name="situations" value={key} defaultChecked={profile?.situations.includes(key as never)} />
                    {label}
                  </label>
                ))}
              </div>
              <div className="hidden px-3 sm:block"><OneForm fits={ticked === 0} /></div>
            </div>
            <AnimatePresence initial={false}>
              {ticked > 0 && (
                <motion.p className="overflow-hidden" role="status" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                  <span className="notice mt-4 block">TaxAI only fills in ITR-1, and what you ticked usually needs a different form. You can still save your details.</span>
                </motion.p>
              )}
            </AnimatePresence>
          </fieldset>

          <div className="mt-8 space-y-5">
            {inProgress && !locked && <p className="notice">Saving restarts your return, because its figures depend on these details. Your documents are kept.</p>}
            {error && <p role="alert" className="notice notice-bad">{error}</p>}
            {locked ? <p className="notice">Your return is submitted, so these details can&apos;t change.</p> : <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save details"}</button>}
          </div>
        </fieldset>
      </form>
      <div className="order-first lg:sticky lg:top-24 lg:order-last"><WhereItGoes detail={detail} typing={typing} /></div>
    </div>
  );
}
