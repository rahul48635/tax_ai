"use client";
import { motion } from "motion/react";
import { Cipher } from "./ui/Cipher";
import { Lock } from "./ui/Lock";
import { useStory } from "./ui/story";

export interface Detail {
  name: string;
  value: string;
  /** Encrypted in the database */
  secret: boolean;
  /** How the finished form shows it */
  printed: string;
}
const EXAMPLE: Detail = { name: "PAN", value: "ABCPE1234F", secret: true, printed: "••••••234F" };
const SECONDS = [2.4, 3.2] as const;

/** One detail, in the three places it could go. It follows what you type, and locks when you leave the field. */
export function WhereItGoes({ detail, typing }: { detail: Detail | null; typing: boolean }) {
  const { ref, step } = useStory(SECONDS);
  const { name, value, secret, printed } = detail ?? EXAMPLE;
  const locked = secret && value !== "" && (detail ? !typing : step === 1);
  const waiting = <span className="opacity-50">…</span>;
  return (
    <section ref={ref} aria-label="Where your details go">
      <h2>Where your details go</h2>
      <p className="mt-1.5 text-dim">{detail ? name : "An example PAN"}</p>
      <dl className="mt-5 space-y-3">
        <div className="paper px-5 py-4">
          <dt className="text-soft">On your return</dt>
          <dd className="mt-0.5 min-h-8 truncate text-xl font-semibold">{value ? printed : waiting}</dd>
        </div>
        <div className="panel rounded-lg! px-5 py-4">
          <dt className="text-dim">In our database</dt>
          <dd className="mt-0.5 flex min-h-8 items-center justify-between gap-4 text-xl font-semibold">
            <span className="truncate">{value ? <Cipher text={value} locked={locked} /> : waiting}</span>
            {secret && <Lock open={!locked} className={`size-7 shrink-0 transition-colors duration-300 ${locked ? "" : "text-dim"}`} />}
          </dd>
        </div>
        <div className="rounded-lg border border-dashed border-white/35 px-5 py-4 text-dim">
          <dt>To the language model</dt>
          <dd className="mt-0.5 flex min-h-8 items-center justify-between gap-4 text-xl font-semibold">
            <span className="relative truncate" aria-hidden>{value || "…"}{value && <motion.span key={name} className="absolute inset-x-0 top-[46%] h-0.5 origin-left bg-white" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.4, delay: 0.3 }} />}</span>
            <span className="shrink-0 text-base">Never sent</span>
          </dd>
        </div>
      </dl>
    </section>
  );
}
