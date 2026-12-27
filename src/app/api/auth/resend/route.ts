import { NextResponse } from "next/server";
import { authMessage } from "@/lib/auth-errors";
import { db } from "@/lib/supabase";

export async function POST(request: Request) {
  const { email } = await request.json().catch(() => ({}));
  if (typeof email !== "string" || !email) return NextResponse.json({ error: "Email is required" }, { status: 400 });
  const { error } = await (await db()).auth.resend({ type: "signup", email: email.trim() });
  if (error) return NextResponse.json({ error: authMessage(error) }, { status: error.status ?? 400 });
  return NextResponse.json({ success: true });
}
