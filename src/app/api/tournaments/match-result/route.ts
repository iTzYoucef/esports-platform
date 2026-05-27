import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/session";
import { getTournamentById, reportMatchResult } from "@/lib/tournament-store";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("session")?.value;
    const sessionUser = token ? await verifySession(token) : null;

    if (!sessionUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { tournamentId, matchId, score1, score2, winnerId } = await request.json();
    if (!tournamentId || !matchId || score1 === undefined || score2 === undefined || !winnerId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const t = getTournamentById(tournamentId);
    if (!t) {
      return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
    }

    // Verify creator or admin
    if (t.creatorId !== sessionUser.id && sessionUser.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updated = reportMatchResult(tournamentId, matchId, Number(score1), Number(score2), winnerId);
    return NextResponse.json({ success: true, tournament: updated });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to submit score" }, { status: 500 });
  }
}
