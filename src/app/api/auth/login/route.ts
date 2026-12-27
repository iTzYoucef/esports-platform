import { NextResponse } from "next/server";
import { authMessage } from "@/lib/auth-errors";
import { db } from "@/lib/supabase";

export async function POST(request: Request) {
  const { email, password } = await request.json().catch(() => ({}));
  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
  }

  const client = await db();
  const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
  if (error) {
    return NextResponse.json({ error: authMessage(error), needsCode: error.code === "email_not_confirmed" }, { status: 401 });
  }

  const { data: profile } = await client.from("profiles").select("role, status").eq("id", data.user.id).maybeSingle();
  if (profile?.status !== "Active") {
    await client.auth.signOut({ scope: "local" });
    return NextResponse.json({ error: "This account is suspended. Contact support if you think that is a mistake." }, { status: 403 });
  }
  return NextResponse.json({ role: profile.role });
}
