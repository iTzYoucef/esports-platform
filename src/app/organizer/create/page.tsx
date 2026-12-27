"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";
import { GAMES } from "@/data/games";

export default function CreateTournament() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [game, setGame] = useState("");
  const [description, setDescription] = useState("");
  const [rules, setRules] = useState("");
  const [type, setType] = useState<"Cup" | "League" | "Group Stage + Knockout">("Cup");
  const [format, setFormat] = useState<"Single Match" | "Best of 3" | "Home and Away">("Single Match");
  const [maxPlayers, setMaxPlayers] = useState("16");
  const [deadline, setDeadline] = useState("");
  const [startDate, setStartDate] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/tournaments/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          game,
          description,
          rules,
          maxPlayers: parseInt(maxPlayers, 10),
          registrationDeadline: deadline,
          startDate,
          type,
          matchFormat: format,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create tournament");
      }

      router.push("/organizer");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-white">
      
      {/* ── Header ── */}
      <header className="h-16 flex items-center justify-between px-6 border-b border-white/[0.04] bg-[var(--surface)] sticky top-0 z-30">
        <div className="flex items-center gap-4">
          <Link href="/organizer" className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors">
            <I d={ic.back} s={18} />
          </Link>
          <h1 className="text-lg font-bold flex items-center gap-2">
            <I d={ic.plus} s={18} c="text-[var(--accent-cyan)]" /> Create Tournament
          </h1>
        </div>
      </header>

      {/* ── Main Form ── */}
      <main className="max-w-5xl mx-auto px-6 py-8">
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid lg:grid-cols-3 gap-8">
          
          {/* Left Column: Basic Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Details */}
            <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04] space-y-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500 mb-4">Basic Details</h2>
              
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">Tournament Name</label>
                <input 
                  type="text" 
                  required 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Algiers Masters 2027"
                  className="w-full px-4 py-3 rounded-xl bg-[var(--background)] border border-white/10 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[var(--accent-cyan)]/50 focus:ring-1 focus:ring-[var(--accent-cyan)]/20 transition-all" 
                />
              </div>

              <div>
                <label htmlFor="game" className="block text-sm font-medium text-zinc-300 mb-2">Game</label>
                <input
                  id="game"
                  list="games"
                  required
                  maxLength={60}
                  value={game}
                  onChange={(e) => setGame(e.target.value)}
                  placeholder="Choose a game or type another"
                  className="w-full px-4 py-3 rounded-xl bg-[var(--background)] border border-white/10 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[var(--accent-cyan)]/50 focus:ring-1 focus:ring-[var(--accent-cyan)]/20 transition-all"
                />
                <datalist id="games">{GAMES.map((g) => <option key={g} value={g} />)}</datalist>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">Description</label>
                <textarea 
                  required 
                  rows={4} 
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the tournament summary, prizes, and event overview..."
                  className="w-full px-4 py-3 rounded-xl bg-[var(--background)] border border-white/10 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[var(--accent-cyan)]/50 focus:ring-1 focus:ring-[var(--accent-cyan)]/20 transition-all resize-none" 
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">Rules & Guidelines</label>
                <textarea 
                  required 
                  rows={4} 
                  value={rules}
                  onChange={(e) => setRules(e.target.value)}
                  placeholder="1. Play fair and respect competitors&#10;2. Match disconnections must be reported immediately..."
                  className="w-full px-4 py-3 rounded-xl bg-[var(--background)] border border-white/10 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[var(--accent-cyan)]/50 focus:ring-1 focus:ring-[var(--accent-cyan)]/20 transition-all resize-none" 
                />
              </div>
            </div>

            {/* Format Selection */}
            <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04] space-y-6">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500 mb-4">Structure & Format</h2>
              
              {/* Type Toggle */}
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-3">Tournament Type</label>
                <div className="grid sm:grid-cols-3 gap-4">
                  <button 
                    type="button" 
                    onClick={() => { setType("Cup"); setMaxPlayers("16"); }} 
                    className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all ${type === "Cup" ? "border-[var(--accent-purple)] bg-[var(--accent-purple)]/10 text-white" : "border-white/[0.04] bg-black/20 text-zinc-500 hover:bg-white/5"}`}
                  >
                    <I d={ic.trophy} s={24} c={type === "Cup" ? "text-[var(--accent-purple)] mb-2" : "mb-2"} />
                    <span className="font-bold text-sm">Cup Mode</span>
                    <span className="text-[10px] mt-1 opacity-70">Single Elimination</span>
                  </button>
                  <button 
                    type="button" 
                    onClick={() => { setType("League"); setMaxPlayers("10"); }} 
                    className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all ${type === "League" ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan)]/10 text-white" : "border-white/[0.04] bg-black/20 text-zinc-500 hover:bg-white/5"}`}
                  >
                    <I d={ic.chart} s={24} c={type === "League" ? "text-[var(--accent-cyan)] mb-2" : "mb-2"} />
                    <span className="font-bold text-sm">League Mode</span>
                    <span className="text-[10px] mt-1 opacity-70">Standings & Fixtures</span>
                  </button>
                  <button 
                    type="button" 
                    onClick={() => { setType("Group Stage + Knockout"); setMaxPlayers("16"); }} 
                    className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all ${type === "Group Stage + Knockout" ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan)]/10 text-white" : "border-white/[0.04] bg-black/20 text-zinc-500 hover:bg-white/5"}`}
                  >
                    <I d={ic.users} s={24} c={type === "Group Stage + Knockout" ? "text-[var(--accent-cyan)] mb-2" : "mb-2"} />
                    <span className="font-bold text-sm">Group + Bracket</span>
                    <span className="text-[10px] mt-1 opacity-70">Groups + Knockout</span>
                  </button>
                </div>
              </div>

              {/* Match Format */}
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-3">Match Format</label>
                <div className="flex flex-wrap gap-3">
                  {[
                    { id: "Single Match", label: "Single Match" },
                    { id: "Best of 3", label: "Best of 3" },
                    { id: "Home and Away", label: "Home & Away" }
                  ].map(f => (
                    <button 
                      key={f.id} 
                      type="button" 
                      onClick={() => setFormat(f.id as any)} 
                      className={`px-5 py-2.5 rounded-full text-sm font-bold transition-all border ${format === f.id ? "bg-[var(--accent-cyan)] text-black border-[var(--accent-cyan)]" : "bg-transparent text-zinc-400 border-white/[0.06] hover:text-white hover:border-white/20"}`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Settings & Publish */}
          <div className="space-y-6">
            
            <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04] space-y-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500 mb-4">Settings</h2>
              
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">Max Players</label>
                <div className="relative">
                  <I d={ic.users} s={16} c="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <select 
                    value={maxPlayers}
                    onChange={(e) => setMaxPlayers(e.target.value)}
                    className="w-full pl-10 pr-10 py-3 rounded-xl bg-[var(--background)] border border-white/10 text-white focus:outline-none focus:border-[var(--accent-cyan)]/50 appearance-none text-sm"
                  >
                    {type === "Group Stage + Knockout" ? (
                      <>
                        <option value="8">8 Players (2 groups)</option>
                        <option value="16">16 Players (4 groups)</option>
                        <option value="24">24 Players (6 groups)</option>
                        <option value="32">32 Players (8 groups)</option>
                      </>
                    ) : type === "League" ? (
                      <>
                        <option value="4">4 Players</option>
                        <option value="6">6 Players</option>
                        <option value="8">8 Players</option>
                        <option value="10">10 Players</option>
                        <option value="12">12 Players</option>
                        <option value="16">16 Players</option>
                        <option value="20">20 Players</option>
                      </>
                    ) : (
                      <>
                        <option value="4">4 Players</option>
                        <option value="8">8 Players</option>
                        <option value="16">16 Players</option>
                        <option value="32">32 Players</option>
                        <option value="64">64 Players</option>
                      </>
                    )}
                  </select>
                  <I d={ic.down} s={16} c="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">Registration Deadline</label>
                <div className="relative">
                  <I d={ic.clock} s={16} c="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input 
                    type="date" 
                    required 
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[var(--background)] border border-white/10 text-white focus:outline-none focus:border-[var(--accent-cyan)]/50 [color-scheme:dark] text-sm" 
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">Start Date</label>
                <div className="relative">
                  <I d={ic.calendar} s={16} c="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input 
                    type="date" 
                    required 
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[var(--background)] border border-white/10 text-white focus:outline-none focus:border-[var(--accent-cyan)]/50 [color-scheme:dark] text-sm" 
                  />
                </div>
              </div>
            </div>

            <button 
              type="submit" 
              disabled={loading} 
              className="w-full py-4 rounded-xl font-bold text-lg bg-gradient-to-r from-[var(--accent-cyan)] to-[var(--accent-purple)] text-black shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 animate-pulse"
            >
              {loading ? (
                <><I d={ic.spin} s={20} c="animate-spin" /> Publishing...</>
              ) : (
                <><I d={ic.check} s={20} /> Publish Tournament</>
              )}
            </button>

          </div>
        </form>
      </main>

    </div>
  );
}
