import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Countdown from "@/components/Countdown";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import TournamentDetailClient from "@/components/TournamentDetailClient";
import TournamentProgress from "@/components/TournamentProgress";
import { formatDay, PHASE } from "@/components/TournamentRow";
import Shared from "@/components/morph/Shared";
import FormatMark from "@/components/ui/FormatMark";
import Places from "@/components/ui/Places";
import PlayerToken from "@/components/ui/PlayerToken";
import { imageUrl } from "@/lib/images";
import { summarize } from "@/lib/queries";
import { getTournamentById } from "@/lib/tournament-store";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getTournamentById((await params).id);
  return t ? { title: t.name, description: t.description } : {};
}

const TITLE_STYLE = {
  standard: "",
  neon: "text-accent-cyan",
  metallic: "bg-gradient-to-b from-white to-zinc-500 bg-clip-text text-transparent",
  cyberpunk: "uppercase italic text-accent-purple",
};

export default async function TournamentDetails({ params }: Props) {
  const tournament = await getTournamentById((await params).id);
  if (!tournament) notFound();

  const summary = summarize(tournament);
  const { branding } = tournament;
  const sponsors = (branding?.sponsorLogos || []).map(imageUrl).filter((s) => s !== null);
  const rules = (tournament.rules || "").split("\n").map((r) => r.replace(/^\s*\d+[.)]\s*/, "").trim()).filter(Boolean);
  const players = tournament.participants.filter((p) => p.status !== "rejected");
  const phase = PHASE[summary.phase];

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      {/* Organizer colours apply to the event itself, not to the site navigation. */}
      <div style={{ "--accent-cyan": branding?.primaryColor, "--accent-purple": branding?.accentColor } as React.CSSProperties}>
        <header className="border-b-4 border-accent-cyan bg-surface">
          <div className="wrap grid gap-8 py-10 lg:grid-cols-[1fr_22rem] lg:py-14">
            <div className="flex flex-col gap-8 sm:flex-row">
              <Shared name={`cover-${tournament.id}`}>
              <div className="flex h-52 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl sm:w-52">
                {summary.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={summary.cover} alt="" className="h-full w-full object-cover" />
                ) : (
                  <FormatMark type={tournament.type} className="w-36 text-zinc-400" />
                )}
              </div>
              </Shared>
              <div className="min-w-0">
                <span className={`inline-block rounded px-2 py-0.5 text-sm font-semibold ${summary.phase === "open" ? "bg-foreground text-ink" : phase.className}`}>{phase.label}</span>
                <h1 className={`display mt-4 text-3xl break-words sm:text-5xl ${TITLE_STYLE[branding?.titleStyle || "standard"]}`}><Shared name={`title-${tournament.id}`}><span className="inline-block">{tournament.name}</span></Shared></h1>
                <p className="mt-4 text-lg text-zinc-300">{tournament.game && <strong className="text-foreground">{tournament.game}. </strong>}{tournament.type}, {tournament.matchFormat.toLowerCase()}. Starts {formatDay(tournament.startDate)}.</p>
                {summary.champion && <p className="mt-4 text-xl">Won by <strong className="text-accent-cyan">{summary.champion}</strong></p>}
              </div>
            </div>
            <div className="flex flex-col gap-6">
              {summary.phase === "open" && (
                <div>
                  <p className="mb-3 text-zinc-300">Entries close {formatDay(tournament.registrationDeadline)}</p>
                  <Countdown date={tournament.registrationDeadline} />
                </div>
              )}
              <TournamentDetailClient
                tournamentId={tournament.id} name={tournament.name} phase={summary.phase}
                entries={tournament.participants.map(({ userId, status }) => ({ userId, status }))}
              />
            </div>
          </div>
        </header>

        <main className="wrap grid grid-cols-[minmax(0,1fr)] gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-12">
            <TournamentProgress tournament={{ ...tournament, coverImage: undefined, branding: undefined }} />
            <section>
              <h2 className="display text-2xl">About</h2>
              <p className="mt-4 max-w-2xl whitespace-pre-line text-zinc-300">{tournament.description}</p>
            </section>
            {rules.length > 0 && (
              <section>
                <h2 className="display text-2xl">Rules</h2>
                <ol className="mt-4 max-w-2xl list-decimal space-y-2 pl-5 text-zinc-300 marker:text-accent-cyan">
                  {rules.map((rule, i) => <li key={i} className="pl-2">{rule}</li>)}
                </ol>
              </section>
            )}
          </div>

          <aside className="space-y-10">
            <section>
              <h2 className="display mb-4 text-2xl">Players</h2>
              <Places taken={summary.taken} max={summary.maxPlayers} />
              <ul className="mt-5 divide-y divide-border-subtle">
                {players.map((p) => (
                  <li key={p.userId} className="flex items-center gap-3 py-2.5">
                    <PlayerToken name={p.username} size={28} />
                    <Link href={`/players/${p.userId}`} className="min-w-0 flex-1 truncate font-medium hover:underline">{p.username}</Link>
                    {p.status === "pending" && <span className="text-sm text-zinc-400">Not confirmed</span>}
                  </li>
                ))}
              </ul>
              {players.length === 0 && summary.phase === "open" && <p className="mt-4 text-zinc-400">Nobody has entered yet. Take the first place.</p>}
            </section>
            {sponsors.length > 0 && (
              <section>
                <h2 className="display text-2xl">Sponsors</h2>
                <div className="mt-4 flex flex-wrap gap-3">
                  {sponsors.map((src) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={src} src={src} alt="Sponsor" className="h-16 max-w-32 rounded-lg bg-white/10 object-contain p-2" />
                  ))}
                </div>
              </section>
            )}
          </aside>
        </main>
      </div>
      <Footer />
    </div>
  );
}
