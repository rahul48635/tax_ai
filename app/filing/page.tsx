import Link from "next/link";
import { redirect } from "next/navigation";
import { AskBox } from "@/components/AskBox";
import { ChooseRegime } from "@/components/ChooseRegime";
import { Documents } from "@/components/Documents";
import { FormSheet, type SheetSection } from "@/components/FormSheet";
import { ApproveForm } from "@/components/ApproveForm";
import { Header } from "@/components/Header";
import { ReviewFigures } from "@/components/ReviewFigures";
import { Waiting } from "@/components/Waiting";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isDemoDate, filingDate } from "@/lib/env";
import { loadFiling } from "@/lib/filings";
import { getProfile } from "@/lib/profile";
import { FIELDS, FIELD_KEYS, rupees } from "@/lib/tax/fields";
import { timing } from "@/lib/tax/rules";

const day = (d: Date, time = false) =>
  d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", ...(time ? { hour: "numeric", minute: "2-digit" } : { year: "numeric" }) });

const STEPS = ["Documents", "Figures", "Regime", "Final form"];
const STEP_OF: Record<string, number> = { review_figures: 1, blocked: 1, choose_regime: 2, approve_form: 3, submitted: 4 };

export default async function FilingPage() {
  const userId = await requireUser();
  if (!(await getProfile(userId))) redirect("/profile");
  const [{ filing, state, formHash, events }, documents] = await Promise.all([
    loadFiling(userId),
    db().orm.public.Document.where({ userId }).orderBy((d) => d.createdAt.asc()).select("id", "kind", "fileName").all(),
  ]);
  const status = filing?.status ?? "documents";
  const step = STEP_OF[status] ?? 0;
  const approvedAt = (action: string) => {
    const event = events.filter((e) => e.action === action && !e.detail.startsWith("Went back")).at(-1);
    return event ? day(event.createdAt) : "";
  };

  const facts = state?.facts ?? [];
  const chosen = state?.regime ? state.comparison?.[state.regime] : null;
  const lines = (group: string) => {
    const filled = FIELD_KEYS.filter((k) => FIELDS[k].group === group && facts.find((f) => f.field === k)?.amount);
    return filled.map((k) => ({ label: FIELDS[k].label, amount: step > 1 ? facts.find((f) => f.field === k)!.amount : null }));
  };
  const sections: SheetSection[] = [
    {
      title: "Income and tax paid",
      lines: [...lines("income"), ...lines("paid")].length ? [...lines("income"), ...lines("paid")] : [{ label: "Income", amount: null }],
      stamp: step > 1 ? { text: "Figures approved", when: approvedAt("review_figures") } : undefined,
    },
    {
      title: "Regime",
      lines: chosen && step > 2
        ? [{ label: "Taxable income", amount: chosen.taxableIncome }, { label: "Total tax", amount: chosen.tax }]
        : [{ label: "Total tax", amount: null }],
      stamp: chosen && step > 2 ? { text: chosen.regime === "new" ? "New regime" : "Old regime", when: approvedAt("choose_regime") } : undefined,
    },
    {
      title: "Result",
      lines: [{
        label: chosen && step > 2 ? (chosen.balance > 0 ? "Tax to pay" : "Refund due") : "Refund or tax to pay",
        amount: chosen && step > 2 ? Math.abs(chosen.balance) : null,
      }],
      stamp: status === "submitted" ? { text: "Form approved", when: approvedAt("approve_form") } : undefined,
    },
  ];

  const when = timing(filingDate());
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-5 pb-20">
        <ol className="flex flex-wrap gap-x-7 gap-y-1 border-y-[1.5px] border-ink py-2.5">
          {STEPS.map((name, i) => (
            <li key={name} aria-current={i === step ? "step" : undefined} className={i === step ? "font-bold" : "text-soft"}>
              {i + 1}. {name}{i < step && <span className="sr-only"> (done)</span>}{i < step && <span aria-hidden> ✓</span>}
            </li>
          ))}
        </ol>
        {isDemoDate() && <p className="mt-4 text-soft">Demo date in use: rules apply as if today were {day(filingDate())}.</p>}
        {!isDemoDate() && when === "belated" && <p className="notice mt-4">The due date was 31 July 2026. You can file late until 31 December 2026, under the new regime only and with a late fee.</p>}

        <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1.55fr_1fr]">
          <div className="min-w-0">
            {(status === "reading" || status === "working") && <Waiting />}
            {(status === "documents" || status === "failed") && <Documents documents={documents} failed={status === "failed"} />}
            {status === "review_figures" && <ReviewFigures key={filing!.updatedAt.toISOString()} id={filing!.id} facts={facts} />}
            {status === "blocked" && (
              <>
                <h1>This return can&apos;t be prepared here</h1>
                <ul className="mt-5 list-disc space-y-2 pl-5">{state!.blockers.map((b) => <li key={b}>{b}</li>)}</ul>
                <p className="mt-5">Nothing was submitted. If this looks wrong, correct <Link className="link" href="/profile">your details</Link> or your documents below.</p>
                <div className="mt-10"><Documents documents={documents} failed={false} /></div>
              </>
            )}
            {status === "choose_regime" && <ChooseRegime id={filing!.id} comparison={state!.comparison!} explanation={state!.explanation!} />}
            {status === "approve_form" && <ApproveForm id={filing!.id} form={state!.form!} formHash={formHash!} />}
            {status === "submitted" && (
              <>
                <h1>Practice return submitted</h1>
                <p className="mt-4">Reference <strong>{filing!.ackNumber}</strong>, {day(filing!.submittedAt!, true)}.</p>
                <p className="notice mt-5">This was a practice run. No return was sent to the Income Tax Department, so you still need to file on incometax.gov.in.</p>
                <p className="mt-6"><a className="btn" href="/api/filing/summary">Download summary (PDF)</a></p>
                <h2 className="mt-12">What was approved</h2>
                <ol className="mt-3">
                  {events.map((e) => (
                    <li key={e.id} className="flex flex-wrap justify-between gap-x-6 border-b border-rule py-2"><span>{e.detail}</span><span className="text-soft">{day(e.createdAt, true)}</span></li>
                  ))}
                </ol>
              </>
            )}
          </div>
          <div className="space-y-8">
            <FormSheet heading="Your ITR-1, 2026-27" sections={sections} />
            <AskBox />
            {when !== "onTime" && chosen && chosen.balance > 0 && <p>Interest on {rupees(chosen.balance)} of unpaid tax isn&apos;t included.</p>}
          </div>
        </div>
      </main>
    </>
  );
}
