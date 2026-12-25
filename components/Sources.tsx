/** The rule notes an answer was written from, each one a link to where the rule is published. */
export const Sources = ({ sources }: { sources: { title: string; source: string; url: string }[] }) =>
  sources.length > 0 && (
    <div className="mt-4">
      <p className="text-dim">Rules used</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {sources.map((s) => (
          <li key={s.title}>
            <a className="paper block px-3 py-1.5 text-[.95rem] leading-snug shadow-none transition-transform hover:-translate-y-0.5" href={s.url} target="_blank" rel="noreferrer">
              <span className="font-semibold">{s.title}</span><span className="block text-soft">{s.source}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
