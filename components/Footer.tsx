import Link from "next/link";
import { Logo } from "./Logo";

const LINKS = [
  ["Learn", [["How it works", "/#how"], ["Compare regimes", "/#regimes"], ["Privacy", "/#privacy"], ["API docs", "/docs"]]],
  ["Your account", [["Sign in", "/signin"], ["Your return", "/filing"], ["Your details", "/profile"]]],
] as const;

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-[48ch] text-dim">A student project. Submitting goes to a practice portal, so you still need to file on <a className="link text-white" href="https://www.incometax.gov.in" target="_blank" rel="noreferrer">incometax.gov.in</a>. It explains tax rules, but it isn&apos;t tax advice.</p>
        </div>
        {LINKS.map(([title, links]) => (
          <nav key={title} aria-label={title}>
            <p className="font-semibold">{title}</p>
            <ul className="mt-3 space-y-2">{links.map(([label, href]) => <li key={href}><Link href={href} className="text-dim transition-colors hover:text-white">{label}</Link></li>)}</ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
