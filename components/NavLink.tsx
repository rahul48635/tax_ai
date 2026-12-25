"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** A menu link. The line under the current page slides to the next one you choose. */
export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const here = usePathname() === href;
  return (
    <Link href={href} className={`relative py-1.5 transition-colors ${here ? "" : "text-dim hover:text-white"}`} aria-current={here ? "page" : undefined}>
      {children}
      {here && <motion.span layoutId="here" className="absolute inset-x-0 bottom-0 h-0.5 bg-white" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
    </Link>
  );
}
