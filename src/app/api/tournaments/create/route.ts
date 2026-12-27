import { NextResponse } from "next/server";
import { getViewer } from "@/lib/session";
import { createTournament } from "@/lib/tournament-store";

export async function POST(request: Request) {
  try {
    const sessionUser = await getViewer();

    if (!sessionUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { name, game, description, maxPlayers, registrationDeadline, startDate, type, matchFormat, rules } = body;

    if (!name || !description || !maxPlayers || !registrationDeadline || !startDate || !type || !matchFormat) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Create the tournament
    const newTournament = await createTournament({
      name,
      game: typeof game === "string" ? game.trim().slice(0, 60) || undefined : undefined,
      description,
      maxPlayers: parseInt(maxPlayers.toString(), 10),
      registrationDeadline,
      startDate,
      type,
      matchFormat,
      rules: rules || "",
      creatorId: sessionUser.id,
    });

    return NextResponse.json({ success: true, tournament: newTournament });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to create tournament" }, { status: 500 });
  }
}
