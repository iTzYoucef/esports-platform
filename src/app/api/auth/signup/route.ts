import { NextResponse } from "next/server";
import { authMessage } from "@/lib/auth-errors";
import { countries } from "@/lib/countries";
import { getSiteSettings } from "@/lib/settings-store";
import { db } from "@/lib/supabase";

const refuse = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Creates the account and emails a code. The profile appears once the code is entered. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const [username, email, password, country] = [body.username, body.email, body.password, body.country].map((v) => (typeof v === "string" ? v : ""));
  const name = username.trim();

  if (!(await getSiteSettings()).features.registrationsEnabled) return refuse("New accounts are closed for now.", 403);
  if (name.length < 3 || name.length > 24) return refuse("Choose a username of 3 to 24 characters.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return refuse("Enter a valid email address.");
  if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    return refuse("The password needs 8 characters, a capital letter and a number.");
  }
  if (!countries.some((c) => c.name === country)) return refuse("Choose a country from the list.");

  const client = await db();
  const { data: free, error: nameError } = await client.rpc("username_available", { name });
  if (nameError) return refuse("Something went wrong. Try again in a moment.", 500);
  if (!free) return refuse("That username is taken.");

  const { data, error } = await client.auth.signUp({ email: email.trim(), password, options: { data: { username: name, country } } });
  if (error) return refuse(authMessage(error), error.status ?? 400);
  // A confirmed address gets a look-alike answer without identities, and no email.
  if (data.user?.identities?.length === 0) return refuse("This email already has an account. Log in instead.");
  return NextResponse.json({ needsCode: !data.session });
}
