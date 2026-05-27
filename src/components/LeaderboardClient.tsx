"use client";
import { useState } from "react";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";
import { getCountryFlag } from "@/lib/countries";

type Player = {
  id: string;
  rank: number;
  name: string;
  avatar: string;
  points: number;
  wins: number;
  draws: number;
  losses: number;
  trend: "up" | "down" | "same";
  tournamentsWon: number;
  country: string;
};

interface Props {
  players: Player[];
}

export default function LeaderboardClient({ players }: Props) {
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(
    players.length > 0 ? players[0] : null
  );

  if (players.length === 0) {
    return (
      <div className="py-20 text-center text-zinc-500 max-w-md mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-white/[0.02] border border-white/[0.04] flex items-center justify-center mx-auto mb-4">
          <I d={ic.users} s={24} c="text-zinc-600" />
        </div>
        <h3 className="text-lg font-bold text-white mb-2">Leaderboard is Empty</h3>
        <p className="text-sm text-zinc-400">
          No registered competitors have played any matches yet. Sign up, join a tournament, and play matches to claim the top spot!
        </p>
      </div>
    );
  }

  // Split Top 3 and Rest
  const top3 = players.slice(0, 3);
  const rest = players.slice(3);

  // Safely find podium positions
  const rank1 = top3[0] || null;
  const rank2 = top3[1] || null;
  const rank3 = top3[2] || null;

  return (
    <div className="space-y-12">
      {/* ── Podium (Top 3) ── */}
      <div className="flex flex-col md:flex-row items-end justify-center gap-4 md:gap-8 mb-8 animate-[slide-up_.5s_ease-out]">
        {/* Rank 2 */}
        {rank2 && (
          <div onClick={() => setSelectedPlayer(rank2)} className="order-2 md:order-1 flex-1 max-w-[240px] w-full cursor-pointer group">
            <div className={`p-6 rounded-t-3xl border-t border-x transition-all flex flex-col items-center bg-gradient-to-t from-[var(--surface)] to-zinc-800/20 border-zinc-500/20 group-hover:border-zinc-500/50 ${selectedPlayer?.id === rank2.id ? "bg-white/[0.04] border-zinc-500/50" : ""}`}>
              <div className="relative mb-3">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-zinc-300 to-zinc-500 p-1">
                  <div className="w-full h-full rounded-full bg-[var(--surface)] flex items-center justify-center text-xl font-bold">{rank2.avatar}</div>
                </div>
                <div className="absolute -bottom-2 -right-2 w-7 h-7 rounded-full bg-zinc-400 text-black flex items-center justify-center font-black text-xs border-2 border-[var(--background)] shadow-lg">2</div>
              </div>
              <h3 className="font-bold text-lg mb-1 truncate w-full text-center">{rank2.name}</h3>
              <p className="text-sm text-[var(--accent-cyan)] font-mono font-bold">{rank2.points} pts</p>
            </div>
          </div>
        )}

        {/* Rank 1 */}
        {rank1 && (
          <div onClick={() => setSelectedPlayer(rank1)} className="order-1 md:order-2 flex-1 max-w-[280px] w-full cursor-pointer group relative z-10">
            <div className={`p-8 rounded-t-3xl border-t border-x transition-all flex flex-col items-center bg-gradient-to-t from-[var(--surface)] to-amber-500/10 border-amber-500/30 group-hover:border-amber-500/60 shadow-[0_-15px_30px_rgba(245,158,11,0.05)] ${selectedPlayer?.id === rank1.id ? "bg-white/[0.04] border-amber-500/60" : ""}`}>
              <I d={ic.trophy} s={24} c="text-amber-400 absolute top-4 left-4 opacity-50" />
              <div className="relative mb-4">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-300 to-amber-600 p-1 shadow-[0_0_20px_rgba(245,158,11,0.3)]">
                  <div className="w-full h-full rounded-full bg-[var(--surface)] flex items-center justify-center text-2xl font-bold">{rank1.avatar}</div>
                </div>
                <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-amber-500 text-black flex items-center justify-center font-black text-sm border-2 border-[var(--background)] shadow-lg">1</div>
              </div>
              <h3 className="font-extrabold text-xl mb-1 text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-amber-500 truncate w-full text-center">{rank1.name}</h3>
              <p className="text-base text-[var(--accent-cyan)] font-mono font-bold">{rank1.points} pts</p>
            </div>
          </div>
        )}

        {/* Rank 3 */}
        {rank3 && (
          <div onClick={() => setSelectedPlayer(rank3)} className="order-3 flex-1 max-w-[240px] w-full cursor-pointer group">
            <div className={`p-6 rounded-t-3xl border-t border-x transition-all flex flex-col items-center bg-gradient-to-t from-[var(--surface)] to-orange-800/20 border-orange-700/30 group-hover:border-orange-600/50 ${selectedPlayer?.id === rank3.id ? "bg-white/[0.04] border-orange-600/50" : ""}`}>
              <div className="relative mb-3">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-orange-400 to-orange-700 p-1">
                  <div className="w-full h-full rounded-full bg-[var(--surface)] flex items-center justify-center text-xl font-bold">{rank3.avatar}</div>
                </div>
                <div className="absolute -bottom-2 -right-2 w-7 h-7 rounded-full bg-orange-600 text-white flex items-center justify-center font-black text-xs border-2 border-[var(--background)] shadow-lg">3</div>
              </div>
              <h3 className="font-bold text-lg mb-1 truncate w-full text-center">{rank3.name}</h3>
              <p className="text-sm text-[var(--accent-cyan)] font-mono font-bold">{rank3.points} pts</p>
            </div>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* ── Table (Left, 2/3) ── */}
        <div className="lg:col-span-2 rounded-2xl bg-[var(--surface)] border border-white/[0.04] overflow-hidden shadow-xl shadow-black/20 animate-[slide-up_.6s_ease-out]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="bg-white/[0.02] border-b border-white/[0.04] text-xs uppercase tracking-wider text-zinc-500">
                  <th className="px-5 py-4 w-16">Rank</th>
                  <th className="px-5 py-4">Player</th>
                  <th className="px-5 py-4 text-center">W</th>
                  <th className="px-5 py-4 text-center">D</th>
                  <th className="px-5 py-4 text-center">L</th>
                  <th className="px-5 py-4 text-right text-[var(--accent-cyan)] font-bold">Points</th>
                </tr>
              </thead>
              <tbody>
                {/* List ALL players in the table list so they can easily click any */}
                {players.map((p) => (
                  <tr key={p.id} onClick={() => setSelectedPlayer(p)} 
                    className={`border-b border-white/[0.02] transition-colors cursor-pointer ${selectedPlayer?.id === p.id ? "bg-[var(--accent-cyan)]/10" : "hover:bg-white/[0.02]"}`}>
                    
                    <td className="px-5 py-4 text-zinc-400 font-mono font-medium flex items-center gap-2">
                      #{p.rank}
                      {p.trend === "up" && <span className="text-emerald-500 text-lg leading-none mt-1">▴</span>}
                      {p.trend === "down" && <span className="text-red-500 text-lg leading-none mb-1">▾</span>}
                      {p.trend === "same" && <span className="text-zinc-600 text-lg leading-none">-</span>}
                    </td>

                    <td className="px-5 py-4 font-medium text-white">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-xs shrink-0">{p.avatar}</div>
                        <div>
                          <p>{p.name}</p>
                          <span className="text-[10px] text-zinc-500 block font-normal">{getCountryFlag(p.country)} {p.country}</span>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-center text-emerald-400 font-mono">{p.wins}</td>
                    <td className="px-5 py-4 text-center text-zinc-400 font-mono">{p.draws}</td>
                    <td className="px-5 py-4 text-center text-red-400 font-mono">{p.losses}</td>
                    <td className="px-5 py-4 text-right font-extrabold text-[var(--accent-cyan)] font-mono">{p.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Profile Card (Right Sidebar, Sticky) ── */}
        <div className="animate-[slide-up_.7s_ease-out]">
          {selectedPlayer && (
            <div className="sticky top-24 rounded-2xl bg-gradient-to-b from-[var(--surface)] to-[var(--background)] border border-white/[0.06] overflow-hidden shadow-2xl shadow-purple-500/5">
              {/* Header bg */}
              <div className="h-24 bg-gradient-to-r from-[var(--accent-purple)]/20 to-[var(--accent-cyan)]/20 relative">
                <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.2) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.2) 1px,transparent 1px)", backgroundSize: "10px 10px" }} />
              </div>

              {/* Avatar */}
              <div className="px-6 relative flex justify-between items-end -mt-10 mb-4">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[var(--accent-cyan)] to-[var(--accent-purple)] p-1 shadow-lg shadow-cyan-500/20">
                  <div className="w-full h-full rounded-xl bg-[var(--surface)] flex items-center justify-center text-3xl font-bold">{selectedPlayer.avatar}</div>
                </div>
                <div className="px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-xs font-bold text-zinc-300">
                  Rank #{selectedPlayer.rank}
                </div>
              </div>

              {/* Info */}
              <div className="px-6 pb-6 space-y-6">
                <div>
                  <h2 className="text-2xl font-bold text-white mb-1 flex items-center gap-2">
                    {selectedPlayer.name}
                    {selectedPlayer.rank === 1 && <I d={ic.trophy} s={18} c="text-amber-400" />}
                  </h2>
                  <p className="text-sm text-zinc-400 flex items-center gap-1.5">
                    <span className="uppercase text-[10px] bg-white/10 px-1.5 py-0.5 rounded">
                      {getCountryFlag(selectedPlayer.country)} {selectedPlayer.country}
                    </span> 
                    Registered Competitor
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.04]">
                    <span className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">Global Points</span>
                    <span className="text-xl font-mono font-bold text-[var(--accent-cyan)]">{selectedPlayer.points}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.04]">
                    <span className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">Win Rate</span>
                    <span className="text-xl font-mono font-bold text-[var(--accent-purple)]">
                      {selectedPlayer.wins + selectedPlayer.draws + selectedPlayer.losses > 0
                        ? `${Math.round((selectedPlayer.wins / (selectedPlayer.wins + selectedPlayer.draws + selectedPlayer.losses)) * 100)}%`
                        : "0%"}
                    </span>
                  </div>
                </div>

                {/* Match Stats */}
                <div>
                  <h3 className="text-xs uppercase tracking-wider font-bold text-zinc-500 mb-3">Match Record</h3>
                  <div className="flex w-full h-2 rounded-full overflow-hidden bg-white/5 mb-2">
                    {selectedPlayer.wins + selectedPlayer.draws + selectedPlayer.losses > 0 ? (
                      <>
                        <div className="bg-emerald-500" style={{ width: `${(selectedPlayer.wins / (selectedPlayer.wins + selectedPlayer.draws + selectedPlayer.losses)) * 100}%` }} />
                        <div className="bg-zinc-500" style={{ width: `${(selectedPlayer.draws / (selectedPlayer.wins + selectedPlayer.draws + selectedPlayer.losses)) * 100}%` }} />
                        <div className="bg-red-500" style={{ width: `${(selectedPlayer.losses / (selectedPlayer.wins + selectedPlayer.draws + selectedPlayer.losses)) * 100}%` }} />
                      </>
                    ) : (
                      <div className="bg-zinc-800 w-full" />
                    )}
                  </div>
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-emerald-400">{selectedPlayer.wins} W</span>
                    <span className="text-zinc-500">{selectedPlayer.draws} D</span>
                    <span className="text-red-400">{selectedPlayer.losses} L</span>
                  </div>
                </div>

                {/* Trophies */}
                <div>
                  <h3 className="text-xs uppercase tracking-wider font-bold text-zinc-500 mb-3 flex items-center gap-1.5"><I d={ic.trophy} s={14} /> Achievements</h3>
                  {selectedPlayer.tournamentsWon > 0 ? (
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
                      <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center"><I d={ic.trophy} s={16} /></div>
                      <div>
                        <p className="text-sm font-bold">{selectedPlayer.tournamentsWon}x Champion</p>
                        <p className="text-[10px] opacity-80">Tournament Winner</p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/[0.04] text-zinc-500">
                      <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center"><I d={ic.shield} s={16} /></div>
                      <div>
                        <p className="text-sm font-bold">No titles yet</p>
                        <p className="text-[10px]">Still fighting for glory</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
