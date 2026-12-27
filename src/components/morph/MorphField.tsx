"use client";
import { useEffect, useRef } from "react";
import { useMotionAllowed } from "@/components/video/LoopVideo";
import type { Water } from "./water";

/** Runs the water on pages that have data-morph stops. Without it, stops show their still pictures. */
export default function MorphField() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const motion = useMotionAllowed();

  useEffect(() => {
    if (!motion) return;
    let water: Water | null = null;
    let cancelled = false;
    const root = document.documentElement;
    void import("./water")
      .then(({ Water: Body }) => {
        if (cancelled || !canvas.current) return;
        water = new Body(canvas.current);
        root.dataset.liquid = "";
      })
      .catch((error) => console.warn("Water unavailable.", error));
    return () => {
      cancelled = true;
      delete root.dataset.liquid;
      water?.dispose();
    };
  }, [motion]);

  // A new canvas each time: a disposed WebGL context cannot be reused.
  return <canvas key={String(motion)} ref={canvas} aria-hidden className="pointer-events-none fixed inset-0 z-[1]" />;
}
