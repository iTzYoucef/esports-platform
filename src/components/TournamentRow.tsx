import Link from "next/link";
import Shared from "@/components/morph/Shared";
import FormatMark from "@/components/ui/FormatMark";
import Places from "@/components/ui/Places";
import { tournamentClip } from "@/data/videos";
import type { TournamentSummary } from "@/lib/queries";

export const PHASE = {
  open: { label: "Open for entries", className: "bg-accent-cyan text-ink", action: "Enter tournament" },
  live: { label: "Being played", className: "bg-live text-white", action: "Follow matches" },
  closed: { label: "Entries closed", className: "bg-white/15 text-foreground", action: "View details" },
  finished: { label: "Finished", className: "bg-white/15 text-foreground", action: "See results" },
} as const;

export function formatDay(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? date : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export default function TournamentRow({ t }: { t: TournamentSummary }) {
  const phase = PHASE[t.phase];
  const picture = t.cover ?? tournamentClip(t)?.poster;
  return (
    <article className="relative grid gap-5 py-6 sm:grid-cols-[9rem_1fr] lg:grid-cols-[9rem_1fr_14rem_11rem] lg:items-center">
      <Shared name={`cover-${t.id}`}>
      <div className="flex h-28 items-center justify-center overflow-hidden rounded-lg bg-deep sm:h-24">
        {picture ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={picture} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <FormatMark type={t.type} className="h-14 w-24 text-bone" />
        )}
      </div>
      </Shared>
      <div className="min-w-0">
        <h3 className="text-xl font-semibold">
          <Link href={`/tournaments/${t.id}`} className="after:absolute after:inset-0 hover:text-accent-cyan"><Shared name={`title-${t.id}`}><span className="inline-block">{t.name}</span></Shared></Link>
        </h3>
        <p className="mt-1 text-zinc-400">{t.game && `${t.game}. `}{t.type}, {t.matchFormat.toLowerCase()}. Starts {formatDay(t.startDate)}.</p>
        <span className={`mt-3 inline-block rounded px-2 py-0.5 text-sm font-semibold ${phase.className}`}>{phase.label}</span>
        {t.champion && <span className="ml-3 text-sm">Won by <strong>{t.champion}</strong></span>}
      </div>
      <Places taken={t.taken} max={t.maxPlayers} />
      <span aria-hidden className={`btn ${t.phase === "open" ? "btn-primary" : "btn-line"}`}>{phase.action}</span>
    </article>
  );
}
