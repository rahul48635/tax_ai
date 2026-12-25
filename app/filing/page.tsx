import { redirect } from "next/navigation";
import { FilingView } from "@/components/FilingView";
import { Header } from "@/components/Header";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { filingDate, isDemoDate } from "@/lib/env";
import { loadFiling } from "@/lib/filings";
import { getProfile } from "@/lib/profile";
import { ageBand } from "@/lib/tax/rules";

export default async function FilingPage() {
  const userId = await requireUser();
  const profile = await getProfile(userId);
  if (!profile) redirect("/profile");
  const [{ filing, state, formHash, events }, documents] = await Promise.all([
    loadFiling(userId),
    db().orm.public.Document.where({ userId }).orderBy((d) => d.createdAt.asc()).select("id", "kind", "fileName").all(),
  ]);
  return (
    <>
      <Header />
      <FilingView filing={filing} state={state} formHash={formHash} events={events} documents={documents} band={ageBand(profile.dob)} today={filingDate()} isDemo={isDemoDate()} />
    </>
  );
}
