import Link from "next/link";
import RatingChart from "@/components/RatingChart";
import type { Career } from "@/lib/career";

const RESULT = { W: "bg-accent-cyan text-ink", D: "bg-white/25 text-foreground", L: "bg-live text-ink" };

/** Record, rating history, titles and matches. Shared by public profiles and "My profile". */
export default function CareerView({ career, children }: { career: Career; children?: React.ReactNode }) {
  const stats = [
    ["Rating", career.rating],
    ["Played", career.played],
    ["Won", career.wins],
    ["Drawn", career.draws],
    ["Lost", career.losses],
    ["Score", `${career.goalsFor}:${career.goalsAgainst}`],
  ];
  // Matches are newest first; walk forward from the starting rating.
  const history = [...career.matches].reverse().reduce((h, m) => [...h, h[h.length - 1] + m.ratingChange], [1000]);

  return (
    <main className="wrap flex-1 py-10">
      <dl className="grid grid-cols-3 gap-y-6 border-b-2 border-chalk pb-8 md:grid-cols-6">
        {stats.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-zinc-400">{label}</dt>
            <dd className="text-3xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="min-w-0">
          {history.length > 2 && (
            <div className="mb-12">
              <h2 className="display text-2xl">Rating over time</h2>
              <RatingChart history={history} />
            </div>
          )}
          <h2 className="display text-2xl">Matches</h2>
          {career.matches.length > 0 ? (
            <ul className="mt-4 divide-y divide-border-subtle">
              {career.matches.map((m) => (
                <li key={m.id} className="grid grid-cols-[2rem_1fr_auto] items-center gap-4 py-3.5 sm:grid-cols-[2rem_1fr_5rem_4rem]">
                  <span className={`flex size-8 items-center justify-center rounded font-bold ${RESULT[m.result]}`}>{m.result}</span>
                  <div className="min-w-0">
                    <Link href={`/players/${m.opponentId}`} className="font-semibold hover:underline">{m.opponent}</Link>
                    <div className="truncate text-sm text-zinc-400"><Link href={`/tournaments/${m.tournamentId}`} className="hover:underline">{m.tournament}</Link>, {m.round}</div>
                  </div>
                  <span className="text-right text-xl font-bold">{m.goalsFor} : {m.goalsAgainst}</span>
                  <span className="hidden text-right text-zinc-300 sm:block" title="Rating change">{m.ratingChange > 0 ? "+" : ""}{m.ratingChange}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-zinc-300">No matches yet. Results appear here once an organizer records them.</p>
          )}
        </section>

        <aside className="space-y-10">
          {children}
          <section>
            <h2 className="display text-2xl">Titles</h2>
            {career.titles.length > 0 ? (
              <ul className="mt-4 space-y-2">
                {career.titles.map((t) => (
                  <li key={t.id}><Link href={`/tournaments/${t.id}`} className="block rounded-lg bg-accent-cyan px-4 py-3 font-semibold text-ink hover:brightness-110">{t.name}</Link></li>
                ))}
              </ul>
            ) : <p className="mt-4 text-zinc-300">None yet.</p>}
          </section>
        </aside>
      </div>
    </main>
  );
}
