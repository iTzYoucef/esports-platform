import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import OrganizerDashboardContent from "@/components/OrganizerDashboardContent";
import { verifySession } from "@/lib/session";
import { getAllTournaments } from "@/lib/tournament-store";

export default async function OrganizerDashboard() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;
  const sessionUser = token ? await verifySession(token) : null;

  if (!sessionUser || (sessionUser.role !== "organizer" && sessionUser.role !== "admin")) {
    redirect("/");
  }

  // Fetch only tournaments owned by this organizer (or all if super admin)
  const allTournaments = getAllTournaments();
  const organizerTournaments = sessionUser.role === "admin" 
    ? allTournaments 
    : allTournaments.filter((t) => t.creatorId === sessionUser.id);

  return (
    <div className="min-h-screen bg-[var(--background)] text-white flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-6 py-12 w-full">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Organizer Dashboard</h1>
            <p className="text-zinc-400 mt-1">Host tournaments, manage players registration, and oversee match rules.</p>
          </div>
        </div>

        <OrganizerDashboardContent 
          initialTournaments={organizerTournaments} 
          userId={sessionUser.id} 
          userRole={sessionUser.role}
        />
      </main>

      <Footer />
    </div>
  );
}
