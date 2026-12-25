import Link from "next/link";
import type { FilingState } from "@/lib/agent/graph";
import { PASSAGES } from "@/lib/rag/knowledge";
import type { Computation } from "@/lib/tax/calculate";
import { FIELDS, FIELD_KEYS, rupees } from "@/lib/tax/fields";
import { timing, type AgeBand } from "@/lib/tax/rules";
import { ApproveForm } from "./ApproveForm";
import { AskBox } from "./AskBox";
import { ChooseRegime } from "./ChooseRegime";
import { Deadline } from "./Deadline";
import { Documents } from "./Documents";
import { FormSheet, type SheetSection } from "./FormSheet";
import { Receipt } from "./Receipt";
import { ReviewFigures } from "./ReviewFigures";
import { Track } from "./Track";
import { OneForm } from "./ui/OneForm";
import { Waiting } from "./Waiting";

const STEP_OF: Record<string, number> = { review_figures: 1, blocked: 1, choose_regime: 2, approve_form: 3, submitted: 4 };
const RULE_TITLES = PASSAGES.map((p) => p.title);

const day = (d: Date, time = false) =>
  d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", ...(time ? { hour: "numeric", minute: "2-digit" } : { year: "numeric" }) });

interface Props {
  filing: { id: string; status: string; updatedAt: Date; ackNumber: string | null; submittedAt: Date | null } | null;
  state: Pick<FilingState, "facts" | "blockers" | "comparison" | "explanation" | "regime" | "form"> | null;
  formHash: string | null;
  events: { id: string; action: string; detail: string; createdAt: Date }[];
  documents: { id: string; kind: string; fileName: string }[];
  band: AgeBand;
  today: Date;
  isDemo: boolean;
}

/** One stop at a time on the left. On the right, the return itself, filling in as you approve each part. */
export function FilingView({ filing, state, formHash, events, documents, band, today, isDemo }: Props) {
  const status = filing?.status ?? "documents";
  const step = STEP_OF[status] ?? 0;
  const chosen = state?.regime && step > 2 ? state.comparison?.[state.regime] : null;
  return (
    <main className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
      <Track step={step} />
      <div className="border-t border-line pt-8">
        {isDemo && <p className="mb-7 text-dim">Demo date in use: rules apply as if today were {day(today)}.</p>}
        {!isDemo && step < 4 && timing(today) === "belated" && <Deadline today={today} />}
        <div className="grid items-start gap-x-14 gap-y-12 lg:grid-cols-[1.65fr_1fr]">
          <div key={status} className="arrive min-w-0">
            {(status === "reading" || status === "working") && <Waiting kinds={status === "reading" ? documents.map((d) => d.kind) : []} />}
            {(status === "documents" || status === "failed") && <Documents documents={documents} failed={status === "failed"} />}
            {status === "review_figures" && <ReviewFigures key={filing!.updatedAt.toISOString()} id={filing!.id} facts={state!.facts} />}
            {status === "blocked" && (
              <>
                <h1>This return can&apos;t be prepared here</h1>
                <div className="mt-7 flex items-center gap-10">
                  <ul className="flex-1 divide-y divide-line border-y border-line">{state!.blockers.map((b) => <li key={b} className="py-3">{b}</li>)}</ul>
                  <div className="hidden px-3 sm:block"><OneForm fits={false} /></div>
                </div>
                <p className="mt-6">Nothing was submitted. If this looks wrong, correct <Link className="link" href="/profile">your details</Link> or your documents below.</p>
                <div className="mt-14"><Documents documents={documents} failed={false} /></div>
              </>
            )}
            {status === "choose_regime" && <ChooseRegime id={filing!.id} comparison={state!.comparison!} explanation={state!.explanation!} band={band} />}
            {status === "approve_form" && <ApproveForm id={filing!.id} form={state!.form!} formHash={formHash!} />}
            {status === "submitted" && (
              <>
                <h1>Practice return submitted</h1>
                <p className="notice mt-5 max-w-[60ch]">This was a practice run. No return was sent to the Income Tax Department, so you still need to file on incometax.gov.in.</p>
                <Receipt lines={[["Reference", filing!.ackNumber!], ["Submitted", day(filing!.submittedAt!, true)]]} log={events.map((e) => ({ id: e.id, what: e.detail, when: day(e.createdAt, true) }))} />
                <p className="mt-6"><a className="btn" href="/api/filing/summary">Download summary (PDF)</a></p>
              </>
            )}
          </div>
          <div className="space-y-6 lg:sticky lg:top-24">
            <FormSheet heading="Your ITR-1, 2026-27" sections={sheet({ filing, state, events }, step, chosen)} />
            {timing(today) !== "onTime" && chosen && chosen.balance > 0 && <p className="text-dim">Interest on {rupees(chosen.balance)} of unpaid tax isn&apos;t included.</p>}
            <AskBox rules={RULE_TITLES} />
          </div>
        </div>
      </div>
    </main>
  );
}

/** What your return says so far. A figure appears on it only after you've approved it. */
function sheet({ filing, state, events }: Pick<Props, "filing" | "state" | "events">, step: number, chosen: Computation | null | undefined): SheetSection[] {
  const facts = state?.facts ?? [];
  const approvedAt = (action: string) => {
    const event = events.filter((e) => e.action === action && !e.detail.startsWith("Went back")).at(-1);
    return event ? day(event.createdAt) : "";
  };
  const lines = (["income", "paid"] as const).flatMap((group) =>
    FIELD_KEYS.filter((k) => FIELDS[k].group === group).flatMap((k) => {
      const amount = facts.find((f) => f.field === k)?.amount;
      return amount ? [{ label: FIELDS[k].label, amount: step > 1 ? amount : null }] : [];
    }));
  return [
    {
      title: "Income and tax paid",
      lines: lines.length ? lines : [{ label: "Income", amount: null }],
      stamp: step > 1 ? { text: "Figures approved", when: approvedAt("review_figures") } : undefined,
    },
    {
      title: "Regime",
      lines: chosen
        ? [{ label: "Taxable income", amount: chosen.taxableIncome }, { label: "Total tax", amount: chosen.tax }]
        : [{ label: "Total tax", amount: null }],
      stamp: chosen ? { text: chosen.regime === "new" ? "New regime" : "Old regime", when: approvedAt("choose_regime") } : undefined,
    },
    {
      title: "Result",
      lines: [{ label: chosen ? (chosen.balance > 0 ? "Tax to pay" : "Refund due") : "Refund or tax to pay", amount: chosen ? Math.abs(chosen.balance) : null }],
      stamp: filing?.status === "submitted" ? { text: "Form approved", when: approvedAt("approve_form") } : undefined,
    },
  ];
}
