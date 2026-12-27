"use client";
import { useEffect, useState } from "react";

/** Counts down to the end of a YYYY-MM-DD day in the visitor's time zone. */
export default function Countdown({ date }: { date: string }) {
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const end = new Date(`${date}T23:59:59`).getTime();
    const tick = () => setLeft(Math.max(0, end - Date.now()));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [date]);

  if (left !== null && Number.isNaN(left)) return null;
  const s = Math.floor((left ?? 0) / 1000);
  const parts = [
    [Math.floor(s / 86400), "days"],
    [Math.floor(s / 3600) % 24, "hours"],
    [Math.floor(s / 60) % 60, "min"],
    [s % 60, "sec"],
  ] as const;

  return (
    <div className="flex gap-5" role="timer" aria-label="Time left to register">
      {parts.map(([value, unit]) => (
        <div key={unit}>
          <div className="display text-3xl tabular-nums sm:text-4xl">{left === null ? "--" : String(value).padStart(2, "0")}</div>
          <div className="mt-1 text-sm text-zinc-400">{unit}</div>
        </div>
      ))}
    </div>
  );
}
