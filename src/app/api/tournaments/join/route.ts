import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/session";
import { joinTournament } from "@/lib/tournament-store";
import { addTournamentToUser } from "@/lib/auth-store";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("session")?.value;
    const sessionUser = token ? await verifySession(token) : null;

    if (!sessionUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { tournamentId } = await request.json();
    if (!tournamentId) {
      return NextResponse.json({ error: "Tournament ID is required" }, { status: 400 });
    }

    // Join tournament in pending status
    const t = joinTournament(tournamentId, {
      userId: sessionUser.id,
      username: sessionUser.username,
      status: "pending",
    });

    // Also append the tournament name to user's registered list
    await addTournamentToUser(sessionUser.id, t.name);

    return NextResponse.json({ success: true, tournament: t });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to join tournament" }, { status: 400 });
  }
}
