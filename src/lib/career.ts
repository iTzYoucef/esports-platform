import type { User } from "./auth-store";
import type { Match, Tournament } from "./tournament-store";

export type CareerMatch = {
  id: string;
  tournamentId: string;
  tournament: string;
  round: string;
  opponentId: string;
  opponent: string;
  goalsFor: number;
  goalsAgainst: number;
  result: "W" | "D" | "L";
  ratingChange: number;
};

export type Career = {
  id: string;
  name: string;
  country: string;
  rank: number;
  rating: number;
  points: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  titles: { id: string; name: string }[];
  /** Newest first. */
  matches: CareerMatch[];
};

const START_RATING = 1000;
const K = 32;

const isPlayer = (id: string) => id !== "BYE" && id !== "TBD";
export const isRealMatch = (m: Match) => isPlayer(m.player1Id) && isPlayer(m.player2Id);

/** The winner once every match is in: last knockout match, or top of a finished league table. */
export function getChampionId(t: Tournament): string | null {
  const matches = t.matches || [];
  if (matches.length === 0) return null;

  if (t.type === "League") {
    if (matches.some((m) => m.status !== "played")) return null;
    const table = new Map<string, { pts: number; gd: number; gf: number }>();
    const add = (id: string, gf: number, ga: number, won: boolean, drew: boolean) => {
      const row = table.get(id) || { pts: 0, gd: 0, gf: 0 };
      table.set(id, { pts: row.pts + (won ? 3 : drew ? 1 : 0), gd: row.gd + gf - ga, gf: row.gf + gf });
    };
    for (const m of matches) {
      const s1 = m.player1Score ?? 0;
      const s2 = m.player2Score ?? 0;
      const drew = m.winnerId === "draw";
      add(m.player1Id, s1, s2, m.winnerId === m.player1Id, drew);
      add(m.player2Id, s2, s1, m.winnerId === m.player2Id, drew);
    }
    return [...table].sort((a, b) => b[1].pts - a[1].pts || b[1].gd - a[1].gd || b[1].gf - a[1].gf)[0]?.[0] ?? null;
  }

  if (t.type === "Group Stage + Knockout" && t.drawStatus !== "knockout") return null;
  const final = matches.reduce((last, m) => (m.round > last.round ? m : last));
  return final.status === "played" && final.winnerId && isPlayer(final.winnerId) ? final.winnerId : null;
}

/**
 * Every ranking on the site is derived from recorded results, so correcting a
 * score corrects the table, the profiles and the ratings together.
 */
export function buildCareers(users: User[], tournaments: Tournament[]): Career[] {
  const careers = new Map<string, Career>(
    users.map((u) => [
      u.id,
      {
        id: u.id, name: u.username, country: u.country, rank: 0, rating: START_RATING, points: 0,
        played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, titles: [], matches: [],
      },
    ])
  );

  const ordered = [...tournaments].sort((a, b) => a.startDate.localeCompare(b.startDate));
  for (const t of ordered) {
    const played = (t.matches || [])
      .filter((m) => m.status === "played" && isRealMatch(m))
      .sort((a, b) => a.round - b.round || a.matchIndex - b.matchIndex);

    for (const m of played) {
      const a = careers.get(m.player1Id);
      const b = careers.get(m.player2Id);
      const s1 = m.player1Score ?? 0;
      const s2 = m.player2Score ?? 0;
      const outcome = m.winnerId === "draw" ? 0.5 : m.winnerId === m.player1Id ? 1 : 0;

      // A deleted opponent counts as a starting-level player.
      const expected = 1 / (1 + 10 ** (((b?.rating ?? START_RATING) - (a?.rating ?? START_RATING)) / 400));
      const change = Math.round(K * (outcome - expected));

      const record = (p: Career | undefined, gf: number, ga: number, score: number, delta: number, opponentId: string, opponent: string) => {
        if (!p) return;
        const result = score === 1 ? "W" : score === 0 ? "L" : "D";
        p.played++;
        p.goalsFor += gf;
        p.goalsAgainst += ga;
        p.rating += delta;
        if (result === "W") { p.wins++; p.points += 3; }
        else if (result === "D") { p.draws++; p.points++; }
        else p.losses++;
        p.matches.unshift({
          id: m.id, tournamentId: t.id, tournament: t.name, round: m.group ? `${m.roundName}, ${m.group}` : m.roundName,
          opponentId, opponent, goalsFor: gf, goalsAgainst: ga, result, ratingChange: delta,
        });
      };
      record(a, s1, s2, outcome, change, m.player2Id, m.player2Name);
      record(b, s2, s1, 1 - outcome, -change, m.player1Id, m.player1Name);
    }

    const champion = getChampionId(t);
    if (champion) careers.get(champion)?.titles.push({ id: t.id, name: t.name });
  }

  return [...careers.values()]
    .sort((a, b) =>
      Number(b.played > 0) - Number(a.played > 0) || b.rating - a.rating || b.points - a.points || a.name.localeCompare(b.name))
    .map((c, i) => ({ ...c, rank: i + 1 }));
}
