import { getAllUsers } from "@/lib/auth-store";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import LeaderboardClient from "@/components/LeaderboardClient";

export default function LeaderboardPage() {
  const users = getAllUsers();

  const mappedPlayers = users.map((u) => {
    const wins = u.stats?.wins || 0;
    const draws = u.stats?.draws || 0;
    const losses = u.stats?.losses || 0;
    // Standard eSports ranking logic (3 points for wins, 1 point for draws)
    const points = wins * 3 + draws * 1;
    
    return {
      id: u.id,
      name: u.username,
      avatar: u.username.charAt(0).toUpperCase(),
      points,
      wins,
      draws,
      losses,
      country: u.country || "United States",
      tournamentsWon: 0,
      trend: "same" as const,
    };
  });

  // Sort by points desc, then wins desc, then losses asc
  mappedPlayers.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    return a.losses - b.losses;
  });

  const rankedPlayers = mappedPlayers.map((p, idx) => ({
    ...p,
    rank: idx + 1,
  }));

  return (
    <div className="min-h-screen bg-[var(--background)] text-white flex flex-col">
      <Navbar />

      {/* ── Header ── */}
      <header className="relative py-16 px-6 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.1) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.1) 1px,transparent 1px)", backgroundSize: "40px 40px" }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[300px] bg-[radial-gradient(ellipse,var(--accent-purple)_0%,transparent_70%)] opacity-[0.05]" />
        
        <div className="relative max-w-7xl mx-auto text-center animate-[slide-up_.4s_ease-out]">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-bold tracking-widest uppercase text-[var(--accent-purple)] mb-6">
            🏆 Global Rankings
          </span>
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-4">
            Season 1 <span className="bg-gradient-to-r from-[var(--accent-purple)] to-[var(--accent-cyan)] bg-clip-text text-transparent">Leaderboard</span>
          </h1>
          <p className="text-zinc-400 max-w-2xl mx-auto text-lg">
            The top eFootball competitors globally. Win matches, climb the ranks, and earn your place among the elite.
          </p>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 pb-20">
        <LeaderboardClient players={rankedPlayers} />
      </main>
      
      <Footer />
    </div>
  );
}
