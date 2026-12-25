"use client";
import { useState } from "react";
import type { Explanation } from "@/lib/agent/explain";
import { Sources } from "./Sources";
import { CardDrawer } from "./ui/CardDrawer";

/** Ask a question, and watch the drawer of rule notes: the cards that stand up are the ones it answered from. */
export function AskBox({ rules }: { rules: string[] }) {
  const [reply, setReply] = useState<Explanation | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function ask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const question = new FormData(e.currentTarget).get("question");
    setBusy(true);
    setError("");
    setReply(null);
    try {
      const res = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question }) });
      const body = await res.json();
      if (res.ok) setReply(body);
      else setError(body.error);
    } catch {
      setError("You seem to be offline. Check your connection and try again.");
    }
    setBusy(false);
  }
  return (
    <section className="panel p-5">
      <h2 className="text-xl!">Ask about a tax rule</h2>
      <div className="mt-4"><CardDrawer titles={rules} used={reply?.sources.map((s) => s.title) ?? []} busy={busy} /></div>
      <form onSubmit={ask} className="mt-4 flex gap-2">
        <input name="question" className="field min-w-0" required minLength={3} maxLength={400} aria-label="Your question" placeholder="Does 80C count in the new regime?" />
        <button className="btn btn-quiet" disabled={busy}>Ask</button>
      </form>
      <div aria-live="polite">
        {busy && <p className="mt-3 text-dim">Looking through {rules.length} rule notes…</p>}
        {error && <p className="mt-3 text-bad">{error}</p>}
        {reply && <><p className="mt-4">{reply.text}</p><Sources sources={reply.sources} /></>}
      </div>
    </section>
  );
}
