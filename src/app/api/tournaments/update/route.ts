import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/session";
import { getTournamentById, updateTournament } from "@/lib/tournament-store";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("session")?.value;
    const sessionUser = token ? await verifySession(token) : null;

    if (!sessionUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { tournamentId, updates } = body;

    if (!tournamentId || !updates) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const t = getTournamentById(tournamentId);
    if (!t) {
      return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
    }

    // Verify creator or admin status
    if (t.creatorId !== sessionUser.id && sessionUser.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updated = updateTournament(tournamentId, updates);
    return NextResponse.json({ success: true, tournament: updated });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to update tournament" }, { status: 500 });
  }
}
