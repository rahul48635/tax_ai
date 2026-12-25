"use client";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { send } from "@/components/send";

export function AuthForm({ google, startNew, failed }: { google: boolean; startNew: boolean; failed: boolean }) {
  const router = useRouter();
  const [isNew, setIsNew] = useState(startNew);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(failed ? "Sign-in didn't finish. Try again." : "");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError("");
    const problem = isNew ? await send("/api/register", "POST", { email, password }) : null;
    const result = problem ? null : await signIn("credentials", { email, password, redirect: false });
    // Always go to a fixed page, never to an address taken from the link.
    if (result?.ok) {
      router.push("/filing");
      return router.refresh();
    }
    setError(problem ?? "That email and password don't match. After ten tries, wait 15 minutes.");
    setBusy(false);
  }

  return (
    <>
      <h1>{isNew ? "Create your account" : "Sign in"}</h1>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <label className="block"><span className="font-medium">Email</span>
          <input className="field mt-1" name="email" type="email" autoComplete="email" required />
        </label>
        <label className="block"><span className="font-medium">Password</span>
          <input className="field mt-1" name="password" type="password" minLength={isNew ? 10 : undefined} autoComplete={isNew ? "new-password" : "current-password"} required />
          {isNew && <span className="text-soft">At least 10 characters</span>}
        </label>
        {error && <p role="alert" className="notice notice-bad">{error}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "One moment…" : isNew ? "Create account" : "Sign in"}</button>
      </form>
      {google && (
        <button className="btn btn-quiet mt-3 w-full" onClick={() => signIn("google", { callbackUrl: "/filing" })}>Continue with Google</button>
      )}
      <button className="link mt-6" onClick={() => { setIsNew(!isNew); setError(""); }}>
        {isNew ? "I already have an account" : "Create an account"}
      </button>
    </>
  );
}
