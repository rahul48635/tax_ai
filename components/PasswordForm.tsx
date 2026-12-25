"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { send } from "./send";

const SHORTEST = 10;

/** Where the emailed link leads. Its token stays in the address after the #, and is only sent with the password. */
export function PasswordForm() {
  const router = useRouter();
  const [typed, setTyped] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = new FormData(e.currentTarget).get("password");
    setBusy(true);
    setError("");
    const problem = await send("/api/password", "PUT", { token: location.hash.slice(1), password });
    if (!problem) {
      router.replace("/signin?saved=1");
      return router.refresh(); // a new password signs you out
    }
    setError(problem);
    setBusy(false);
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <h1>Choose your password</h1>
      <form onSubmit={submit} className="mt-7 space-y-5">
        <label className="block"><span className="font-medium">New password</span>
          <input className="field mt-1.5" name="password" type="password" minLength={SHORTEST} maxLength={200} autoComplete="new-password" onChange={(e) => setTyped(e.target.value.length)} required />
          <span className="mt-1.5 block text-dim">{typed === 0 ? `At least ${SHORTEST} characters` : typed < SHORTEST ? `${SHORTEST - typed} more to go` : "That's long enough"}</span>
        </label>
        {error && <p role="alert" className="notice notice-bad">{error}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Saving…" : "Save password"}</button>
      </form>
      <p className="mt-7"><Link className="link" href="/signin">Go to sign in</Link></p>
    </div>
  );
}
