"use client";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import type { Fact } from "@/lib/agent/reconcile";
import { FIELDS, FIELD_KEYS, rupees, type Field } from "@/lib/tax/fields";
import { Clipping } from "./ui/Clipping";
import { useAction } from "./useAction";

const GROUPS = [["income", "Income"], ["deduction", "Deductions"], ["paid", "Tax already paid"]] as const;

export function ReviewFigures({ id, facts }: { id: string; facts: Fact[] }) {
  const { answer, error, busy } = useAction();
  const [values, setValues] = useState(() => Object.fromEntries(facts.map((f) => [f.field, String(f.amount)])) as Record<Field, string>);
  const [checked, setChecked] = useState<Field[]>([]);
  const [showAll, setShowAll] = useState(false);
  const factOf = (k: Field) => facts.find((f) => f.field === k)!;
  const waiting = FIELD_KEYS.filter((k) => factOf(k).check && !checked.includes(k));
  const shown = (k: Field) => showAll || factOf(k).amount > 0 || factOf(k).check || Number(values[k]) > 0;
  const hidden = FIELD_KEYS.filter((k) => !shown(k)).length;

  return (
    <>
      <h1>Check the figures</h1>
      <p className="mt-3 max-w-[60ch] text-dim">Beside each amount are the words it came from. Correct anything that&apos;s wrong. The yellow ones need a closer look.</p>
      {GROUPS.map(([group, title]) => {
        const keys = FIELD_KEYS.filter((k) => FIELDS[k].group === group && shown(k));
        return keys.length > 0 && (
          <section key={group} className="mt-9">
            <h2>{title}</h2>
            <ul className="mt-3 border-t border-line">
              {keys.map((k) => <Figure key={k} field={k} fact={factOf(k)} value={values[k]} ticked={checked.includes(k)} onChange={(value) => setValues({ ...values, [k]: value })} onTick={(on) => setChecked(on ? [...checked, k] : checked.filter((x) => x !== k))} />)}
            </ul>
          </section>
        );
      })}
      {hidden > 0 && <button className="link mt-6" onClick={() => setShowAll(true)}>Add something that&apos;s missing</button>}
      {error && <p role="alert" className="notice notice-bad mt-6">{error}</p>}
      <div className="sticky bottom-0 z-10 mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line bg-black py-4">
        <button className="btn" disabled={busy || waiting.length > 0} onClick={() => answer(id, "review_figures", { amounts: Object.fromEntries(FIELD_KEYS.map((k) => [k, Number(values[k])])) })}>
          {busy ? "Comparing regimes…" : "Approve figures"}
        </button>
        {waiting.length > 0 && <a className="link text-marker" href={`#${waiting[0]}`}>{waiting.length} left to check</a>}
      </div>
    </>
  );
}

/** One figure and the clippings it came from. Yellow drains out of it, and violet comes in, once you've checked it. */
function Figure({ field, fact, value, ticked, onChange, onTick }: { field: Field; fact: Fact; value: string; ticked: boolean; onChange: (value: string) => void; onTick: (on: boolean) => void }) {
  const open = Boolean(fact.check) && !ticked;
  const changed = Number(value) !== fact.amount;
  const [typing, setTyping] = useState(false); // commas only while you're not typing, so the cursor stays put
  return (
    <li className="relative border-b border-line py-5 pl-5">
      {fact.check && <motion.span className="absolute inset-y-4 left-0 w-1 rounded-full" initial={false} animate={{ backgroundColor: ticked ? "#bb98f8" : "#ffe45c" }} aria-hidden />}
      <div className="grid gap-x-8 gap-y-3 sm:grid-cols-[1fr_auto]">
        <div className="min-w-0">
          <label htmlFor={field} className="text-lg font-semibold">{FIELDS[field].label}</label>
          {fact.sources.length
            ? <div className="mt-2 space-y-2">{fact.sources.map((s, i) => <Clipping key={i} doc={s.docName} quote={s.quote} />)}</div>
            : <p className="mt-0.5 text-dim">{FIELDS[field].hint}. Not found in your documents.</p>}
        </div>
        <div>
          <span className="flex items-center gap-2 text-lg"><span aria-hidden>₹</span>
            <input id={field} className={`field w-40! scroll-mt-40 text-right font-semibold tabular-nums ${open ? "border-marker!" : ""}`} inputMode="numeric" value={typing || !value ? value : Number(value).toLocaleString("en-IN")} onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 9))} />
          </span>
          <AnimatePresence initial={false}>
            {changed && (
              <motion.p className="overflow-hidden text-[.95rem] text-dim sm:text-right" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                It said {rupees(fact.amount)}. <button className="link my-1 text-white" onClick={() => onChange(String(fact.amount))}>Put it back</button>
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
      {fact.check && (
        <label className="mt-3 flex cursor-pointer items-start gap-3">
          <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-violet" checked={ticked} onChange={(e) => onTick(e.target.checked)} />
          <span><span className={`transition-colors duration-300 ${open ? "text-marker" : "text-dim"}`}>{fact.check}</span> <strong className="font-semibold">I&apos;ve checked that {rupees(Number(value))} is right.</strong></span>
        </label>
      )}
    </li>
  );
}
