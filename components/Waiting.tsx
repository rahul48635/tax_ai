"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Working } from "./Working";

export function Waiting({ kinds }: { kinds: string[] }) {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 3000);
    return () => clearInterval(timer);
  }, [router]);
  return <Working title="Working on your return…" text="This page updates by itself." kinds={kinds} />;
}
