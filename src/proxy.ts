import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySession } from "./lib/session";

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  
  // Define route classification
  const isAdminRoute = path.startsWith("/admin");
  const isOrganizerRoute = path.startsWith("/organizer");
  const isProtectedRoute = path.startsWith("/profile");
  const isAuthRoute = path === "/login" || path === "/signup";

  // Read session cookie
  const sessionToken = request.cookies.get("session")?.value;
  const user = sessionToken ? await verifySession(sessionToken) : null;

  // 1. Admin protection: requires authenticated admin
  if (isAdminRoute) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("redirect", path);
      return NextResponse.redirect(url);
    }
    if (user.role !== "admin") {
      const url = request.nextUrl.clone();
      url.pathname = "/";
      return NextResponse.redirect(url);
    }
  }

  // 2. Organizer protection: requires organizer or admin
  if (isOrganizerRoute) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("redirect", path);
      return NextResponse.redirect(url);
    }
    if (user.role !== "organizer" && user.role !== "admin") {
      const url = request.nextUrl.clone();
      url.pathname = "/";
      return NextResponse.redirect(url);
    }
  }

  // 3. User protection: requires authenticated user
  if (isProtectedRoute) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("redirect", path);
      return NextResponse.redirect(url);
    }
  }

  // 4. Auth pages protection: redirect logged-in users away from login/signup
  if (isAuthRoute && user) {
    const url = request.nextUrl.clone();
    url.pathname = user.role === "admin" ? "/admin" : (user.role === "organizer" ? "/organizer" : "/profile");
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

// Config matcher
export const config = {
  matcher: [
    "/admin/:path*",
    "/admin",
    "/organizer/:path*",
    "/organizer",
    "/profile/:path*",
    "/profile",
    "/login",
    "/signup",
  ],
};
