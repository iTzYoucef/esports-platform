import { NextResponse } from "next/server";
import { getViewer } from "@/lib/session";
import { toggleUserBan } from "@/lib/auth-store";

export async function POST(request: Request) {
  try {
    const sessionUser = await getViewer();

    if (!sessionUser || sessionUser.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { userId } = await request.json();
    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 });
    }

    const status = await toggleUserBan(userId);
    return NextResponse.json({ success: true, status });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to toggle user ban" }, { status: 500 });
  }
}
