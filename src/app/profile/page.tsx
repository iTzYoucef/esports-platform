import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";
import { verifySession } from "@/lib/session";
import { getUserById } from "@/lib/auth-store";
import { getCountryFlag } from "@/lib/countries";

export default async function ProfilePage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;
  const sessionUser = token ? await verifySession(token) : null;

  if (!sessionUser) {
    redirect("/login");
  }

  const user = await getUserById(sessionUser.id);
  if (!user) {
    redirect("/login");
  }

  const stats = user.stats || { matchesPlayed: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 };
  const matchesPlayed = stats.matchesPlayed || 0;
  const wins = stats.wins || 0;
  const draws = stats.draws || 0;
  const losses = stats.losses || 0;
  const winRate = matchesPlayed > 0 ? Math.round((wins / matchesPlayed) * 100) : 0;
  
  const countryFlag = getCountryFlag(user.country);
  const avatar = user.username.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-[var(--background)] text-white flex flex-col">
      <Navbar />

      {/* ── Profile Header Banner ── */}
      <header className="relative">
        <div className="h-48 md:h-64 w-full bg-gradient-to-r from-[var(--accent-purple)]/20 to-[var(--accent-cyan)]/20 relative overflow-hidden">
          <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.2) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.2) 1px,transparent 1px)", backgroundSize: "20px 20px" }} />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--background)] to-transparent" />
        </div>

        <div className="max-w-7xl mx-auto px-6 relative -mt-20 md:-mt-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            
            <div className="flex flex-col md:flex-row md:items-end gap-6">
              <div className="relative inline-block animate-[slide-up_.3s_ease-out]">
                <div className="w-32 h-32 md:w-40 md:h-40 rounded-2xl bg-gradient-to-br from-[var(--accent-cyan)] to-[var(--accent-purple)] p-1.5 shadow-2xl shadow-cyan-500/20">
                  <div className="w-full h-full rounded-xl bg-[var(--surface)] flex items-center justify-center text-5xl md:text-6xl font-black">{avatar}</div>
                </div>
                <div className="absolute -bottom-3 -right-3 px-3 py-1.5 rounded-lg bg-zinc-800 text-white font-black text-xs border-2 border-[var(--background)] shadow-lg flex items-center gap-1.5">
                  <span className="text-sm">{countryFlag}</span>
                  <span className="font-semibold text-zinc-300">{user.country}</span>
                </div>
              </div>

              <div className="pb-2 animate-[slide-up_.4s_ease-out]">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-2 flex items-center gap-3">
                  {user.username}
                  {user.role === "admin" && (
                    <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/30">Admin</span>
                  )}
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-400">
                  <span className="flex items-center gap-1.5"><I d={ic.mail} s={16} /> {user.email}</span>
                  <span className="flex items-center gap-1.5"><I d={ic.calendar} s={16} /> Joined {user.createdAt}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pb-2 animate-[slide-up_.5s_ease-out]">
              <span className="px-4 py-2 rounded-xl bg-white/[0.02] border border-white/5 text-xs text-zinc-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Active Session
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* ── Main Content Grid ── */}
      <main className="flex-1 max-w-7xl mx-auto px-6 py-12 w-full">
        <div className="grid lg:grid-cols-3 gap-8">
          
          <div className="lg:col-span-1 space-y-8 animate-[slide-up_.5s_ease-out]">
            {/* Stats Dashboard */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-[var(--surface)] border border-white/[0.04]">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-cyan)] mb-2"><I d={ic.target} s={14} /> Played</span>
                <p className="text-2xl font-extrabold font-mono">{matchesPlayed}</p>
              </div>
              <div className="p-5 rounded-2xl bg-[var(--surface)] border border-white/[0.04]">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2"><I d={ic.shield} s={14} /> Win Rate</span>
                <p className="text-2xl font-extrabold font-mono">{winRate}%</p>
              </div>
              <div className="p-5 rounded-2xl bg-[var(--surface)] border border-white/[0.04]">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2"><I d={ic.users} s={14} /> Wins / Draws</span>
                <p className="text-2xl font-extrabold font-mono">{wins} <span className="text-xs text-zinc-500">/ {draws}</span></p>
              </div>
              <div className="p-5 rounded-2xl bg-[var(--surface)] border border-white/[0.04]">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-red-400 mb-2"><I d={ic.x} s={14} /> Losses</span>
                <p className="text-2xl font-extrabold font-mono">{losses}</p>
              </div>
            </div>

            {/* Match Record Progress */}
            <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04]">
              <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-500 mb-6">Match Record</h3>
              
              {matchesPlayed > 0 ? (
                <>
                  <div className="flex w-full h-3 rounded-full overflow-hidden bg-white/5 mb-4">
                    <div className="bg-emerald-500 transition-all duration-1000" style={{ width: `${(wins / matchesPlayed) * 100}%` }} />
                    <div className="bg-zinc-500 transition-all duration-1000" style={{ width: `${(draws / matchesPlayed) * 100}%` }} />
                    <div className="bg-red-500 transition-all duration-1000" style={{ width: `${(losses / matchesPlayed) * 100}%` }} />
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2 text-center mb-6">
                    <div className="p-2 rounded-lg bg-emerald-500/10"><p className="text-emerald-400 font-bold">{wins}</p><p className="text-[10px] text-zinc-500 uppercase">Wins</p></div>
                    <div className="p-2 rounded-lg bg-zinc-500/10"><p className="text-zinc-400 font-bold">{draws}</p><p className="text-[10px] text-zinc-500 uppercase">Draws</p></div>
                    <div className="p-2 rounded-lg bg-red-500/10"><p className="text-red-400 font-bold">{losses}</p><p className="text-[10px] text-zinc-500 uppercase">Losses</p></div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-white/[0.04] text-sm">
                    <span className="text-zinc-400">Goals For / Against</span>
                    <span className="font-mono font-bold">
                      <span className="text-emerald-400">{stats.goalsFor || 0}</span> 
                      <span className="text-zinc-600"> / </span> 
                      <span className="text-red-400">{stats.goalsAgainst || 0}</span>
                    </span>
                  </div>
                </>
              ) : (
                <div className="text-center py-6 text-zinc-500 text-xs">
                  No stats available yet. Complete a match to see record progress.
                </div>
              )}
            </div>

          </div>

          <div className="lg:col-span-2 space-y-8">
            {/* Active Tournaments */}
            <section className="animate-[slide-up_.6s_ease-out]">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><I d={ic.trophy} c="text-[var(--accent-purple)]" /> Active Tournaments</h2>
              
              {user.tournaments && user.tournaments.length > 0 ? (
                <div className="grid sm:grid-cols-2 gap-4">
                  {user.tournaments.map((tName, i) => (
                    <div key={i} className="p-5 rounded-2xl bg-[var(--surface)] border border-white/[0.04] hover:border-[var(--accent-cyan)]/40 transition-colors group">
                      <div className="flex items-start justify-between mb-3">
                        <span className="px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[var(--accent-purple)]/20 text-[var(--accent-purple)] border border-[var(--accent-purple)]/20">
                          Registered
                        </span>
                      </div>
                      <h3 className="font-bold mb-1 text-white group-hover:text-[var(--accent-cyan)] transition-colors">{tName}</h3>
                      <p className="text-xs text-zinc-400 flex items-center gap-1.5"><I d={ic.chart} s={12} /> Arena Competitor</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-zinc-500 border border-white/[0.04] bg-white/[0.01] rounded-2xl">
                  <I d={ic.trophy} s={24} c="mx-auto mb-3 text-zinc-600" />
                  <p className="text-sm font-medium">No tournaments joined yet</p>
                  <p className="text-xs text-zinc-600 mt-1">Visit the tournaments page to find and register for cup and league matches.</p>
                  <Link href="/tournaments" className="inline-block mt-4 text-xs font-semibold px-4 py-2 rounded-lg bg-[var(--accent-cyan)] text-black hover:scale-105 transition-all">
                    Browse Tournaments
                  </Link>
                </div>
              )}
            </section>

            {/* Match History */}
            <section className="animate-[slide-up_.7s_ease-out]">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><I d={ic.clock} c="text-[var(--accent-cyan)]" /> Recent Matches</h2>
              
              {user.recentMatches && user.recentMatches.length > 0 ? (
                <div className="rounded-2xl bg-[var(--surface)] border border-white/[0.04] overflow-hidden">
                  <div className="flex flex-col divide-y divide-white/[0.04]">
                    {user.recentMatches.map((m) => (
                      <div key={m.id} className="flex items-center p-4 hover:bg-white/[0.02] transition-colors gap-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold shrink-0 ${m.result === "W" ? "bg-emerald-500/10 text-emerald-400" : m.result === "D" ? "bg-zinc-500/10 text-zinc-400" : "bg-red-500/10 text-red-400"}`}>
                          {m.result}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs text-zinc-500">vs</span>
                            <div className="w-4 h-4 rounded-full bg-white/10 flex items-center justify-center text-[8px] font-bold shrink-0">{m.opponentAvatar || m.opponent.charAt(0)}</div>
                            <span className="text-sm font-bold truncate">{m.opponent}</span>
                          </div>
                          <p className="text-xs text-zinc-500 truncate">{m.tournament}</p>
                        </div>

                        <div className="font-mono font-extrabold text-lg px-4 tracking-widest text-center min-w-[80px]">
                          {m.score}
                        </div>

                        <div className="hidden sm:block text-xs text-zinc-500 w-24 text-right">
                          {m.date}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center text-zinc-500 border border-white/[0.04] bg-white/[0.01] rounded-2xl">
                  <I d={ic.calendar} s={24} c="mx-auto mb-3 text-zinc-600" />
                  <p className="text-sm font-medium">No matches played yet</p>
                  <p className="text-xs text-zinc-600 mt-1">Your recent competitive history will appear here once you play matches.</p>
                </div>
              )}
            </section>
          </div>

        </div>
      </main>

      <Footer />
    </div>
  );
}
