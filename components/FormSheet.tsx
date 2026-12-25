import { rupees } from "@/lib/tax/fields";

export interface SheetSection {
  title: string;
  lines: { label: string; amount: number | null }[];
  stamp?: { text: string; when: string };
}

/** The return itself, drawn as a paper form that fills in as each part is approved. */
export function FormSheet({ heading, sections, footer }: {
  heading: string;
  sections: SheetSection[];
  footer?: React.ReactNode;
}) {
  return (
    <section className="sheet" aria-label={heading}>
      <h2 className="border-b-[1.5px] border-ink px-5 py-3">{heading}</h2>
      {sections.map((s) => (
        <div key={s.title} className="relative border-b-[1.5px] border-ink px-5 py-3 last:border-b-0">
          <h3 className="font-semibold">{s.title}</h3>
          <dl>
            {s.lines.map((l) => (
              <div key={l.label} className="flex justify-between gap-4 border-b border-rule py-1.5 last:border-b-0">
                <dt className="text-soft">{l.label}</dt>
                <dd className="font-medium tabular-nums whitespace-nowrap">
                  {l.amount === null ? <span className="text-soft">Not filled yet</span> : l.amount < 0 ? `− ${rupees(-l.amount)}` : rupees(l.amount)}
                </dd>
              </div>
            ))}
          </dl>
          {s.stamp && (
            <p className="flex justify-end pt-2">
              <span className="stamp">{s.stamp.text}<small>{s.stamp.when}</small></span>
            </p>
          )}
        </div>
      ))}
      {footer}
    </section>
  );
}
