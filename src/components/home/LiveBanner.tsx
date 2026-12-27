"use client";
import Link from "next/link";
import { useState } from "react";
import LoopVideo from "@/components/video/LoopVideo";
import PauseButton from "@/components/video/PauseButton";
import { finalsClip } from "@/data/videos";
import type { Spotlight } from "@/lib/queries";

export default function LiveBanner({ spotlight, ratings }: { spotlight: Spotlight; ratings: Record<string, number> }) {
  const [paused, setPaused] = useState(false);
  const { match, final, left } = spotlight;
  const side = (p: { id: string; name: string }, align: string) => (
    <div className={`min-w-0 ${align}`}>
      <Link href={`/players/${p.id}`} className="display block text-[clamp(2.4rem,8vw,8.5rem)] break-words hover:text-bone">{p.name}</Link>
      {ratings[p.id] && <p className="mt-3 text-quiet">Rated {ratings[p.id]}</p>}
    </div>
  );

  return (
    <section aria-labelledby="live-heading" data-morph="drop" className="relative z-10 isolate flex min-h-[80svh] flex-col justify-between gap-12 overflow-hidden py-14 lg:py-20">
      {finalsClip && (
        <>
          <LoopVideo clip={finalsClip} paused={paused} className="absolute inset-0 -z-10" />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,#fff,rgba(255,255,255,.35)_40%,rgba(255,255,255,.35)_60%,#fff)]" />
        </>
      )}
      <div className="wrap">
        <h2 id="live-heading" className="flex items-center gap-3 text-xl font-semibold">
          <span className="size-3 rounded-full bg-live" aria-hidden /> {final ? "The final" : "Up next"} in {match.tournament}
        </h2>
      </div>
      <div className="wrap grid items-center gap-6 md:grid-cols-[1fr_auto_1fr] md:gap-10">
        {side(match.home, "")}
        <span className="text-2xl text-quiet">vs</span>
        {side(match.away, "md:text-right")}
      </div>
      <div className="wrap flex flex-wrap items-center gap-3">
        <Link href={`/tournaments/${match.tournamentId}`} className="btn btn-primary">Open tournament</Link>
        <Link href={`/compare?a=${match.home.id}&b=${match.away.id}`} className="btn btn-line">Compare them</Link>
        {finalsClip && <PauseButton paused={paused} onToggle={() => setPaused(!paused)} />}
        <p className="ml-auto text-quiet">{match.round}. {left} {left === 1 ? "match" : "matches"} left to play.</p>
      </div>
    </section>
  );
}
