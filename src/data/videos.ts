import type { TournamentType } from "@/lib/tournament-store";

/**
 * Every video loop on the site is listed here.
 *
 * To add or swap one:
 *   1. node scripts/make-loop.mjs <downloaded.mp4> <id>
 *      writes public/videos/<id>.webm, <id>.mp4 and <id>.jpg
 *   2. set that id below to clip("<id>")
 *
 * null means "not made yet": the section shows its still version instead.
 * The prompts used to generate the clips are in scripts/video-prompts.md.
 */
export type Clip = { webm: string; mp4: string; poster: string };

const clip = (id: string): Clip => ({
  webm: `/videos/${id}.webm`,
  mp4: `/videos/${id}.mp4`,
  poster: `/videos/${id}.jpg`,
});
void clip; // Unused until the first clip is switched on.

/** Behind the headline on the home page. */
export const heroClip: Clip | null = null;

/** Behind the match being played now. */
export const finalsClip: Clip | null = null;

/** Tournament cards, by format. */
const byType: Record<TournamentType, Clip | null> = {
  "Cup": null,
  "League": null,
  "Group Stage + Knockout": null,
};

/** One tournament's own clip, by tournament id. Wins over the game's and the format's. */
const byTournament: Record<string, Clip> = {};

/** One game's clip, by the name used on its tournaments, e.g. "Valorant": clip("valorant"). */
const byGame: Record<string, Clip> = {};

export function tournamentClip(t: { id: string; type: TournamentType; game?: string | null }): Clip | null {
  return byTournament[t.id] ?? byGame[t.game ?? ""] ?? byType[t.type] ?? null;
}
