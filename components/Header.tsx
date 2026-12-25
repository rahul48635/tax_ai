import Link from "next/link";
import { currentUserId } from "@/lib/auth";
import { Logo } from "./Logo";
import { NavLink } from "./NavLink";
import { SignOut } from "./SignOut";

export async function Header() {
  return <HeaderView signedIn={Boolean(await currentUserId())} />;
}

export function HeaderView({ signedIn }: { signedIn: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-black/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3 sm:px-8">
        <Logo />
        {signedIn ? (
          <nav className="flex items-center gap-4 sm:gap-7" aria-label="Main">
            <NavLink href="/filing">Your return</NavLink>
            <NavLink href="/profile">Your details</NavLink>
            <SignOut />
          </nav>
        ) : (
          <>
            <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
              <NavLink href="/#how">How it works</NavLink>
              <NavLink href="/#regimes">Compare regimes</NavLink>
              <NavLink href="/#privacy">Privacy</NavLink>
            </nav>
            <div className="flex items-center gap-5">
              <NavLink href="/signin">Sign in</NavLink>
              <Link className="btn min-h-10! px-4!" href="/signin?new=1">Start your return</Link>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
