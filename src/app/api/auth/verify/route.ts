import { NextResponse } from "next/server";
import { authMessage } from "@/lib/auth-errors";
import { db } from "@/lib/supabase";

export async function POST(request: Request) {
  const { email, code } = await request.json().catch(() => ({}));
  const token = String(code ?? "").replace(/\s/g, "");
  if (typeof email !== "string" || !/^\d{6,10}$/.test(token)) {
    return NextResponse.json({ error: "Enter the code from the email." }, { status: 400 });
  }
  const { error } = await (await db()).auth.verifyOtp({ email: email.trim(), token, type: "email" });
  if (error) return NextResponse.json({ error: authMessage(error) }, { status: 400 });
  return NextResponse.json({ success: true });
}
