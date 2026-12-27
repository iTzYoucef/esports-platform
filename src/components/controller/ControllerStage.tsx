"use client";
import { useEffect, useRef, useState } from "react";
import { useMotionAllowed } from "@/components/video/LoopVideo";
import type { ControllerEngine } from "./engine";
import type { ButtonId } from "./model";

export interface PadAction {
  label: string;
  run: () => void;
}

interface Props {
  actions: Partial<Record<ButtonId, PadAction>>;
  logoUrl: string | null;
  light: string;
  className?: string;
}

const loadLogo = (src: string | null) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    if (!src) return resolve(null);
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });

/**
 * The 3D controller. It repeats actions that are ordinary links and buttons
 * elsewhere on the page, so it is hidden from assistive technology.
 */
export default function ControllerStage({ actions, logoUrl, light, className = "" }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<ControllerEngine | null>(null);
  const latest = useRef(actions);
  const motion = useMotionAllowed();
  const [ready, setReady] = useState(false);
  const [hovered, setHovered] = useState<ButtonId | null>(null);
  const [gamepad, setGamepad] = useState(false);

  useEffect(() => {
    latest.current = actions;
  });

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [{ ControllerEngine: Engine }, logo] = await Promise.all([import("./engine"), loadLogo(logoUrl)]);
        if (cancelled || !host.current) return;
        engine.current = new Engine(host.current, {
          logo,
          still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          onPress: (id) => latest.current[id]?.run(),
          onHover: setHovered,
          onGamepad: setGamepad,
        });
        setReady(true);
      } catch (error) {
        // No WebGL: the page's own links and buttons cover everything the pad does.
        console.warn("3D controller unavailable.", error);
      }
    })();
    return () => {
      cancelled = true;
      engine.current?.dispose();
      engine.current = null;
      setReady(false);
    };
  }, [logoUrl]);

  useEffect(() => engine.current?.setLight(light), [light, ready]);
  useEffect(() => engine.current?.setStill(!motion), [motion, ready]);

  const action = hovered && actions[hovered];
  return (
    <div aria-hidden className={`flex flex-col transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"} ${className}`}>
      <div className="relative min-h-0 flex-1">
        <div className="absolute inset-x-[18%] bottom-[3%] h-[9%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(8,80,130,.38),transparent)] opacity-[calc(1-var(--dissolve,0))]" />
        <div ref={host} data-morph="controller" data-solid="" className="relative h-full [&>canvas]:opacity-[calc(1-var(--dissolve,0))]" />
      </div>
      <p className={`h-7 text-center ${action ? "font-semibold text-foreground" : "text-quiet"}`}>
        {action ? action.label : gamepad ? "Your controller is connected. Press a button." : <>Press the buttons<span className="hidden lg:inline">, or plug in your own controller</span>.</>}
      </p>
    </div>
  );
}
