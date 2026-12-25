"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function Waiting() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 3000);
    return () => clearInterval(timer);
  }, [router]);
  return <div role="status"><h1>Working on your return…</h1><p className="mt-3">This page updates by itself.</p></div>;
}
