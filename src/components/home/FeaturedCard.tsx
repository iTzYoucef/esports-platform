"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatDay, PHASE } from "@/components/TournamentRow";
import Shared from "@/components/morph/Shared";
import FormatMark from "@/components/ui/FormatMark";
import LoopVideo from "@/components/video/LoopVideo";
import { tournamentClip } from "@/data/videos";
import type { TournamentSummary } from "@/lib/queries";

export default function FeaturedCard({ t, large }: { t: TournamentSummary; large?: boolean }) {
  const card = useRef<HTMLElement>(null);
  const [hovered, setHovered] = useState(false);
  const [centred, setCentred] = useState(false);
  const clip = tournamentClip(t);
  const phase = PHASE[t.phase];

  // Touch screens have no hover: play the card that sits in the middle of the screen.
  useEffect(() => {
    if (!window.matchMedia("(hover: none)").matches) return;
    const middle = new IntersectionObserver(([e]) => setCentred(e.isIntersecting), { rootMargin: "-45% 0px -45% 0px" });
    middle.observe(card.current!);
    return () => middle.disconnect();
  }, []);

  return (
    <article
      ref={card}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      className="group relative"
    >
      <Shared name={`cover-${t.id}`}>
      <div
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const box = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--rx", `${(0.5 - (e.clientY - box.top) / box.height) * 7}deg`);
          e.currentTarget.style.setProperty("--ry", `${((e.clientX - box.left) / box.width - 0.5) * 9}deg`);
        }}
        className={`tilt relative z-10 overflow-hidden glass rounded-[1.75rem] ${large ? "aspect-video lg:aspect-[21/9]" : "aspect-video"}`}>
        {clip ? (
          <LoopVideo clip={clip} poster={t.cover ?? undefined} play="active" active={hovered || centred} className="absolute inset-0" />
        ) : t.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={t.cover} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <FormatMark type={t.type} className="draw absolute inset-0 m-auto h-2/5 text-bone transition-colors duration-300 group-hover:text-accent-cyan" />
        )}
        <span className={`absolute left-5 top-5 rounded-full px-3 py-1 text-sm font-semibold ${t.phase === "open" || t.phase === "live" ? phase.className : "bg-[rgba(255,255,255,.9)] text-foreground"}`}>{phase.label}</span>
        <Link href={`/tournaments/${t.id}`} aria-hidden tabIndex={-1} className="absolute inset-0" />
      </div>
      </Shared>
      <h3 className={`display mt-5 break-words ${large ? "text-[clamp(2.5rem,7vw,7rem)]" : "text-[clamp(2rem,3.6vw,3.5rem)]"}`}>
        <Link href={`/tournaments/${t.id}`} className="after:absolute after:inset-0 group-hover:text-bone"><Shared name={`title-${t.id}`}><span className="inline-block">{t.name}</span></Shared></Link>
      </h3>
      <p className="mt-3 text-quiet">
        {t.game && <span className="font-semibold text-foreground">{t.game}. </span>}{t.type}, {t.matchFormat.toLowerCase()}. {t.champion ? `Won by ${t.champion}.` : `${t.taken} of ${t.maxPlayers} players. ${t.phase === "live" ? "Started" : "Starts"} ${formatDay(t.startDate)}.`}
      </p>
    </article>
  );
}
