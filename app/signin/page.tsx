import { redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { AuthForm } from "@/components/AuthForm";
import { currentUserId, googleEnabled } from "@/lib/auth";
import { mailEnabled } from "@/lib/mail";

export default async function SignInPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (await currentUserId()) redirect("/filing");
  const params = await searchParams;
  return (
    <>
      <Header />
      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:py-16">
        <AuthForm google={googleEnabled()} startNew={params.new === "1"} failed={Boolean(params.error)} passwordSaved={params.saved === "1"} mailEnabled={mailEnabled()} />
      </main>
    </>
  );
}
