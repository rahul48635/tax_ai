import Link from "next/link";
import { HeaderView } from "@/components/Header";
import { OneForm } from "@/components/ui/OneForm";
import { currentUserId } from "@/lib/auth";

export default async function NotFound() {
  return (
    <>
      <HeaderView signedIn={Boolean(await currentUserId())} />
      <main className="mx-auto flex max-w-7xl flex-wrap items-center gap-16 px-5 py-20 sm:px-8">
        <div>
          <h1>There&apos;s no page here</h1>
          <p className="mt-3 text-xl text-dim">The link may be old, or mistyped.</p>
          <p className="mt-8"><Link className="btn" href="/">Go to the home page</Link></p>
        </div>
        <OneForm fits={false} />
      </main>
    </>
  );
}
