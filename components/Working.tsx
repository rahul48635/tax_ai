import { Pages } from "./ui/Pages";

const NAMES: Record<string, string> = { form16: "Form 16", ais: "AIS", form26as: "Form 26AS", bank: "Bank interest", proof: "Proof" };

/** What you see while the agent works: your own pages, being read. With no pages left to read, it's your form. */
export const Working = ({ title, text, kinds }: { title: string; text: string; kinds: string[] }) => (
  <div role="status">
    <h1>{title}</h1>
    <p className="mt-3 text-xl text-dim">{text}</p>
    <div className="mt-6"><Pages names={kinds.length ? kinds.map((k) => NAMES[k]) : ["ITR-1"]} /></div>
  </div>
);
