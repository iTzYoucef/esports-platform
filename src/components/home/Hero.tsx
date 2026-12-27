"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import ControllerStage from "@/components/controller/ControllerStage";
import { openSearch } from "@/components/SearchDialog";
import { useSite } from "@/components/SiteContext";
import { formatDay, PHASE } from "@/components/TournamentRow";
import { I } from "@/components/ui/Icon";
import LoopVideo from "@/components/video/LoopVideo";
import PauseButton from "@/components/video/PauseButton";
import { heroClip } from "@/data/videos";
import { ic } from "@/lib/icons";
import type { TournamentSummary } from "@/lib/queries";

const LIGHT = { open: "#00a8ff", live: "#ff1f3d", closed: "#7fc4e8", finished: "#7fc4e8" };

export default function Hero({ title, subtitle, banner, tournaments }: { title: string[]; subtitle?: string; banner: string | null; tournaments: TournamentSummary[] }) {
  const router = useRouter();
  const { logoUrl } = useSite();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const shown = tournaments[index] as TournamentSummary | undefined;
  const pick = (phase: TournamentSummary["phase"]) => (shown?.phase === phase ? shown : tournaments.find((t) => t.phase === phase));
  const joinable = pick("open");
  const live = pick("live");
  const joinHref = joinable ? `/tournaments/${joinable.id}` : "/tournaments";
  const liveHref = live ? `/tournaments/${live.id}` : "/matches";
  const step = (by: number) => tournaments.length > 0 && setIndex((i) => (i + by + tournaments.length) % tournaments.length);

  const next = { label: "Next tournament", run: () => step(1) };
  const previous = { label: "Previous tournament", run: () => step(-1) };

  return (
    <header className="relative isolate flex min-h-[calc(100svh-8.4rem)] flex-col overflow-hidden">
      {(heroClip || banner) && (
        <>
          {heroClip ? (
            <LoopVideo clip={heroClip} paused={paused} priority className="absolute inset-0 -z-10" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={banner!} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
          )}
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(255,255,255,.88),rgba(255,255,255,.4)_55%,transparent),linear-gradient(0deg,#fff,transparent_35%)]" />
        </>
      )}

      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <span className="bubble left-[41%] top-[12%] size-16 [--pace:9s]" />
        <span className="bubble left-[5%] top-[70%] size-10 [--pace:12s]" />
        <span className="bubble left-[52%] top-[72%] size-24 [--pace:14s] max-lg:hidden" />
        <span className="bubble right-[4%] top-[14%] size-20 [--pace:10s]" />
        <span className="bubble right-[9%] top-[74%] size-8 [--pace:7s]" />
      </div>

      <div className="wrap grid flex-1 grid-cols-1 items-center gap-x-6 pt-10 lg:grid-cols-12 lg:pt-4">
        <div className="relative z-10 pointer-events-none *:pointer-events-auto lg:col-span-7 lg:col-start-1 lg:row-start-1">
          <h1 className="display w-fit text-[clamp(2.6rem,5.1vw,6rem)] lg:whitespace-nowrap">
            {title.map((line, i) => <span key={i} className="block">{line}</span>)}
          </h1>
          <p className="mt-6 w-fit max-w-lg text-lg text-zinc-300">{subtitle}</p>
          <div className="mt-8 flex w-fit flex-wrap gap-3">
            <Link href={joinHref} className="btn btn-primary text-lg">Join Tournament</Link>
            <Link href={liveHref} className="btn btn-line text-lg">Live Bracket</Link>
          </div>
        </div>
        <ControllerStage
          className="h-[58vw] min-h-72 max-h-[30rem] lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:h-[min(44rem,calc(100svh-17rem))] lg:max-h-none"
          logoUrl={logoUrl}
          light={LIGHT[shown?.phase ?? "open"]}
          actions={{
            south: { label: "Join Tournament", run: () => router.push(joinHref) },
            north: { label: "Live Bracket", run: () => router.push(liveHref) },
            west: { label: "Rankings", run: () => router.push("/leaderboard") },
            east: { label: "Search", run: openSearch },
            ...(tournaments.length > 1 && { left: previous, up: previous, l1: previous, right: next, down: next, r1: next }),
            ...(heroClip && { touch: { label: paused ? "Play the background video" : "Pause the background video", run: () => setPaused((p) => !p) } }),
          }}
        />
      </div>

      <div className="glass mx-[var(--gutter)] mb-6 flex min-h-24 flex-wrap items-center gap-x-8 gap-y-3 rounded-3xl px-6 py-5">
        {shown && (
          <>
            <div className="min-w-0 flex-1 basis-72" aria-live="polite">
              <div key={shown.id} className="restretch">
              <Link href={`/tournaments/${shown.id}`} className="block truncate text-2xl font-semibold hover:underline">{shown.name}</Link>
              <p className="text-quiet">
                {shown.game && `${shown.game}. `}<span className={shown.phase === "live" ? "font-semibold text-red-400" : ""}>{PHASE[shown.phase].label}</span>, {shown.taken} of {shown.maxPlayers} players, {shown.phase === "live" || shown.phase === "finished" ? "started" : "starts"} {formatDay(shown.startDate)}
              </p>
              </div>
            </div>
            {tournaments.length > 1 && (
              <div className="flex gap-2">
                <button onClick={() => step(-1)} className="btn btn-line px-3" aria-label="Previous tournament"><I d={ic.back} s={18} /></button>
                <button onClick={() => step(1)} className="btn btn-line px-3" aria-label="Next tournament"><I d={ic.arrowRight} s={18} /></button>
              </div>
            )}
          </>
        )}
        {heroClip && <PauseButton paused={paused} onToggle={() => setPaused(!paused)} />}
      </div>
    </header>
  );
}
