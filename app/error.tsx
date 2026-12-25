"use client";
import { useEffect } from "react";
import { Logo } from "@/components/Logo";
import { report } from "@/components/report";

/** Shown when a page can't load, for example when the database can't be reached. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // An error with a digest comes from the server, which has already reported it.
    if (!(error as { digest?: string } | null)?.digest) report(error);
  }, [error]);
  return (
    <main className="mx-auto max-w-7xl px-5 py-5 sm:px-8">
      <Logo />
      <h1 className="mt-20">This page didn&apos;t load</h1>
      <p className="mt-3 max-w-[52ch] text-xl text-dim">Nothing was submitted, and your return is still saved at its last stop. Check your connection, then try again.</p>
      <p className="mt-8"><button className="btn" onClick={() => retry()}>Try again</button></p>
    </main>
  );
}
