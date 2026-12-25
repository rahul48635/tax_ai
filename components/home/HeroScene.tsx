"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { VSMShadowMap } from "three";
import { buildDesk } from "./desk";

const DISTANCE = 15.4;

/** The hero in 3D: one lamp, one form, and a rubber stamp that waits for you. */
export default function HeroScene({ step, playing, onReady }: { step: number; playing: boolean; onReady: () => void }) {
  const [fonts, setFonts] = useState(false);
  useEffect(() => {
    let here = true;
    // The form is drawn as a picture, so its typeface has to be there first.
    Promise.all(["500", "650", "750"].map((w) => document.fonts.load(`${w} 40px "Anek Latin Variable"`, "₹Tax"))).finally(() => here && setFonts(true));
    return () => { here = false; };
  }, []);
  return fonts && (
    <Canvas flat shadows={{ type: VSMShadowMap }} dpr={[1, 1.75]} camera={{ fov: 26, position: [0, 0.5, DISTANCE], near: 1, far: 50 }} frameloop={playing ? "always" : "never"} onCreated={() => requestAnimationFrame(onReady)}>
      <Desk step={step} />
    </Canvas>
  );
}

function Desk({ step }: { step: number }) {
  const desk = useMemo(() => buildDesk(), []);
  const last = useRef({ step: -1, since: 0 });
  useFrame(({ clock, pointer, camera, size }, delta) => {
    // On a narrower screen, step back so that nothing is cut off at the sides.
    camera.position.z = DISTANCE * Math.max(1, (1.08 * size.height) / size.width);
    const now = clock.elapsedTime;
    if (last.current.step !== step) last.current = { step, since: now };
    desk.update(step, now - last.current.since, Math.min(delta, 0.05), pointer);
  });
  useEffect(() => () => desk.dispose(), [desk]);
  return <primitive object={desk.group} />;
}
