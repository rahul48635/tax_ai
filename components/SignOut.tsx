"use client";
import { signOut } from "next-auth/react";

export const SignOut = () => (
  <button className="link" onClick={() => signOut({ callbackUrl: "/" })}>Sign out</button>
);
