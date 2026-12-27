import { NextResponse } from "next/server";
import { getViewer } from "@/lib/session";
import { getTournamentById, manageParticipantStatus } from "@/lib/tournament-store";

export async function POST(request: Request) {
  try {
    const sessionUser = await getViewer();

    if (!sessionUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { tournamentId, userId, status } = await request.json();
    if (!tournamentId || !userId || !["pending", "approved", "rejected"].includes(status)) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const t = await getTournamentById(tournamentId);
    if (!t) {
      return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
    }

    // Verify creator or super-admin status
    if (t.creatorId !== sessionUser.id && sessionUser.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updated = await manageParticipantStatus(tournamentId, userId, status);
    return NextResponse.json({ success: true, tournament: updated });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to update participant status" }, { status: 500 });
  }
}
