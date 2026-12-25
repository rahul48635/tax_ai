"use client";
import { useEffect, useState } from "react";
import { useStill } from "./story";

const SIGNS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghkmnpqrstuvwxyz0123456789+/";
/** A stand-in for encrypted text. It is only a picture of it: the real thing happens on the server. */
const scramble = (text: string) =>
  Array.from(text, (c, i) => SIGNS[(c.charCodeAt(0) * 31 + i * 47 + text.length * 7) % SIGNS.length]).join("");

/** Text that turns into code, letter by letter, once it is locked. */
export function Cipher({ text, locked, className = "" }: { text: string; locked: boolean; className?: string }) {
  const [done, setDone] = useState(0);
  const still = useStill();
  const goal = locked ? text.length : 0;
  useEffect(() => {
    if (done === goal) return;
    const timer = setTimeout(() => setDone(done < goal ? done + 1 : done - 1), 28);
    return () => clearTimeout(timer);
  }, [done, goal]);
  const count = still ? goal : Math.min(done, text.length);
  return (
    <span className={className}>
      <span className="sr-only">{locked ? "Encrypted" : text}</span>
      <span aria-hidden>{scramble(text).slice(0, count)}{text.slice(count)}</span>
    </span>
  );
}
