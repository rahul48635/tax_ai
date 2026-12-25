"use client";
import { signOut } from "next-auth/react";

export const SignOut = () => (
  <button className="cursor-pointer py-1.5 text-dim transition-colors hover:text-white" onClick={() => signOut({ callbackUrl: "/" })}>Sign out</button>
);
