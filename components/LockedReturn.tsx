"use client";
import { motion } from "motion/react";
import { FormSheet } from "./FormSheet";
import { PinLock } from "./ui/PinLock";

const EMPTY = [["Income and tax paid", "Income"], ["Regime", "Total tax"], ["Result", "Refund or tax to pay"]].map(([title, label]) => ({ title, lines: [{ label, amount: null }] }));

/** Your return, waiting in the dark behind your password. Typing turns the light up, and the right password opens it. */
export function LockedReturn({ email, typed, open, refused }: { email: string; typed: number; open: boolean; refused: number }) {
  return (
    <div className="mx-auto w-full max-w-md" aria-hidden>
      <div className="relative">
        <motion.div className="hidden lg:block" initial={false} animate={{ filter: `brightness(${open ? 1 : 0.2 + Math.min(typed, 10) * 0.03})` }} transition={{ duration: 0.5 }}>
          <FormSheet heading="Your ITR-1, 2026-27" top={<p className="truncate border-b-[1.5px] border-ink px-5 py-3">Belongs to <strong className="font-semibold">{email || "you"}</strong></p>} sections={EMPTY} footer={<div className="h-20" />} />
        </motion.div>
        <motion.div className="lg:absolute lg:inset-x-0 lg:bottom-0 lg:translate-y-1/4" initial={false} animate={{ opacity: open ? 0 : 1 }} transition={{ duration: 0.3, delay: open ? 0.6 : 0 }}>
          <motion.div key={refused} animate={refused ? { x: [0, -9, 9, -6, 6, 0] } : undefined} transition={{ duration: 0.4 }}>
            <PinLock typed={typed} open={open} className="mx-auto w-44 lg:w-72" />
          </motion.div>
        </motion.div>
      </div>
      <p className="mt-28 hidden text-center text-dim lg:block">Only a one-way scramble of your password is saved, so nobody can read it back.</p>
    </div>
  );
}
