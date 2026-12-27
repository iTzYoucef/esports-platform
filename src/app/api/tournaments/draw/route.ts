import { NextResponse } from "next/server";
import { getViewer } from "@/lib/session";
import { getTournamentById, generateTournamentDraw } from "@/lib/tournament-store";

export async function POST(request: Request) {
  try {
    const sessionUser = await getViewer();

    if (!sessionUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { tournamentId, drawType = "random" } = await request.json();
    if (!tournamentId) {
      return NextResponse.json({ error: "Tournament ID is required" }, { status: 400 });
    }

    const t = await getTournamentById(tournamentId);
    if (!t) {
      return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
    }

    // Verify creator or admin
    if (t.creatorId !== sessionUser.id && sessionUser.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updated = await generateTournamentDraw(tournamentId, drawType);
    return NextResponse.json({ success: true, tournament: updated });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to generate draw" }, { status: 500 });
  }
}
