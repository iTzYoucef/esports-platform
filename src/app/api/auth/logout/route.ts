import { NextResponse } from "next/server";
import { db } from "@/lib/supabase";

export async function POST() {
  await (await db()).auth.signOut({ scope: "local" });
  return NextResponse.json({ success: true });
}
