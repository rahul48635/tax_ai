import { Header } from "@/components/Header";
import { ProfileForm } from "@/components/ProfileForm";
import { requireUser } from "@/lib/auth";
import { currentFiling } from "@/lib/filings";
import { getProfile } from "@/lib/profile";

export default async function ProfilePage() {
  const userId = await requireUser();
  const [profile, filing] = await Promise.all([getProfile(userId), currentFiling(userId)]);
  return (
    <>
      <Header />
      <main className="mx-auto max-w-7xl px-5 pt-10 pb-24 sm:px-8 lg:pt-14">
        <h1>Your details</h1>
        <p className="mt-3 max-w-[60ch] text-xl text-dim">These go on your return. What you type here is never sent to the language model.</p>
        <ProfileForm profile={profile} locked={filing?.status === "submitted"} inProgress={Boolean(filing)} />
      </main>
    </>
  );
}
