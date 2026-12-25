"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SITUATIONS } from "@/lib/tax/fields";
import type { ProfileData } from "@/lib/profile";
import { send } from "./send";

const TEXT = [
  ["fullName", "Name on your PAN card", "text", "name", ""],
  ["pan", "PAN", "text", "off", "10 characters, like ABCPE1234F"],
  ["dob", "Date of birth", "date", "bday", "Also used to open locked PDFs from the tax portal"],
  ["address", "Address with PIN code", "text", "street-address", ""],
  ["bankAccount", "Bank account for a refund", "text", "off", "9 to 18 digits"],
  ["ifsc", "IFSC", "text", "off", "11 characters, printed on your cheque book"],
] as const;

export function ProfileForm({ profile, locked, inProgress }: { profile: ProfileData | null; locked: boolean; inProgress: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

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
    <form onSubmit={submit} className="mt-8">
      <fieldset disabled={locked} className="space-y-5">
        {TEXT.map(([name, label, type, autoComplete, hint]) => (
          <label key={name} className="block">
            <span className="font-medium">{label}</span>
            {hint && <span className="block text-soft">{hint}</span>}
            <input className="field mt-1" {...{ name, type, autoComplete }} defaultValue={profile?.[name] ?? ""} required />
          </label>
        ))}
        <fieldset className="pt-3">
          <legend className="text-xl font-semibold">Did any of these apply between April 2025 and March 2026?</legend>
          <p className="text-soft">These usually need a different form. Leave them blank if none apply.</p>
          <div className="mt-3 space-y-1">
            {Object.entries(SITUATIONS).map(([key, label]) => (
              <label key={key} className="flex cursor-pointer items-start gap-3 py-1.5">
                <input className="mt-1 size-5 shrink-0 accent-ink" type="checkbox" name="situations" value={key} defaultChecked={profile?.situations.includes(key as never)} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        {inProgress && !locked && <p className="notice">Saving restarts your return, because its figures depend on these details. Your documents are kept.</p>}
        {error && <p role="alert" className="notice notice-bad">{error}</p>}
        {locked ? <p className="notice">Your return is submitted, so these details can&apos;t change.</p> : <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save details"}</button>}
      </fieldset>
    </form>
  );
}
