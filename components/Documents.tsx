"use client";
import { useRef, useState } from "react";
import { DOCUMENT_KINDS, type DocumentKind } from "@/lib/tax/fields";
import { useAction } from "./useAction";

export function Documents({ documents, failed }: { documents: { id: string; kind: string; fileName: string }[]; failed: boolean }) {
  const { run, error, busy } = useAction();
  const [reading, setReading] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const has = (k: string) => documents.some((d) => d.kind === k);

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (await run("/api/documents", "POST", new FormData(e.currentTarget))) form.current?.reset();
  }
  async function read() {
    setReading(true);
    await run("/api/filing", "POST");
    setReading(false);
  }

  return (
    <>
      <h1>Add your documents</h1>
      <p className="mt-3 max-w-[62ch]">
        Form 16 comes from your employer. Download your AIS and Form 26AS as PDFs from the income tax portal.
        Portal passwords are worked out from your PAN and date of birth, so locked files open by themselves.
      </p>
      {failed && <p className="notice notice-bad mt-5">The last attempt stopped before it finished. Nothing was submitted. Read your documents again.</p>}

      {documents.length > 0 && (
        <ul className="mt-6 border-t border-ink">
          {documents.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-4 border-b border-rule py-2.5">
              <span className="min-w-0"><strong className="block font-semibold">{DOCUMENT_KINDS[d.kind as DocumentKind]}</strong><span className="block truncate text-soft">{d.fileName}</span></span>
              <button className="link" disabled={busy} onClick={() => run(`/api/documents?id=${d.id}`, "DELETE")} aria-label={`Remove ${d.fileName}`}>Remove</button>
            </li>
          ))}
        </ul>
      )}

      <form ref={form} onSubmit={add} className="sheet mt-6 grid gap-4 p-5 sm:grid-cols-2">
        <label><span className="font-medium">Document</span>
          <select name="kind" className="field mt-1">{Object.entries(DOCUMENT_KINDS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}</select>
        </label>
        <label><span className="font-medium">File</span>
          <input name="file" type="file" accept=".pdf,.txt" required className="field mt-1 file:mr-3 file:font-semibold" />
        </label>
        <details className="sm:col-span-2"><summary className="cursor-pointer font-medium">The file has a different password</summary>
          <input name="password" type="password" autoComplete="off" aria-label="File password" className="field mt-2 max-w-xs" />
        </details>
        <div className="sm:col-span-2"><button className="btn btn-quiet" disabled={busy}>{busy && !reading ? "Adding…" : "Add document"}</button></div>
      </form>

      {error && <p role="alert" className="notice notice-bad mt-5">{error}</p>}
      {documents.length > 0 && (
        <div className="mt-8">
          {!(has("ais") || has("form26as")) && <p className="mb-3 max-w-[62ch]">You haven&apos;t added an AIS or Form 26AS. You can go on, but TDS and interest can&apos;t be cross-checked.</p>}
          <button className="btn" onClick={read} disabled={busy}>{reading ? "Reading your documents…" : "Read my documents"}</button>
          {reading && <p role="status" className="mt-3">Long documents can take a few minutes. Keep this page open.</p>}
        </div>
      )}
    </>
  );
}
