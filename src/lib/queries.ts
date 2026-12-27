import { getAllUsers } from "./auth-store";
import { buildCareers, getChampionId, isRealMatch } from "./career";
import { imageUrl } from "./images";
import { getAllTournaments, type Tournament } from "./tournament-store";

export async function getCareers() {
  const [users, tournaments] = await Promise.all([getAllUsers(), getAllTournaments()]);
  return buildCareers(users.filter((u) => u.status !== "Banned"), tournaments);
}

export type TournamentSummary = {
  id: string;
  name: string;
  game: string | null;
  description: string;
  type: Tournament["type"];
  matchFormat: string;
  phase: "open" | "closed" | "live" | "finished";
  startDate: string;
  registrationDeadline: string;
  taken: number;
  maxPlayers: number;
  cover: string | null;
  champion: string | null;
};

/** True from midnight in Algeria after the deadline day, the same rule the database applies on entry. */
export function deadlinePassed(t: Pick<Tournament, "registrationDeadline">): boolean {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Algiers" });
  return /^\d{4}-\d{2}-\d{2}$/.test(t.registrationDeadline) && today > t.registrationDeadline;
}

export function summarize(t: Tournament): TournamentSummary {
  const championId = getChampionId(t);
  const taken = t.participants.filter((p) => p.status !== "rejected").length;
  const phase =
    championId || t.status === "completed" ? "finished"
    : t.status === "active" ? "live"
    : deadlinePassed(t) || t.participants.length >= t.maxPlayers ? "closed"
    : "open";
  return {
    id: t.id, name: t.name, game: t.game ?? null, description: t.description, type: t.type, matchFormat: t.matchFormat, phase,
    startDate: t.startDate, registrationDeadline: t.registrationDeadline, taken, maxPlayers: t.maxPlayers,
    cover: imageUrl(t.coverImage),
    champion: championId ? t.participants.find((p) => p.userId === championId)?.username ?? null : null,
  };
}

const PHASE_ORDER = { open: 0, live: 1, closed: 2, finished: 3 };
export async function getSummaries(): Promise<TournamentSummary[]> {
  return (await getAllTournaments())
    .map(summarize)
    .sort((a, b) => PHASE_ORDER[a.phase] - PHASE_ORDER[b.phase] || a.startDate.localeCompare(b.startDate));
}

export type MatchRow = {
  id: string;
  tournamentId: string;
  tournament: string;
  round: string;
  played: boolean;
  home: { id: string; name: string; score?: number; won: boolean };
  away: { id: string; name: string; score?: number; won: boolean };
};

/** Fixtures in playing order; results with the latest round first. */
export async function getMatchRows(): Promise<{ fixtures: MatchRow[]; results: MatchRow[] }> {
  const all = (await getAllTournaments())
    .toSorted((a, b) => a.startDate.localeCompare(b.startDate))
    .flatMap((t) =>
      (t.matches || [])
        .filter(isRealMatch)
        .sort((a, b) => a.round - b.round || a.matchIndex - b.matchIndex)
        .map((m): MatchRow => ({
          id: m.id, tournamentId: t.id, tournament: t.name,
          round: m.group ? `${m.roundName}, ${m.group}` : m.roundName,
          played: m.status === "played",
          home: { id: m.player1Id, name: m.player1Name, score: m.player1Score, won: m.winnerId === m.player1Id },
          away: { id: m.player2Id, name: m.player2Name, score: m.player2Score, won: m.winnerId === m.player2Id },
        }))
    );
  return { fixtures: all.filter((m) => !m.played), results: all.filter((m) => m.played).reverse() };
}

export type Spotlight = { match: MatchRow; final: boolean; left: number };

/** The match to put on the big stage: a final if one is waiting, otherwise the next fixture of a tournament being played. */
export async function getSpotlight(): Promise<Spotlight | null> {
  const { fixtures } = await getMatchRows();
  if (fixtures.length === 0) return null;
  const match = fixtures.find((m) => m.round === "Final") ?? fixtures[0];
  return { match, final: match.round === "Final", left: fixtures.filter((m) => m.tournamentId === match.tournamentId).length };
}
