import { NextResponse } from "next/server";
import { getViewer } from "@/lib/session";
import { storeImage } from "@/lib/images";
import { getTournamentById, updateTournament } from "@/lib/tournament-store";

export async function POST(request: Request) {
  try {
    const sessionUser = await getViewer();

    if (!sessionUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { tournamentId, updates } = body;

    if (!tournamentId || !updates) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const t = await getTournamentById(tournamentId);
    if (!t) {
      return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
    }

    // Verify creator or admin status
    if (t.creatorId !== sessionUser.id && sessionUser.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const changes: Parameters<typeof updateTournament>[1] = {};
    if (typeof updates.rules === "string") changes.rules = updates.rules;
    if (["registration", "active", "completed"].includes(updates.status)) changes.status = updates.status;
    if (updates.coverImage !== undefined) changes.coverImage = await storeImage(updates.coverImage, sessionUser.id);
    if (updates.branding) {
      const { primaryColor, accentColor, titleStyle, sponsorLogos = [] } = updates.branding;
      changes.branding = {
        primaryColor, accentColor, titleStyle,
        sponsorLogos: await Promise.all(sponsorLogos.map((logo: unknown) => storeImage(logo, sessionUser.id))),
      };
    }

    const updated = await updateTournament(tournamentId, changes);
    return NextResponse.json({ success: true, tournament: updated });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to update tournament" }, { status: 500 });
  }
}
