"use client";
import { useEffect, useRef } from "react";
import { useMotionAllowed } from "@/components/video/LoopVideo";
import type { ParticleField } from "./field";

/** Runs the particle field on pages that have data-morph stops. Without it, stops show their still pictures. */
export default function MorphField() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const motion = useMotionAllowed();

  useEffect(() => {
    if (!motion) return;
    let field: ParticleField | null = null;
    let cancelled = false;
    const root = document.documentElement;
    void import("./field")
      .then(({ ParticleField: Field }) => {
        if (cancelled || !canvas.current) return;
        field = new Field(canvas.current, getComputedStyle(root).getPropertyValue("--accent-cyan").trim() || "#fff100");
        root.dataset.particles = "";
      })
      .catch((error) => console.warn("Particles unavailable.", error));
    return () => {
      cancelled = true;
      delete root.dataset.particles;
      field?.dispose();
    };
  }, [motion]);

  // A new canvas each time: a disposed WebGL context cannot be reused.
  return <canvas key={String(motion)} ref={canvas} aria-hidden className="pointer-events-none fixed inset-0 z-[1]" />;
}
