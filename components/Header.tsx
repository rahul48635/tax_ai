import Link from "next/link";
import { currentUserId } from "@/lib/auth";
import { SignOut } from "./SignOut";

export async function Header() {
  const signedIn = await currentUserId();
  return (
    <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-5">
      <Link href="/" className="text-2xl font-bold tracking-tight">TaxAI</Link>
      <nav className="flex items-center gap-5" aria-label="Main">
        {signedIn ? (
          <>
            <Link className="link" href="/filing">Your return</Link>
            <Link className="link" href="/profile">Your details</Link>
            <SignOut />
          </>
        ) : (
          <Link className="link" href="/signin">Sign in</Link>
        )}
      </nav>
    </header>
  );
}
