"use client";
import { useInView } from "motion/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";
function watch(changed: () => void) {
  const media = matchMedia(QUERY);
  media.addEventListener("change", changed);
  return () => media.removeEventListener("change", changed);
}
/** True when the person has asked their device for less motion. */
export const useStill = () => useSyncExternalStore(watch, () => matchMedia(QUERY).matches, () => false);

/**
 * Plays a component's story one step at a time, only while it is on screen. `seconds` says how long
 * each step lasts. Choosing a step stops the story there. With less motion, it rests on the last step.
 */
export function useStory(seconds: readonly number[]) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { amount: 0.4 });
  const still = useStill();
  const [step, setStep] = useState(0);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!visible || still || held) return;
    const timer = setTimeout(() => setStep((step + 1) % seconds.length), seconds[step] * 1000);
    return () => clearTimeout(timer);
  }, [visible, still, held, step, seconds]);
  return {
    ref,
    step: still && !held ? seconds.length - 1 : step,
    choose(next: number) {
      setHeld(true);
      setStep(next);
    },
  };
}
