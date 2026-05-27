import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";
import { verifySession } from "@/lib/session";
import { getTournamentById } from "@/lib/tournament-store";
import TournamentManager from "@/components/TournamentManager";

export default async function ManageTournamentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;
  const sessionUser = token ? await verifySession(token) : null;

  if (!sessionUser || (sessionUser.role !== "organizer" && sessionUser.role !== "admin")) {
    redirect("/");
  }

  const tournament = getTournamentById(id);
  if (!tournament) {
    redirect("/organizer");
  }

  // Organizers can only manage their own tournaments (admin can manage all)
  if (sessionUser.role !== "admin" && tournament.creatorId !== sessionUser.id) {
    redirect("/organizer");
  }

  return (
    <div className="min-h-screen bg-[var(--background)] text-white flex flex-col">
      <Navbar />

      {/* ── Header ── */}
      <div className="h-14 flex items-center gap-4 px-6 border-b border-white/[0.04] bg-[var(--surface)]">
        <Link href="/organizer" className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors">
          <I d={ic.back} s={18} />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-sm font-bold truncate">{tournament.name}</h1>
          <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Tournament Management</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full ${
            tournament.status === "registration" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" :
            tournament.status === "active" ? "bg-red-500/10 text-red-400 border border-red-500/20" :
            "bg-zinc-500/10 text-zinc-400 border border-zinc-500/20"
          }`}>
            {tournament.status}
          </span>
        </div>
      </div>

      <main className="flex-1 max-w-7xl mx-auto px-6 py-8 w-full">
        <TournamentManager initialTournament={tournament} />
      </main>

      <Footer />
    </div>
  );
}
