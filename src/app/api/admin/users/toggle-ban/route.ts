import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/session";
import { toggleUserBan } from "@/lib/auth-store";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("session")?.value;
    const sessionUser = token ? await verifySession(token) : null;

    if (!sessionUser || sessionUser.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { userId } = await request.json();
    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 });
    }

    const updatedUser = toggleUserBan(userId);
    return NextResponse.json({ success: true, user: updatedUser });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to toggle user ban" }, { status: 500 });
  }
}
