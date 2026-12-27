import Link from "next/link";
import type { MatchRow } from "@/lib/queries";

function Side({ p, played, right }: { p: MatchRow["home"]; played: boolean; right?: boolean }) {
  return (
    <Link href={`/players/${p.id}`} className={`min-w-0 truncate hover:underline ${right ? "text-left" : "text-right"} ${played && p.won ? "font-bold" : "font-medium"} ${played && !p.won ? "text-zinc-400" : ""}`}>
      {p.name}
    </Link>
  );
}

export default function MatchList({ matches, showTournament = true }: { matches: MatchRow[]; showTournament?: boolean }) {
  return (
    <ul className="divide-y divide-border-subtle">
      {matches.map((m) => (
        <li key={m.id} className="grid items-center gap-x-6 gap-y-1 py-4 md:grid-cols-[1fr_16rem]">
          <div className="grid grid-cols-[1fr_5.5rem_1fr] items-center gap-3 text-lg">
            <Side p={m.home} played={m.played} />
            {m.played ? (
              <span className="rounded bg-deep py-1 text-center text-lg font-bold">{m.home.score} : {m.away.score}</span>
            ) : (
              <span className="text-center text-zinc-400">vs</span>
            )}
            <Side p={m.away} played={m.played} right />
          </div>
          {showTournament && (
            <div className="text-center text-sm text-zinc-400 md:text-right">
              <Link href={`/tournaments/${m.tournamentId}`} className="font-medium text-foreground hover:underline">{m.tournament}</Link>
              <div>{m.round}</div>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
