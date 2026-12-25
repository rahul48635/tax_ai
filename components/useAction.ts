"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { send } from "./send";

/** One request at a time, then reload the page's data. */
export function useAction() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [refreshing, startTransition] = useTransition();
  async function run(url: string, method: string, body?: unknown) {
    setSending(true);
    setError("");
    const problem = await send(url, method, body);
    setSending(false);
    if (problem) setError(problem);
    else startTransition(() => router.refresh());
    return !problem;
  }
  const answer = (id: string, stop: string, value: unknown) => run("/api/filing/answer", "POST", { id, stop, answer: value });
  return { run, answer, error, busy: sending || refreshing };
}
