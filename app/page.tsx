import Link from "next/link";
import { FormSheet } from "@/components/FormSheet";
import { Header } from "@/components/Header";
import { currentUserId } from "@/lib/auth";

const example = [
  { title: "Income", lines: [{ label: "Gross salary", amount: 1450000 }, { label: "Interest and dividends", amount: 33500 }], stamp: { text: "Figures approved", when: "by you" } },
  { title: "Old or new regime", lines: [{ label: "New regime tax", amount: 85570 }, { label: "Old regime tax", amount: 140310 }], stamp: { text: "New regime", when: "chosen by you" } },
  { title: "Final form", lines: [{ label: "Tax already deducted", amount: 86200 }, { label: "Refund due", amount: 630 }] },
];

export default async function Home() {
  const signedIn = await currentUserId();
  return (
    <>
      <Header />
      <main className="mx-auto grid max-w-6xl gap-12 px-5 pt-8 pb-20 lg:grid-cols-[1.1fr_1fr] lg:pt-14">
        <div>
          <h1 className="max-w-[14ch] text-[clamp(2.6rem,7vw,4.6rem)]!">Your tax return, filled in and waiting for your yes</h1>
          <p className="mt-6 max-w-[52ch] text-xl">
            Add your Form 16 and AIS. TaxAI reads them, works out your tax under both regimes and fills in
            ITR-1. Nothing moves forward until you approve it.
          </p>
          <p className="mt-8">
            <Link className="btn text-lg" href={signedIn ? "/filing" : "/signin?new=1"}>
              {signedIn ? "Continue your return" : "Start your return"}
            </Link>
          </p>
          <div className="mt-14 max-w-[60ch] space-y-5">
            <div>
              <h2>You approve three things</h2>
              <p className="mt-1">The figures read from your documents, the regime, and the finished form.</p>
            </div>
            <div>
              <h2>Who it&apos;s for</h2>
              <p className="mt-1">Residents with salary, interest and dividends up to ₹50 lakh, for income earned in FY 2025-26.</p>
            </div>
            <div>
              <h2>This is a student project</h2>
              <p className="mt-1">Submitting goes to a practice portal. No return is sent to the Income Tax Department.</p>
            </div>
          </div>
        </div>
        <div className="lg:pt-3">
          <FormSheet heading="Example return" sections={example} />
        </div>
      </main>
    </>
  );
}
