"use client";
import { motion } from "motion/react";

/** A padlock whose shackle lifts when it opens. */
export function Lock({ open, className = "size-6" }: { open: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 26" fill="none" className={className} aria-hidden>
      <motion.path d="M7 13V8a5 5 0 0 1 10 0v5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" initial={false} animate={{ y: open ? -4 : 0, rotate: open ? -14 : 0 }} style={{ originX: "17px", originY: "13px" }} transition={{ type: "spring", stiffness: 320, damping: 16 }} />
      <rect x="3.5" y="12" width="17" height="12.5" rx="2.5" fill="currentColor" />
    </svg>
  );
}
