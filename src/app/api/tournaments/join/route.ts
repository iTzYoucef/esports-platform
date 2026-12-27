import { NextResponse } from "next/server";
import { getViewer } from "@/lib/session";
import { joinTournament } from "@/lib/tournament-store";

export async function POST(request: Request) {
  try {
    const sessionUser = await getViewer();

    if (!sessionUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { tournamentId } = await request.json();
    if (!tournamentId) {
      return NextResponse.json({ error: "Tournament ID is required" }, { status: 400 });
    }

    await joinTournament(tournamentId);
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to join tournament" }, { status: 400 });
  }
}
