"use client";
import { animate } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { rupees } from "@/lib/tax/fields";
import { useStill } from "./story";

/** An amount that counts to its new value when it changes. */
export function Money({ value, className = "" }: { value: number; className?: string }) {
  const node = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  const [first] = useState(() => rupees(value));
  const still = useStill();
  useEffect(() => {
    const write = (n: number) => {
      shown.current = n;
      if (node.current) node.current.textContent = rupees(n);
    };
    if (still) return write(value);
    const run = animate(shown.current, value, { duration: 0.5, ease: "easeOut", onUpdate: write });
    return () => run.stop();
  }, [value, still]);
  return <span ref={node} className={`tabular-nums ${className}`}>{first}</span>;
}
