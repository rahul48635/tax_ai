"use client";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LockedReturn } from "./LockedReturn";
import { send } from "./send";

const SHORTEST = 10;

export function AuthForm({ google, startNew, failed }: { google: boolean; startNew: boolean; failed: boolean }) {
  const router = useRouter();
  const [isNew, setIsNew] = useState(startNew);
  const [email, setEmail] = useState("");
  const [typed, setTyped] = useState(0);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [refused, setRefused] = useState(0);
  const [leaving, setLeaving] = useState(false); // on the way to Google
  const [error, setError] = useState(failed ? "Sign-in didn't finish. Try again." : "");

  // Coming back from Google with the browser's Back button shows this page as it was left.
  useEffect(() => {
    const back = () => setLeaving(false);
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError("");
    const problem = isNew ? await send("/api/register", "POST", { email, password }) : null;
    const result = problem ? null : await signIn("credentials", { email, password, redirect: false });
    // Always go to a fixed page, never to an address taken from the link.
    if (result?.ok) {
      setOpen(true);
      router.push("/filing");
      return router.refresh();
    }
    setError(problem ?? "That email and password don't match. After ten tries, wait 15 minutes.");
    setRefused(refused + 1);
    setBusy(false);
  }

  return (
    <div className="grid items-center gap-x-20 gap-y-6 lg:grid-cols-[1fr_1.15fr]">
      <div className="mx-auto w-full max-w-md">
        <h1>{isNew ? "Create your account" : "Sign in"}</h1>
        <form onSubmit={submit} className="mt-7 space-y-5">
          <label className="block"><span className="font-medium">Email</span>
            <input className="field mt-1.5" name="email" type="email" autoComplete="email" onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label className="block"><span className="font-medium">Password</span>
            <input className="field mt-1.5" name="password" type="password" minLength={isNew ? SHORTEST : undefined} autoComplete={isNew ? "new-password" : "current-password"} onChange={(e) => setTyped(e.target.value.length)} required />
            {isNew && <span className="mt-1.5 block text-dim">{typed === 0 ? `At least ${SHORTEST} characters` : typed < SHORTEST ? `${SHORTEST - typed} more to go` : "That's long enough"}</span>}
          </label>
          {error && <p role="alert" className="notice notice-bad">{error}</p>}
          <button className="btn w-full" disabled={busy}>{busy ? "One moment…" : isNew ? "Create account" : "Sign in"}</button>
        </form>
        {google && (
          <>
            <p className="my-5 flex items-center gap-4 text-dim before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or</p>
            <button className="btn btn-quiet w-full" disabled={leaving} onClick={() => { setLeaving(true); signIn("google", { callbackUrl: "/filing" }); }}>{leaving ? "Opening Google…" : "Continue with Google"}</button>
            <p className="mt-2 text-center text-dim">Google will ask which account to use.</p>
          </>
        )}
        <button className="link mt-7" onClick={() => { setIsNew(!isNew); setError(""); }}>
          {isNew ? "I already have an account" : "Create an account"}
        </button>
      </div>
      <div className="order-first lg:order-last"><LockedReturn email={email} typed={typed} open={open} refused={refused} /></div>
    </div>
  );
}
