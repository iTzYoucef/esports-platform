import { NextResponse } from "next/server";
import { getViewer } from "@/lib/session";
import { storeImage } from "@/lib/images";
import { getSiteSettings, updateSiteSettings } from "@/lib/settings-store";

// GET public settings (e.g. for client components if they need to fetch them dynamically)
export async function GET() {
  try {
    const settings = await getSiteSettings();
    return NextResponse.json({ success: true, settings });
  } catch (e: any) {
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

// POST updates (Super Admin only)
export async function POST(request: Request) {
  try {
    const sessionUser = await getViewer();

    if (!sessionUser || sessionUser.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized. Admin access required." }, { status: 401 });
    }

    const { updates } = await request.json();
    if (!updates) {
      return NextResponse.json({ error: "Updates parameter is required" }, { status: 400 });
    }

    for (const key of ["siteLogo", "favicon", "heroBanner"] as const) {
      if (updates[key] !== undefined) updates[key] = await storeImage(updates[key], sessionUser.id);
    }
    const updated = await updateSiteSettings(updates);
    return NextResponse.json({ success: true, settings: updated });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to update settings" }, { status: 500 });
  }
}
