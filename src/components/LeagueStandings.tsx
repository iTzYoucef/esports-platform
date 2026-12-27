import Link from "next/link";
import Form from "@/components/ui/Form";

export type LeagueTeam = {
  id: string;
  rank: number;
  name: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  /** Oldest first. */
  form: ("W" | "D" | "L")[];
};

export default function LeagueStandings({ standings }: { standings: LeagueTeam[] }) {
  const num = "px-2 py-3 text-right sm:px-3";
  const wide = `${num} hidden md:table-cell`;
  return (
    <table className="w-full text-left">
      <thead className="border-b-2 border-chalk text-sm text-zinc-400">
        <tr>
          <th className="w-8 py-3 font-medium"><span className="sr-only">Position</span></th>
          <th className="py-3 font-medium">Player</th>
          <th className={`${num} font-medium`}>Played</th>
          <th className={`${wide} font-medium`}>Won</th>
          <th className={`${wide} font-medium`}>Drawn</th>
          <th className={`${wide} font-medium`}>Lost</th>
          <th className={`${wide} font-medium`}>Score</th>
          <th className={`${num} hidden font-medium sm:table-cell`}><abbr title="Score difference" className="no-underline">+/-</abbr></th>
          <th className={`${num} font-medium`}>Points</th>
          <th className="hidden py-3 pl-4 font-medium lg:table-cell">Last five</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border-subtle">
        {standings.map((t) => {
          const gd = t.goalsFor - t.goalsAgainst;
          return (
            <tr key={t.id}>
              <td className="py-3 text-zinc-400">{t.rank}</td>
              <td className="max-w-40 truncate py-3 font-semibold"><Link href={`/players/${t.id}`} className="hover:underline">{t.name}</Link></td>
              <td className={num}>{t.played}</td>
              <td className={wide}>{t.won}</td>
              <td className={wide}>{t.drawn}</td>
              <td className={wide}>{t.lost}</td>
              <td className={wide}>{t.goalsFor}:{t.goalsAgainst}</td>
              <td className={`${num} hidden sm:table-cell`}>{gd > 0 ? `+${gd}` : gd}</td>
              <td className={`${num} text-lg font-bold text-accent-cyan`}>{t.points}</td>
              <td className="hidden py-3 pl-4 lg:table-cell"><Form results={[...t.form].reverse()} /></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
