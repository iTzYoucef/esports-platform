"use client";
import { I } from "@/components/ui/Icon";
import { useMotionAllowed } from "./LoopVideo";

/** Moving backgrounds need a way to stop them. Hidden when nothing moves to begin with. */
export default function PauseButton({ paused, onToggle }: { paused: boolean; onToggle: () => void }) {
  if (!useMotionAllowed()) return null;
  return (
    <button onClick={onToggle} className="btn btn-line px-3" aria-label={paused ? "Play background video" : "Pause background video"}>
      <I d={paused ? "M7 4l13 8-13 8z" : "M8 5v14|M16 5v14"} s={18} />
    </button>
  );
}
