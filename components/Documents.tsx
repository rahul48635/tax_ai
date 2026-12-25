"use client";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { DOCUMENT_KINDS, type DocumentKind } from "@/lib/tax/fields";
import { useAction } from "./useAction";
import { Working } from "./Working";

const FROM: Record<DocumentKind, string> = {
  form16: "From your employer",
  ais: "A PDF from the tax portal",
  form26as: "A PDF from the tax portal",
  bank: "From your bank, if you have it",
  proof: "Only if it isn't in your Form 16",
};
const KINDS = Object.entries(DOCUMENT_KINDS) as [DocumentKind, string][];
interface Upload { kind: DocumentKind; file: File }

export function Documents({ documents, failed }: { documents: { id: string; kind: string; fileName: string }[]; failed: boolean }) {
  const { run, error, busy } = useAction();
  const [reading, setReading] = useState(false);
  const [adding, setAdding] = useState<Upload | null>(null);
  const [refused, setRefused] = useState<Upload | null>(null);
  const has = (k: string) => documents.some((d) => d.kind === k);

  async function add(upload: Upload, password = "") {
    const data = new FormData();
    data.set("kind", upload.kind);
    data.set("file", upload.file);
    data.set("password", password);
    setAdding(upload);
    setRefused(null);
    if (!(await run("/api/documents", "POST", data))) {
      setAdding(null);
      setRefused(upload);
    }
  }
  function read() {
    setReading(true);
    setRefused(null);
    run("/api/filing", "POST").then((worked) => setReading(worked));
  }

  if (reading && busy)
    return <Working title="Reading your documents…" text="Long documents can take a few minutes. Keep this page open." kinds={documents.map((d) => d.kind)} />;
  return (
    <>
      <h1>Add your documents</h1>
      <p className="mt-3 max-w-[60ch] text-dim">
        Choose a file for each one, or drop it in place. PDFs from the tax portal are locked with your PAN and date of
        birth, so they open by themselves.
      </p>
      {failed && <p className="notice notice-bad mt-5">The last attempt stopped before it finished. Nothing was submitted. Read your documents again.</p>}

      <ul className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {KINDS.map(([kind, label]) => (
          <Slot key={kind} label={label} from={FROM[kind]} busy={busy} first={kind === "form16"} onFile={(file) => add({ kind, file })} onRemove={(id) => run(`/api/documents?id=${id}`, "DELETE")}
            papers={[...documents.filter((d) => d.kind === kind), ...(adding?.kind === kind && busy ? [{ id: "", fileName: adding.file.name }] : [])]} />
        ))}
      </ul>

      {error && (
        <div role="alert" className="notice notice-bad mt-6">
          <p>{refused && <strong className="block wrap-anywhere">{refused.file.name}</strong>}{error}</p>
          {refused && /password/.test(error) && (
            <form className="mt-3 flex max-w-md flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); add(refused, String(new FormData(e.currentTarget).get("password"))); }}>
              <input name="password" type="password" autoComplete="off" aria-label="Password for this file" placeholder="Password for this file" className="field flex-1" required autoFocus />
              <button className="btn">Open it</button>
            </form>
          )}
        </div>
      )}
      {documents.length > 0 && (
        <div className="mt-9">
          {!(has("ais") || has("form26as")) && <p className="mb-5 max-w-[60ch]">You haven&apos;t added an AIS or Form 26AS. You can go on, but TDS and interest can&apos;t be cross-checked.</p>}
          <button className="btn text-lg" onClick={read} disabled={busy}>Read my documents</button>
        </div>
      )}
    </>
  );
}

/** A place for one kind of document. It's an outline in the dark until its paper is there. */
function Slot({ label, from, papers, first, busy, onFile, onRemove }: { label: string; from: string; papers: { id: string; fileName: string }[]; first: boolean; busy: boolean; onFile: (file: File) => void; onRemove: (id: string) => void }) {
  const [over, setOver] = useState(false);
  const empty = papers.length === 0;
  const take = (files: FileList | null) => {
    if (files?.[0] && !busy) onFile(files[0]);
  };
  return (
    <li className={`relative flex min-h-52 flex-col transition-transform ${over ? "scale-[1.03]" : ""}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}>
      <AnimatePresence initial={false} mode="popLayout">
        {papers.map(({ id, fileName }) => (
          <motion.div key={fileName} className="paper relative mb-2 flex grow flex-col overflow-hidden px-4 py-3" initial={{ y: -46, rotate: -5, opacity: 0 }} animate={{ y: 0, rotate: 0, opacity: 1 }} exit={{ y: 40, rotate: 6, opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 22 }}>
            <p className="leading-snug font-bold">{label}</p>
            {papers.length === 1 && <span className="my-3 block space-y-2" aria-hidden>{[88, 64, 78].map((w) => <span key={w} className="block h-1.5 bg-rule" style={{ width: `${w}%` }} />)}</span>}
            <p className="mt-auto truncate text-[.95rem] text-soft" title={fileName}>{fileName}</p>
            {id
              ? <button className="w-fit cursor-pointer text-[.95rem] font-semibold underline underline-offset-4 disabled:opacity-50" disabled={busy} onClick={() => onRemove(id)} aria-label={`Remove ${fileName}`}>Remove</button>
              : <><p role="status" className="text-[.95rem] font-semibold">Opening…</p><span className="beam absolute inset-x-0 h-8 bg-marker/70 mix-blend-multiply" aria-hidden /></>}
          </motion.div>
        ))}
      </AnimatePresence>
      <label className={`flex flex-col has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-marker ${busy ? "cursor-default" : "cursor-pointer"} ${empty ? `grow rounded-[2px] border-[1.5px] border-dashed px-4 py-3 transition-colors ${over ? "border-white bg-white/15" : first ? "border-marker" : "border-white/40"} ${busy ? "" : "hover:border-white hover:bg-white/8"}` : "w-fit rounded"}`}>
        <input type="file" accept=".pdf,.txt" className="sr-only" disabled={busy} aria-label={empty ? `Choose a file: ${label}` : `Add another: ${label}`} onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
        {empty ? (
          <>
            <span className="leading-snug font-semibold">{label}</span>
            <span className="mt-1 text-[.95rem] leading-snug text-dim">{from}</span>
            <span className={`mt-auto pt-3 font-semibold ${first ? "text-marker" : ""}`}>Choose a file</span>
          </>
        ) : <span className="link text-[.95rem] text-dim">Add another</span>}
      </label>
    </li>
  );
}
