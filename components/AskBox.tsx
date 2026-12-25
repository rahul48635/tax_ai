"use client";
import { useState } from "react";
import type { Explanation } from "@/lib/agent/explain";
import { Sources } from "./Sources";

export function AskBox() {
  const [reply, setReply] = useState<Explanation | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function ask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const question = new FormData(e.currentTarget).get("question");
    setBusy(true);
    setError("");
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
    <section>
      <h2>Ask about a tax rule</h2>
      <form onSubmit={ask} className="mt-3 flex gap-2">
        <input name="question" className="field" required minLength={3} maxLength={400} aria-label="Your question" placeholder="Does 80C count in the new regime?" />
        <button className="btn btn-quiet" disabled={busy}>{busy ? "…" : "Ask"}</button>
      </form>
      <div aria-live="polite">
        {error && <p className="mt-3 text-bad">{error}</p>}
        {reply && <><p className="mt-4">{reply.text}</p><Sources sources={reply.sources} /></>}
      </div>
    </section>
  );
}
