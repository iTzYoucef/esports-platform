import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";
import { getTournamentById } from "@/lib/tournament-store";
import TournamentDetailClient from "@/components/TournamentDetailClient";
import TournamentProgress from "@/components/TournamentProgress";

export default async function TournamentDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tournament = getTournamentById(id);

  if (!tournament) {
    notFound();
  }

  // Branding extracts
  const branding = tournament.branding || {};
  const primaryColor = branding.primaryColor || "#00f0ff";
  const accentColor = branding.accentColor || "#9d4edd";
  const titleStyle = branding.titleStyle || "standard";
  const coverImage = tournament.coverImage || "/images/cup-banner.jpg";
  const sponsorLogos = branding.sponsorLogos || [];

  const gradient = tournament.type === "Cup" ? "from-[var(--accent-purple)] to-[#c084fc]" : "from-[var(--accent-cyan)] to-[#38bdf8]";
  const statusLabel = tournament.status === "registration" ? "Registration" : tournament.status === "active" ? "Live" : "Completed";
  const rulesLines = tournament.rules ? tournament.rules.split("\n").filter(Boolean) : [];

  return (
    <div 
      className="min-h-screen bg-[var(--background)] text-white flex flex-col"
      style={{
        ["--accent-cyan" as any]: primaryColor,
        ["--accent-purple" as any]: accentColor,
      }}
    >
      <Navbar />

      {/* ── Minimal Header ── */}
      <div className="h-14 flex items-center gap-4 px-6 border-b border-white/[0.04] bg-[var(--surface)]">
        <Link href="/tournaments" className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors">
          <I d={ic.back} s={18} />
        </Link>
        <span className="text-sm font-medium text-zinc-400">Back to Tournaments</span>
      </div>

      <div className="flex-1">
        {/* ── Hero Banner ── */}
        <div 
          className="relative h-[260px] md:h-[340px] w-full overflow-hidden bg-cover bg-center animate-[slide-up_.3s_ease-out]"
          style={{ backgroundImage: `url(${coverImage})` }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--background)] via-[var(--background)]/85 to-black/20" />
          
          <div className="absolute inset-0 flex flex-col justify-end">
            <div className="max-w-7xl mx-auto px-6 pb-10 w-full">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                
                <div>
                  <div className="flex flex-wrap gap-2 mb-4">
                    <span 
                      className="px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider text-black shadow-lg"
                      style={{
                        background: `linear-gradient(to right, ${primaryColor}, ${accentColor})`
                      }}
                    >
                      {tournament.type}
                    </span>
                    <span className="px-3 py-1 rounded-md text-xs font-medium bg-black/60 backdrop-blur-md text-white border border-white/10">
                      {tournament.matchFormat}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-md border flex items-center gap-1.5 ${
                      statusLabel === "Live" ? "bg-red-500/20 text-red-400 border-red-500/30" :
                      statusLabel === "Registration" ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" :
                      "bg-zinc-500/20 text-zinc-400 border-zinc-500/30"
                    }`}>
                      {statusLabel === "Registration" && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />}
                      {statusLabel}
                    </span>
                  </div>
                  
                  <h1 
                    className={`text-4xl md:text-5xl font-extrabold tracking-tight mb-2 ${
                      titleStyle === "neon" ? "font-black" :
                      titleStyle === "metallic" ? "bg-gradient-to-r from-zinc-200 via-zinc-400 to-zinc-200 bg-clip-text text-transparent" :
                      titleStyle === "cyberpunk" ? "tracking-widest uppercase italic bg-gradient-to-r from-amber-400 via-red-500 to-[var(--accent-purple)] bg-clip-text text-transparent" :
                      ""
                    }`}
                    style={titleStyle === "neon" ? { textShadow: `0 0 8px ${primaryColor}, 0 0 20px ${accentColor}` } : undefined}
                  >
                    {tournament.name}
                  </h1>
                  <p className="text-zinc-400 flex items-center gap-4 text-sm md:text-base">
                    <span className="flex items-center gap-1.5 text-zinc-300 font-medium"><I d={ic.calendar} s={16} /> Starts {tournament.startDate}</span>
                    <span className="flex items-center gap-1.5 text-zinc-300 font-medium"><I d={ic.users} s={16} /> {tournament.participants.length} / {tournament.maxPlayers} Players</span>
                  </p>
                </div>

                <div className="hidden md:block w-72">
                  <TournamentDetailClient tournamentId={tournament.id} status={tournament.status} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Main Content ── */}
        <main className="max-w-7xl mx-auto px-6 py-10 w-full">
          <div className="grid lg:grid-cols-3 gap-8">
            
            <div className="lg:col-span-2 space-y-8 animate-[slide-up_.4s_ease-out]">
              {/* About */}
              <section>
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2" style={{ color: primaryColor }}><I d={ic.info} /> About</h2>
                <p className="text-zinc-400 leading-relaxed text-sm md:text-base">{tournament.description}</p>
              </section>

              {/* Tournament Brackets / Standings / Fixtures Progress */}
              <section className="py-4 border-t border-white/[0.04] border-b border-white/[0.04]">
                <TournamentProgress tournament={tournament} />
              </section>
              
              {/* Info Cards */}
              <section className="grid sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-[var(--surface)] border border-white/[0.04] shadow-md">
                  <span className="text-xs text-zinc-500 uppercase tracking-widest font-bold">Registration Closes</span>
                  <p className="text-lg font-semibold mt-1 font-mono text-zinc-200">{tournament.registrationDeadline}</p>
                </div>
                <div className="p-5 rounded-2xl bg-[var(--surface)] border border-white/[0.04] shadow-md">
                  <span className="text-xs text-zinc-500 uppercase tracking-widest font-bold">Match Format</span>
                  <p className="text-lg font-semibold mt-1 flex items-center gap-2 text-zinc-200"><I d={ic.pad} s={18} /> {tournament.matchFormat}</p>
                </div>
              </section>

              {/* Rules */}
              {rulesLines.length > 0 && (
                <section>
                  <h2 className="text-xl font-bold mb-4 flex items-center gap-2" style={{ color: accentColor }}><I d={ic.shield} /> Official Rules</h2>
                  <ul className="space-y-3">
                    {rulesLines.map((rule, idx) => (
                      <li key={idx} className="flex gap-3 text-sm md:text-base text-zinc-300 bg-[var(--surface)] p-4 rounded-xl border border-white/[0.02]">
                        <span className="flex-shrink-0 mt-0.5" style={{ color: primaryColor }}>
                          <I d={ic.check} s={20} />
                        </span>
                        {rule}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            <div className="space-y-6 animate-[slide-up_.5s_ease-out]">
              {/* Mobile Join Button */}
              <div className="md:hidden">
                <TournamentDetailClient tournamentId={tournament.id} status={tournament.status} />
              </div>

              {/* Participants */}
              <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04] shadow-lg">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-base font-bold flex items-center gap-2"><I d={ic.users} /> Participants</h3>
                  <span className="text-xs font-medium text-zinc-500">{tournament.participants.length} Registered</span>
                </div>
                
                {tournament.participants.length > 0 ? (
                  <div className="space-y-3">
                    {tournament.participants.filter(p => p.status === "approved").map((p, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 rounded-xl hover:bg-white/[0.02] transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[var(--accent-cyan)]/20 to-[var(--accent-purple)]/20 flex items-center justify-center text-xs font-bold border border-white/5">
                            {p.username.charAt(0).toUpperCase()}
                          </div>
                          <span className="text-sm font-medium">{p.username}</span>
                        </div>
                        <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">Approved</span>
                      </div>
                    ))}

                    {tournament.participants.filter(p => p.status === "pending").length > 0 && (
                      <div className="pt-3 border-t border-white/[0.04]">
                        <p className="text-xs text-zinc-500 mb-2 font-semibold uppercase tracking-wider">Pending Approval</p>
                        {tournament.participants.filter(p => p.status === "pending").map((p, idx) => (
                          <div key={idx} className="flex items-center justify-between p-2 rounded-lg">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-white/5 flex items-center justify-center text-[10px] font-bold">
                                {p.username.charAt(0).toUpperCase()}
                              </div>
                              <span className="text-xs text-zinc-400">{p.username}</span>
                            </div>
                            <span className="text-[9px] font-bold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded">Pending</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8 text-zinc-500 text-sm">
                    <I d={ic.users} s={20} c="mx-auto mb-2 text-zinc-600" />
                    No participants yet. Be the first to join!
                  </div>
                )}
              </div>

              {/* Sponsors Section (Branded) */}
              {sponsorLogos.length > 0 && (
                <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04] shadow-lg">
                  <span className="block text-xs uppercase tracking-wider text-zinc-500 mb-4 font-bold">Tournament Sponsors</span>
                  <div className="grid grid-cols-3 gap-3">
                    {sponsorLogos.map((logo, idx) => (
                      <div key={idx} className="w-full h-16 bg-white/5 border border-white/5 rounded-xl p-2 flex items-center justify-center" title="Sponsor">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={logo} alt="Sponsor logo" className="max-w-full max-h-full object-contain rounded" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          </div>
        </main>
      </div>
      <Footer />
    </div>
  );
}
