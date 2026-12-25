"use client";
import { animate, motion, useInView, useMotionTemplate, useMotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useStill } from "../ui/story";

/** One document, seen from both sides: lit and yours on the left, dark and nameless on the right. */
export function VeilStory({ before, after }: { before: string[]; after: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { amount: 0.5 });
  const still = useStill();
  const [mine, setMine] = useState(false);
  const cut = useMotionValue(52);
  const left = useMotionTemplate`inset(0 calc(100% - ${cut}%) 0 0)`;
  const right = useMotionTemplate`inset(0 0 0 ${cut}%)`;
  const line = useMotionTemplate`${cut}%`;
  useEffect(() => {
    if (!visible || still || mine) return;
    const run = animate(cut, [52, 88, 8, 52], { duration: 9, times: [0, 0.3, 0.75, 1], ease: "easeInOut", repeat: Infinity, repeatDelay: 1 });
    return () => run.stop();
  }, [visible, still, mine, cut]);
  return (
    <div ref={ref}>
      <div className="mb-3 flex justify-between gap-4 text-dim"><span>What you upload</span><span className="text-right">What the model reads</span></div>
      <div className="relative select-none">
        <motion.div className="paper px-4 py-4 sm:px-6" style={{ clipPath: left }}>
          {before.map((l) => <Line key={l} text={l} rule="border-rule" />)}
        </motion.div>
        <motion.div className="absolute inset-0 rounded-[2px] border border-line bg-black px-4 py-4 sm:px-6" style={{ clipPath: right }} aria-hidden>
          {after.map((l) => <Line key={l} text={l} rule="border-line" />)}
        </motion.div>
        <motion.span className="pointer-events-none absolute -inset-y-3 w-0.5 -translate-x-1/2 bg-marker" style={{ left: line }}><span className="absolute top-1/2 left-1/2 h-10 w-3 -translate-1/2 rounded-full bg-marker" /></motion.span>
        <input type="range" min="0" max="100" defaultValue="52" aria-label="Move the line between what you upload and what the model reads" className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" onPointerDown={() => setMine(true)} onChange={(e) => { setMine(true); cut.set(Number(e.target.value)); }} />
      </div>
    </div>
  );
}

/** "Name: value" on one line. A value that was taken out shows only what kind of thing it was. */
function Line({ text, rule }: { text: string; rule: string }) {
  const [label, value] = text.split(": ");
  const hidden = value.match(/^\[([A-Z]+)\]$/)?.[1];
  return (
    <p className={`flex min-h-10 items-center justify-between gap-4 border-b ${rule} last:border-0`}>
      <span className="truncate">{label}</span>
      {hidden ? <span className="rounded-[3px] bg-white px-2 text-[.95rem] font-semibold text-black">{hidden}</span> : <span className="font-medium whitespace-nowrap">{value}</span>}
    </p>
  );
}
