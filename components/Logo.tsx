"use client";
import { motion } from "motion/react";
import Link from "next/link";

const hop = { rest: { y: 0 }, over: (i: number) => ({ y: [0, -5, 0], transition: { duration: 0.32, delay: i * 0.035 } }) };

/** The name. Its letters hop, as if a stamp had just landed beside them. */
export const Logo = () => (
  <Link href="/" className="inline-block text-2xl font-extrabold tracking-tight" aria-label="TaxAI, home">
    <motion.span className="flex" initial="rest" whileHover="over" aria-hidden>
      {Array.from("TaxAI", (letter, i) => <motion.span key={i} custom={i} variants={hop}>{letter}</motion.span>)}
    </motion.span>
  </Link>
);
