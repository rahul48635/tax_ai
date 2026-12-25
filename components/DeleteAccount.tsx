"use client";
import { signOut } from "next-auth/react";
import { useState } from "react";
import { send } from "./send";

export function DeleteAccount({ email, hasPassword }: { email: string; hasPassword: boolean }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const confirm = new FormData(e.currentTarget).get("confirm");
    setBusy(true);
    setError("");
    const problem = await send("/api/account", "DELETE", { confirm });
    if (!problem) return signOut({ callbackUrl: "/" });
    setError(problem);
    setBusy(false);
  }

  return (
    <section className="mt-20 max-w-2xl border-t border-line pt-10">
      <h2>Delete your account</h2>
      <p className="mt-3 text-dim">This deletes your details, your documents, and every return with its receipt. It can&apos;t be undone.</p>
      {asking ? (
        <form onSubmit={submit} className="mt-6 max-w-md space-y-5">
          <label className="block"><span className="font-medium">{hasPassword ? "Type your password to confirm" : `Type ${email} to confirm`}</span>
            <input className="field mt-1.5" name="confirm" type={hasPassword ? "password" : "email"} autoComplete={hasPassword ? "current-password" : "off"} autoFocus required />
          </label>
          {error && <p role="alert" className="notice notice-bad">{error}</p>}
          <div className="flex flex-wrap gap-4">
            <button className="btn" disabled={busy}>{busy ? "Deleting…" : "Delete everything"}</button>
            <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => { setAsking(false); setError(""); }}>Keep my account</button>
          </div>
        </form>
      ) : (
        <button className="btn btn-quiet mt-6" onClick={() => setAsking(true)}>Delete my account</button>
      )}
    </section>
  );
}
