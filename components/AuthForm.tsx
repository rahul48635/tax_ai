"use client";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LockedReturn } from "./LockedReturn";
import { send } from "./send";

type Mode = "signin" | "new" | "forgot";
const WORDS: Record<Mode, { title: string; button: string; intro?: string }> = {
  signin: { title: "Sign in", button: "Sign in" },
  new: { title: "Create your account", button: "Email me a link", intro: "We'll email you a link to choose your password. That way, nobody can open an account with your address." },
  forgot: { title: "Forgot your password?", button: "Email me a link", intro: "We'll email you a link to choose a new one." },
};

interface Props { google: boolean; startNew: boolean; failed: boolean; passwordSaved: boolean; mailEnabled: boolean }
export function AuthForm({ google, startNew, failed, passwordSaved, mailEnabled }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(startNew ? "new" : "signin");
  const [sentTo, setSentTo] = useState("");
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
    if (mode !== "signin") {
      const problem = await send("/api/password", "POST", { email });
      if (problem) setError(problem);
      else setSentTo(email);
      return setBusy(false);
    }
    const result = await signIn("credentials", { email, password, redirect: false });
    // Always go to a fixed page, never to an address taken from the link.
    if (result?.ok) {
      setOpen(true);
      router.push("/filing");
      return router.refresh();
    }
    setError("That email and password don't match. After ten tries, wait 15 minutes.");
    setRefused(refused + 1);
    setBusy(false);
  }

  function show(next: Mode) {
    setMode(next);
    setError("");
    setTyped(0);
  }

  if (sentTo)
    return (
      <div className="mx-auto max-w-md" role="status">
        <h1>Check your email</h1>
        <p className="mt-4">We sent a link to <strong className="font-semibold wrap-anywhere">{sentTo}</strong>. Open it within an hour to choose your password.</p>
        <p className="mt-3 text-dim">{mailEnabled ? "It can take a minute. If it isn't there, look in your spam folder." : "Email isn't set up on this computer, so the link is in the terminal that runs TaxAI."}</p>
        <button className="link mt-7" onClick={() => setSentTo("")}>Use another address, or send it again</button>
      </div>
    );

  const words = WORDS[mode];
  return (
    <div className="grid items-center gap-x-20 gap-y-6 lg:grid-cols-[1fr_1.15fr]">
      <div className="mx-auto w-full max-w-md">
        <h1>{words.title}</h1>
        {words.intro && <p className="mt-3 text-dim">{words.intro}</p>}
        {passwordSaved && mode === "signin" && <p role="status" className="notice mt-6">Your password is saved. Sign in with it.</p>}
        <form onSubmit={submit} className="mt-7 space-y-5">
          <label className="block"><span className="font-medium">Email</span>
            <input className="field mt-1.5" name="email" type="email" autoComplete="email" onChange={(e) => setEmail(e.target.value)} required />
          </label>
          {mode === "signin" && (
            <div>
              <label className="block"><span className="font-medium">Password</span>
                <input className="field mt-1.5" name="password" type="password" autoComplete="current-password" onChange={(e) => setTyped(e.target.value.length)} required />
              </label>
              <button type="button" className="link mt-2" onClick={() => show("forgot")}>Forgot your password?</button>
            </div>
          )}
          {error && <p role="alert" className="notice notice-bad">{error}</p>}
          <button className="btn w-full" disabled={busy}>{busy ? "One moment…" : words.button}</button>
        </form>
        {google && (
          <>
            <p className="my-5 flex items-center gap-4 text-dim before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or</p>
            <button className="btn btn-quiet w-full" disabled={leaving} onClick={() => { setLeaving(true); signIn("google", { callbackUrl: "/filing" }); }}>{leaving ? "Opening Google…" : "Continue with Google"}</button>
            <p className="mt-2 text-center text-dim">Google will ask which account to use.</p>
          </>
        )}
        <button className="link mt-7" onClick={() => show(mode === "signin" ? "new" : "signin")}>
          {mode === "signin" ? "Create an account" : mode === "new" ? "I already have an account" : "Back to sign in"}
        </button>
      </div>
      <div className="order-first lg:order-last"><LockedReturn email={email} typed={typed} open={open} refused={refused} /></div>
    </div>
  );
}
