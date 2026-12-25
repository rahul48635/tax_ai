"use client";
import { motion } from "motion/react";

const PINS = [22, 36, 17, 29, 38, 20, 33, 25, 37, 19]; // each one is a different length, like a real lock
const LINE = 200, FLOOR = 262, ROOF = 132;
const SPRING = "M0 0l5 6-10 9 10 9-10 9 10 9-10 9 5 6";
const move = { type: "spring", stiffness: 420, damping: 24 } as const;

/** A lock cut open. Each character you type lifts one pin to the line, and it opens when the key is right. */
export function PinLock({ typed, open, className = "" }: { typed: number; open: boolean; className?: string }) {
  const set = open ? PINS.length : Math.min(typed, PINS.length);
  const all = set === PINS.length;
  return (
    <svg viewBox="20 0 300 292" className={`overflow-visible ${className}`} fill="none" aria-hidden>
      <motion.path d="M96 124V84a74 74 0 0 1 148 0v40" stroke="#d6d8df" strokeWidth="22" initial={false} animate={{ y: open ? -26 : 0 }} transition={{ type: "spring", stiffness: 260, damping: 13 }} />
      <rect x="30" y="112" width="280" height="172" rx="20" fill="#17181d" stroke="#fff" strokeOpacity="0.4" strokeWidth="1.5" />
      {PINS.map((length, i) => {
        const up = i < set, lift = up ? FLOOR - length - LINE : 0, rest = FLOOR - length - 34 - ROOF;
        return (
          <g key={i} transform={`translate(${62 + i * 24} 0)`}>
            <rect x="-9" y={ROOF - 6} width="18" height={FLOOR - ROOF + 12} rx="4" fill="#000" />
            <g transform={`translate(0 ${ROOF})`}><motion.path d={SPRING} stroke="#7b7e8b" strokeWidth="1.6" initial={false} animate={{ scaleY: (rest - lift) / 57 }} style={{ originY: 0 }} transition={move} /></g>
            <motion.rect x="-6" y={FLOOR - length - 34} width="12" height="33" rx="2" fill="#7b7e8b" initial={false} animate={{ y: -lift }} transition={move} />
            <motion.rect x="-6" y={FLOOR - length} width="12" height={length} rx="2" initial={false} animate={{ y: -lift, fill: up ? "#ffffff" : "#c3c6d0" }} transition={move} />
          </g>
        );
      })}
      <motion.path d={`M44 ${LINE - 0.5}H296`} stroke="#ffe45c" strokeWidth="2" strokeDasharray="5 5" initial={false} animate={{ opacity: all ? 0 : 0.9 }} />
    </svg>
  );
}
