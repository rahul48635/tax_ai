import { RULES } from "@/lib/tax/rules";

const DAY = 86_400_000;
const midnight = (day: string) => Date.parse(`${day}T00:00:00+05:30`);

/** The months between the due date and the last date for a late return. The yellow part is the time you have left. */
export function Deadline({ today }: { today: Date }) {
  const from = midnight(RULES.dueDate), to = midnight(RULES.belatedDate) + DAY;
  const left = Math.floor((to - today.getTime()) / DAY);
  const gone = Math.min(98.5, ((today.getTime() - from) / (to - from)) * 100);
  return (
    <section className="panel mb-9 grid items-center gap-x-10 gap-y-4 px-5 py-4 sm:px-6 lg:grid-cols-[1.2fr_1fr]" aria-label="Time left to file">
      <p>The due date was 31 July 2026. You can file late until 31 December 2026, under the new regime only and with a late fee.</p>
      <div>
        <p className="font-semibold text-marker">{left === 0 ? "Today is the last day" : left === 1 ? "1 day left" : `${left} days left`}</p>
        <div className="mt-2 flex h-2 gap-1" aria-hidden><span className="rounded-full bg-white/25" style={{ width: `${gone}%` }} /><span className="flex-1 rounded-full bg-marker" /></div>
        <p className="mt-1.5 flex justify-between text-[.95rem] text-dim" aria-hidden><span>31 July</span><span>31 December</span></p>
      </div>
    </section>
  );
}
