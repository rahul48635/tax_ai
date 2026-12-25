import Link from "next/link";
import { AskStory, KeptStory, LaterStory, SealStory, VaultStory } from "./SmallStories";
import { HeroStage } from "./HeroStage";
import { ReadingStory } from "./ReadingStory";
import { RegimeExplorer } from "./RegimeExplorer";
import { StopsStory } from "./StopsStory";
import { ThreeYeses } from "./ThreeYeses";
import { VeilStory } from "./VeilStory";

/** The home page. Every picture on it is a working component, acting out what the app does. */
export function Landing({ start, before, after }: { start: string; before: string[]; after: string[] }) {
  return (
    <main className="mx-auto max-w-7xl overflow-x-clip px-5 sm:px-8">
      <section className="grid items-center gap-x-8 gap-y-10 pt-14 pb-16 md:pt-10 lg:grid-cols-[1fr_1.12fr] lg:pb-10">
        <div>
          <h1 className="text-[clamp(2.7rem,5.6vw,4.6rem)]! leading-[1.02]!">Your tax return, filled in and waiting for your yes</h1>
          <p className="mt-6 max-w-[46ch] text-xl text-dim">TaxAI reads your Form 16 and AIS, works out your tax under both regimes and fills in ITR-1. Nothing moves forward until you approve it.</p>
          <p className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link className="btn text-lg" href={start}>{start === "/filing" ? "Continue your return" : "Start your return"}</Link>
            <a className="link text-lg" href="#how">See how it works</a>
          </p>
        </div>
        <HeroStage />
      </section>

      <Section id="how" title="It does the reading. You do the checking.">
        <ReadingStory />
      </Section>

      <Section id="regimes" title="See which regime costs you less" text="Move the sliders. This is the same calculator that prepares your return.">
        <RegimeExplorer />
      </Section>

      <Section title="It stops, and it means it" text="Nine steps, and three of them are yours. Press the yellow buttons and see.">
        <StopsStory />
      </Section>

      <Section id="privacy" title="Your return stays yours">
        <div className="grid gap-5 lg:grid-cols-6">
          <Card className="lg:col-span-4" title="The model never learns who you are" text="Your name, PAN, Aadhaar, phone, email and account numbers are taken out before any text is sent to the language model. Drag the line."><VeilStory before={before} after={after} /></Card>
          <Card className="lg:col-span-2" title="Locked before it's saved" text="Your PAN, date of birth, address and bank account are encrypted in the database."><VaultStory /></Card>
          <Card className="lg:col-span-2" title="Your files aren't kept" text="Only the text inside them is saved, and that is encrypted too."><KeptStory /></Card>
          <Card className="lg:col-span-4" title="Ask why, and see the rule" text="Answers are written from a set of tax rule notes, and each one names the note it came from."><AskStory /></Card>
          <Card className="lg:col-span-3" title="Your yes fits one form" text="Approval covers the exact form you read. If any number changes, it has to ask again."><SealStory /></Card>
          <Card className="lg:col-span-3" title="Close the tab. It waits." text="Your place is saved at every stop, so you can come back days later and carry on."><LaterStory /></Card>
        </div>
      </Section>

      <Section title="Is it for you?">
        <div className="grid gap-x-16 gap-y-8 text-lg md:grid-cols-2">
          <div><h3>Yes, if you have</h3><ul className="mt-3 divide-y divide-line border-y border-line">{["A salary or pension in India", "Interest or dividends", "Total income up to ₹50 lakh", "Income earned in FY 2025-26"].map((t) => <li key={t} className="py-2.5">{t}</li>)}</ul></div>
          <div><h3 className="text-dim">Not yet, if you have</h3><ul className="mt-3 divide-y divide-line border-y border-line text-dim">{["Rent from a property", "Gains from shares, funds, property or crypto", "Freelance or business income", "Assets or income outside India"].map((t) => <li key={t} className="py-2.5">{t}</li>)}</ul></div>
        </div>
      </Section>

      <section className="grid items-center gap-10 py-20 md:py-28 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <h2 className="text-[clamp(2.1rem,4.4vw,3.4rem)]! leading-[1.05]!">Three yeses. That&apos;s your whole part.</h2>
          <p className="mt-8"><Link className="btn text-lg" href={start}>{start === "/filing" ? "Continue your return" : "Start your return"}</Link></p>
        </div>
        <ThreeYeses />
      </section>
    </main>
  );
}

function Section({ id, title, text, children }: { id?: string; title: string; text?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="py-16 md:py-24">
      <div className="mb-9 md:mb-12">
        <h2 className="max-w-[22ch] text-[clamp(2rem,4vw,3.1rem)]! leading-[1.07]!">{title}</h2>
        {text && <p className="mt-4 max-w-[56ch] text-xl text-dim">{text}</p>}
      </div>
      {children}
    </section>
  );
}

function Card({ title, text, className = "", children }: { title: string; text: string; className?: string; children: React.ReactNode }) {
  return (
    <article className={`panel flex flex-col gap-8 p-6 sm:p-8 ${className}`}>
      <div><h3 className="text-[1.4rem]!">{title}</h3><p className="mt-2 max-w-[58ch] text-dim">{text}</p></div>
      <div className="flex grow flex-col justify-center">{children}</div>
    </article>
  );
}
