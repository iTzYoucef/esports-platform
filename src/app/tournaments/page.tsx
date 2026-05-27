import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";
import { getAllTournaments } from "@/lib/tournament-store";
import { getSiteSettings } from "@/lib/settings-store";
import TournamentsClient from "@/components/TournamentsClient";

export default function TournamentsPage() {
  const tournaments = getAllTournaments();
  const settings = getSiteSettings();

  const tournamentsClosed = !settings.features.tournamentsEnabled;

  return (
    <div className="min-h-screen bg-[var(--background)] text-white flex flex-col">
      <Navbar />

      {tournamentsClosed ? (
        <main className="flex-1 flex items-center justify-center p-6 text-center">
          <div className="max-w-md w-full p-8 rounded-3xl bg-[var(--surface)] border border-white/[0.04] shadow-2xl space-y-6 relative overflow-hidden">
            <div className="absolute -inset-4 bg-gradient-to-r from-[var(--accent-cyan)]/10 to-[var(--accent-purple)]/10 blur-xl rounded-full opacity-40 -z-10" />
            
            <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-4xl mx-auto">
              🏆
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-extrabold text-white uppercase tracking-tight">Tournaments Offline</h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                The Tournament explorer module is temporarily disabled by the platform administrator.
              </p>
            </div>

            {settings.contactEmail && (
              <div className="pt-2 text-xs text-zinc-500 border-t border-white/5">
                Questions? Email us: <a href={`mailto:${settings.contactEmail}`} className="text-[var(--accent-cyan)] font-bold hover:underline">{settings.contactEmail}</a>
              </div>
            )}
          </div>
        </main>
      ) : (
        <>
          {/* ── Header Section ── */}
          <header className="relative py-20 px-6 overflow-hidden">
            <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.1) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.1) 1px,transparent 1px)", backgroundSize: "40px 40px" }} />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[300px] bg-[radial-gradient(ellipse,var(--accent-cyan)_0%,transparent_70%)] opacity-[0.05]" />
            
            <div className="relative max-w-7xl mx-auto text-center animate-[slide-up_.4s_ease-out]">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-bold tracking-widest uppercase text-[var(--accent-cyan)] mb-6">
                <I d={ic.trophy} s={14} /> Competitive Arena
              </span>
              <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6">
                Active <span className="bg-gradient-to-r from-[var(--accent-cyan)] to-[var(--accent-purple)] bg-clip-text text-transparent">Tournaments</span>
              </h1>
              <p className="text-zinc-400 max-w-2xl mx-auto text-lg">
                Find the perfect competition for your skill level. Join single-elimination cups or prove your consistency in seasonal leagues.
              </p>
            </div>
          </header>

          <TournamentsClient tournaments={tournaments} />
        </>
      )}

      <Footer />
    </div>
  );
}
