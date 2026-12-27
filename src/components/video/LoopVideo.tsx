"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Clip } from "@/data/videos";

type Connection = { saveData?: boolean };

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)");
const subscribe = (onChange: () => void) => {
  const query = reducedMotion();
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const motionAllowed = () =>
  !reducedMotion().matches && !(navigator as Navigator & { connection?: Connection }).connection?.saveData;

/** False on the server, and for visitors who ask for less motion or less data. */
export const useMotionAllowed = () => useSyncExternalStore(subscribe, motionAllowed, () => false);

interface Props {
  clip: Clip;
  /** Shown before the video plays; defaults to the clip's own first frame. */
  poster?: string;
  /** "visible" plays whenever it is on screen. "active" also waits for the active prop. */
  play?: "visible" | "active";
  active?: boolean;
  paused?: boolean;
  /** Load the poster straight away, for the top of the page. */
  priority?: boolean;
  className?: string;
}

/**
 * A silent, decorative loop. Nothing but the poster is downloaded until the
 * video is about to be seen, and it stops as soon as it leaves the screen.
 */
export default function LoopVideo({ clip, poster = clip.poster, play = "visible", active = false, paused = false, priority = false, className = "" }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const allowed = useMotionAllowed();
  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [wanted, setWanted] = useState(false);
  const [showing, setShowing] = useState(false);

  useEffect(() => {
    const el = box.current!;
    const nearby = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "300px 0px" });
    const visible = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.1 });
    nearby.observe(el);
    visible.observe(el);
    return () => {
      nearby.disconnect();
      visible.disconnect();
    };
  }, []);

  // Once fetched, keep the file: scrolling back should not download it again.
  const needed = allowed && !paused && near && (play === "visible" || active);
  if (needed && !wanted) setWanted(true);
  const load = allowed && wanted;
  const running = load && !paused && onScreen && (play === "visible" || active);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (!running) {
      el.pause();
      return;
    }
    // Browsers can still refuse to autoplay (low power mode); the poster stays up.
    const start = () => void el.play().catch(() => {});
    const onVisibility = () => (document.hidden ? el.pause() : start());
    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [running]);

  // A card goes back to its poster when the pointer leaves; a background just freezes.
  const revealed = showing && (play === "visible" || active);

  return (
    <div ref={box} aria-hidden className={`overflow-hidden ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={poster} alt="" loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} className="absolute inset-0 h-full w-full object-cover" />
      {load && (
        <video
          ref={video}
          muted
          loop
          playsInline
          autoPlay={running}
          preload="auto"
          tabIndex={-1}
          disablePictureInPicture
          onPlaying={() => setShowing(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${revealed ? "opacity-100" : "opacity-0"}`}
        >
          <source src={clip.webm} type="video/webm" />
          <source src={clip.mp4} type="video/mp4" />
        </video>
      )}
    </div>
  );
}
