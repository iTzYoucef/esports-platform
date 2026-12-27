"use client";
import { useState } from "react";

const W = 800, H = 220, LEFT = 48, PAD = 16;

export default function RatingChart({ history }: { history: number[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const low = Math.floor((Math.min(...history) - 5) / 10) * 10;
  const high = Math.ceil((Math.max(...history) + 5) / 10) * 10;
  const x = (i: number) => LEFT + (i / (history.length - 1)) * (W - LEFT - PAD);
  const y = (v: number) => PAD + (1 - (v - low) / (high - low)) * (H - 2 * PAD);
  const shown = hover ?? history.length - 1;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const at = ((e.clientX - box.left) / box.width) * W;
    const i = Math.round(((at - LEFT) / (W - LEFT - PAD)) * (history.length - 1));
    setHover(Math.max(0, Math.min(history.length - 1, i)));
  };

  return (
    <figure className="mt-4">
      <figcaption className="text-zinc-300">
        {shown === 0 ? "Start" : `After match ${shown}`}: <strong className="text-foreground">{history[shown]}</strong>
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full touch-pan-y" role="img"
        aria-label={`Rating from ${history[0]} to ${history[history.length - 1]} over ${history.length - 1} matches`}
        onPointerMove={onMove} onPointerLeave={() => setHover(null)}
      >
        {[low, (low + high) / 2, high].map((v) => (
          <g key={v}>
            <path d={`M${LEFT} ${y(v)}H${W - PAD}`} stroke="rgba(245,250,243,.15)" />
            <text x={LEFT - 10} y={y(v) + 5} textAnchor="end" fontSize="15" fill="#bdd7c8">{Math.round(v)}</text>
          </g>
        ))}
        <path d={`M${history.map((v, i) => `${x(i)} ${y(v)}`).join("L")}`} fill="none" stroke="var(--accent-cyan)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(shown)} cy={y(history[shown])} r="7" fill="var(--accent-cyan)" stroke="var(--background)" strokeWidth="3" />
      </svg>
    </figure>
  );
}
