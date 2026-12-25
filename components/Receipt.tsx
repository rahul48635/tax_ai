/** The practice portal's receipt, printed once your return goes through. */
export function Receipt({ lines, log }: { lines: [string, string][]; log: { id: string; what: string; when: string }[] }) {
  return (
    <div className="mt-8 max-w-lg">
      <div className="relative z-10 h-3 rounded-full bg-[#33353d] shadow-[0_8px_18px_4px_#000]" aria-hidden />
      <div className="-mt-1.5 overflow-hidden px-5">
        <section className="paper torn print px-6 pt-8 pb-8" aria-label="Practice receipt">
          <p className="text-xl font-bold">Practice receipt</p>
          <dl className="mt-3 border-y-[1.5px] border-ink py-1.5">
            {lines.map(([name, value]) => <div key={name} className="flex flex-wrap justify-between gap-x-6 border-b border-rule py-1.5 last:border-0"><dt className="text-soft">{name}</dt><dd className="font-semibold tabular-nums">{value}</dd></div>)}
          </dl>
          <h2 className="mt-5 text-lg!">What happened</h2>
          <ol className="mt-1">
            {log.map((e) => <li key={e.id} className="flex flex-wrap justify-between gap-x-6 border-b border-rule py-1.5 last:border-0"><span>{e.what}</span><span className="text-soft">{e.when}</span></li>)}
          </ol>
        </section>
      </div>
    </div>
  );
}
