"use client";
import { useState } from "react";
import Link from "next/link";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";
import { Tournament } from "@/lib/tournament-store";

interface Props {
  tournaments: Tournament[];
}

function getStatusLabel(status: string) {
  if (status === "registration") return "Registration";
  if (status === "active") return "Live";
  if (status === "completed") return "Completed";
  return status;
}

export default function TournamentsClient({ tournaments }: Props) {
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");

  const filteredTournaments = tournaments.filter(t => {
    const statusLabel = getStatusLabel(t.status);
    if (filter !== "All" && statusLabel !== filter) return false;
    if (search && !t.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <>
      {/* ── Filters & Search ── */}
      <section className="px-6 py-4 sticky top-16 z-30 bg-[var(--background)]/90 backdrop-blur-md border-b border-white/[0.04]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0 hide-scrollbar">
            {["All", "Registration", "Live", "Completed"].map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${filter === f ? "bg-white text-black" : "bg-white/[0.04] text-zinc-400 hover:bg-white/[0.08] hover:text-white border border-white/[0.04]"}`}>
                {f}
              </button>
            ))}
          </div>
          
          <div className="relative w-full sm:w-72 flex-shrink-0">
            <I d={ic.search} s={16} c="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
            <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tournaments..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[var(--surface)] border border-white/[0.06] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[var(--accent-cyan)]/40 focus:ring-1 focus:ring-[var(--accent-cyan)]/20 transition-all" />
          </div>
        </div>
      </section>

      {/* ── Tournament Grid ── */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-12">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTournaments.map((t, i) => {
            const statusLabel = getStatusLabel(t.status);
            const totalRegistered = t.participants.length;

            // Branding extracts
            const primary = t.branding?.primaryColor || (t.type === "Cup" ? "#a855f7" : "#06b6d4");
            const accent = t.branding?.accentColor || (t.type === "Cup" ? "#c084fc" : "#38bdf8");
            const cover = t.coverImage || "/images/cup-banner.jpg";

            return (
              <div 
                key={t.id} 
                className="group flex flex-col rounded-2xl bg-[var(--surface)] border border-white/[0.04] overflow-hidden hover:border-white/10 hover:shadow-2xl hover:shadow-cyan-500/5 transition-all duration-300 animate-[slide-up_.4s_ease-out]" 
                style={{ 
                  animationDelay: `${i * 0.05}s`, 
                  animationFillMode: "both",
                  ["--accent-cyan" as any]: primary,
                  ["--accent-purple" as any]: accent,
                }}
              >
                {/* Card Header with type & status badges */}
                <div 
                  className="relative h-32 bg-cover bg-center overflow-hidden"
                  style={{ backgroundImage: `url(${cover})` }}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-[var(--surface)] via-black/45 to-black/20" />
                  <div 
                    className="absolute bottom-0 left-0 w-full h-1" 
                    style={{
                      background: `linear-gradient(to right, ${primary}, ${accent})`
                    }}
                  />

                  <div className="absolute top-4 left-4 z-20 flex gap-2">
                    <span 
                      className="px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider text-black shadow-lg"
                      style={{
                        background: `linear-gradient(to right, ${primary}, ${accent})`
                      }}
                    >
                      {t.type}
                    </span>
                    <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-black/60 backdrop-blur-md text-white border border-white/10">
                      {t.matchFormat}
                    </span>
                  </div>
                  
                  <div className="absolute top-4 right-4 z-20">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold backdrop-blur-md border ${
                      statusLabel === "Live" ? "bg-red-500/20 text-red-400 border-red-500/30 animate-pulse" : 
                      statusLabel === "Registration" ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" : 
                      "bg-zinc-500/20 text-zinc-400 border-zinc-500/30"
                    }`}>
                      {statusLabel === "Live" && <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500 mr-1.5" />}
                      {statusLabel}
                    </span>
                  </div>

                  <div className="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between">
                    <span className="text-3xl">{t.type === "Cup" ? "🏆" : "⚽"}</span>
                    {t.branding?.sponsorLogos && t.branding.sponsorLogos.length > 0 && (
                      <div className="flex gap-1.5 bg-black/50 p-1 rounded-lg backdrop-blur-sm">
                        {t.branding.sponsorLogos.slice(0, 3).map((logo, idx) => (
                          <div key={idx} className="w-5 h-5 rounded bg-white/10 p-0.5 flex items-center justify-center">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={logo} alt="sponsor badge" className="max-w-full max-h-full object-contain" />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-6 flex flex-col flex-1">
                  <h3 className="text-xl font-bold mb-2 line-clamp-1 group-hover:text-[var(--accent-cyan)] transition-colors">{t.name}</h3>
                  <p className="text-xs text-zinc-500 line-clamp-2 mb-4">{t.description}</p>
                  
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="flex flex-col gap-1">
                      <span className="text-xs text-zinc-500 flex items-center gap-1.5"><I d={ic.calendar} s={14} /> Start Date</span>
                      <span className="text-sm font-medium">{t.startDate}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-xs text-zinc-500 flex items-center gap-1.5"><I d={ic.clock} s={14} /> Deadline</span>
                      <span className="text-sm font-medium">{t.registrationDeadline}</span>
                    </div>
                  </div>

                  <div className="mb-6">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="text-zinc-400 flex items-center gap-1.5"><I d={ic.users} s={14} /> Players</span>
                      <span className="font-medium text-white">{totalRegistered} <span className="text-zinc-500">/ {t.maxPlayers}</span></span>
                    </div>
                    <div className="h-1.5 w-full bg-white/[0.06] rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full" 
                        style={{ 
                          width: `${(totalRegistered / t.maxPlayers) * 100}%`,
                          background: `linear-gradient(to right, ${primary}, ${accent})`
                        }} 
                      />
                    </div>
                  </div>

                  <div className="mt-auto pt-4 border-t border-white/[0.04]">
                    {statusLabel === "Registration" ? (
                      <Link href={`/tournaments/${t.id}`} className="flex w-full py-3 rounded-xl font-semibold text-sm bg-white/5 hover:bg-white/10 text-white border border-white/10 transition-all group-hover:bg-white group-hover:text-black group-hover:border-transparent items-center justify-center gap-2">
                        Join Tournament <I d={ic.arrowRight} s={16} c="opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                      </Link>
                    ) : statusLabel === "Live" ? (
                      <Link href={`/tournaments/${t.id}`} className="flex w-full py-3 rounded-xl font-semibold text-sm bg-white/5 hover:bg-white/10 text-white border border-white/10 transition-all items-center justify-center gap-2">
                        View Bracket
                      </Link>
                    ) : (
                      <Link href={`/tournaments/${t.id}`} className="flex w-full py-3 rounded-xl font-semibold text-sm bg-transparent text-zinc-500 border border-transparent hover:text-white transition-colors items-center justify-center">
                        View Details
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {filteredTournaments.length === 0 && (
            <div className="col-span-full py-20 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-white/[0.02] border border-white/[0.04] flex items-center justify-center mb-4">
                <I d={ic.search} s={24} c="text-zinc-600" />
              </div>
              <h3 className="text-lg font-bold mb-2">No tournaments found</h3>
              <p className="text-zinc-500 text-sm">We couldn&apos;t find any tournaments matching your current filters.</p>
              <button onClick={() => {setFilter("All"); setSearch("");}} className="mt-6 text-[var(--accent-cyan)] text-sm font-medium hover:underline">
                Clear all filters
              </button>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
