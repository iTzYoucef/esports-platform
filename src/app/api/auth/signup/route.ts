import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createUser } from "@/lib/auth-store";
import { signSession } from "@/lib/session";
import { countries } from "@/lib/countries";
import { getSiteSettings } from "@/lib/settings-store";

export async function POST(request: Request) {
  try {
    const settings = getSiteSettings();
    if (!settings.features.registrationsEnabled) {
      return NextResponse.json(
        { error: "New user registrations are temporarily closed by the platform administrator." },
        { status: 403 }
      );
    }

    const { username, email, password, country } = await request.json();

    if (!username || !email || !password || !country) {
      return NextResponse.json(
        { error: "Username, email, password, and country are required" },
        { status: 400 }
      );
    }

    // Basic Validation
    if (username.length < 3) {
      return NextResponse.json(
        { error: "Username must be at least 3 characters long" },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address" },
        { status: 400 }
      );
    }

    if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      return NextResponse.json(
        { error: "Password does not meet the complexity requirements" },
        { status: 400 }
      );
    }

    // Validate country selection
    const countryExists = countries.some(c => c.name.toLowerCase() === country.toLowerCase());
    if (!countryExists) {
      return NextResponse.json(
        { error: "Please select a valid country from the list" },
        { status: 400 }
      );
    }

    // Register User
    const user = await createUser(username, email, password, "user", country);

    // Auto Login after signup
    const sessionToken = await signSession(user);
    const cookieStore = await cookies();
    
    cookieStore.set("session", sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24, // 24 hours
      path: "/",
    });

    return NextResponse.json({ success: true, user });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || "An error occurred during registration" },
      { status: 400 }
    );
  }
}
