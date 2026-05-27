import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession, signSession } from "@/lib/session";
import { createTournament } from "@/lib/tournament-store";
import { upgradeToOrganizer } from "@/lib/auth-store";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("session")?.value;
    const sessionUser = token ? await verifySession(token) : null;

    if (!sessionUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { name, description, maxPlayers, registrationDeadline, startDate, type, matchFormat, rules } = body;

    if (!name || !description || !maxPlayers || !registrationDeadline || !startDate || !type || !matchFormat) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Create the tournament
    const newTournament = createTournament({
      name,
      description,
      maxPlayers: parseInt(maxPlayers.toString(), 10),
      registrationDeadline,
      startDate,
      type,
      matchFormat,
      rules: rules || "",
      creatorId: sessionUser.id,
      coverImage: type === "Cup" ? "/images/cup-banner.jpg" : "/images/league-banner.jpg"
    });

    // Automatically upgrade role if currently "user"
    if (sessionUser.role === "user") {
      await upgradeToOrganizer(sessionUser.id);
      
      // Re-sign session cookie to reflect the upgraded role
      const newSessionUser = {
        id: sessionUser.id,
        username: sessionUser.username,
        email: sessionUser.email,
        role: "organizer",
      };
      const sessionToken = await signSession(newSessionUser);
      cookieStore.set("session", sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 24, // 24 hours
        path: "/",
      });
    }

    return NextResponse.json({ success: true, tournament: newTournament });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to create tournament" }, { status: 500 });
  }
}
