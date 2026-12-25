export const Sources = ({ sources }: { sources: { title: string; source: string; url: string }[] }) =>
  sources.length > 0 && (
    <details className="mt-3"><summary className="cursor-pointer font-medium">Rules used</summary>
      <ul className="mt-2 space-y-1">{sources.map((s) => <li key={s.title}>{s.title}: <a className="link" href={s.url} target="_blank" rel="noreferrer">{s.source}</a></li>)}</ul>
    </details>
  );
