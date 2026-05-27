"use client";
import { useState } from "react";
import Link from "next/link";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";
import { Tournament } from "@/lib/tournament-store";

interface Props {
  initialTournaments: Tournament[];
  userId: string;
  userRole: string;
}

export default function OrganizerDashboardContent({ initialTournaments, userId, userRole }: Props) {
  const [tournaments, setTournaments] = useState<Tournament[]>(initialTournaments);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this tournament? This action cannot be undone.")) return;
    
    setLoadingId(id);
    setError("");

    try {
      const res = await fetch("/api/tournaments/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tournamentId: id }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to delete tournament");
      }

      setTournaments(tournaments.filter((t) => t.id !== id));
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="space-y-8 animate-[slide-up_.3s_ease-out]">
      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-semibold">
          {error}
        </div>
      )}

      {/* ── Stats Row ── */}
      <div className="grid sm:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04]">
          <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-cyan)] mb-2">
            <I d={ic.trophy} s={14} /> Total Created
          </span>
          <p className="text-3xl font-black font-mono">{tournaments.length}</p>
        </div>
        <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04]">
          <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Active Registration
          </span>
          <p className="text-3xl font-black font-mono">
            {tournaments.filter(t => t.status === "registration").length}
          </p>
        </div>
        <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04]">
          <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-purple)] mb-2">
            <I d={ic.chart} s={14} /> Live Matches
          </span>
          <p className="text-3xl font-black font-mono">
            {tournaments.filter(t => t.status === "active").length}
          </p>
        </div>
      </div>

      {/* ── Table / Cards List ── */}
      <div className="rounded-2xl bg-[var(--surface)] border border-white/[0.04] overflow-hidden shadow-xl">
        <div className="p-6 border-b border-white/[0.04] flex items-center justify-between">
          <h2 className="text-lg font-bold">Manage Tournaments</h2>
          <Link href="/organizer/create" className="px-4 py-2 rounded-xl bg-gradient-to-r from-[var(--accent-cyan)] to-[var(--accent-purple)] text-black font-bold text-sm hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2">
            <I d={ic.plus} s={16} /> Create Tournament
          </Link>
        </div>

        {tournaments.length === 0 ? (
          <div className="p-16 text-center text-zinc-500">
            <I d={ic.trophy} s={36} c="mx-auto mb-4 text-zinc-600" />
            <h3 className="text-lg font-bold text-white mb-1">No Tournaments Yet</h3>
            <p className="text-sm text-zinc-400 max-w-sm mx-auto mb-6">Create your first competitive tournament and share it with players to join the action.</p>
            <Link href="/organizer/create" className="px-5 py-2.5 rounded-xl border border-white/10 text-white hover:bg-white/5 font-semibold transition-colors text-sm">
              Launch Tournament
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-white/[0.02] border-b border-white/[0.04] text-xs uppercase tracking-wider text-zinc-500 font-bold">
                  <th className="px-6 py-4">Tournament</th>
                  <th className="px-6 py-4">Type / Format</th>
                  <th className="px-6 py-4">Participants</th>
                  <th className="px-6 py-4">Start Date</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.02]">
                {tournaments.map((t) => (
                  <tr key={t.id} className="hover:bg-white/[0.01] transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-zinc-800 flex items-center justify-center font-bold text-xs border border-white/5">
                          {t.type === "Cup" ? "🏆" : "⚽"}
                        </div>
                        <div>
                          <p className="font-bold text-white">{t.name}</p>
                          <p className="text-xs text-zinc-500 truncate max-w-[200px]">{t.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs text-zinc-300 font-semibold bg-white/5 px-2.5 py-1 rounded-md border border-white/5 mr-2">
                        {t.type}
                      </span>
                      <span className="text-xs text-zinc-400">
                        {t.matchFormat}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-bold text-white">
                        {t.participants.length} <span className="text-zinc-500 font-medium">/ {t.maxPlayers}</span>
                      </p>
                      {t.participants.filter(p => p.status === "pending").length > 0 && (
                        <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                          {t.participants.filter(p => p.status === "pending").length} Pending
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-zinc-400 font-mono text-xs">
                      {t.startDate}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full ${
                        t.status === "registration" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" :
                        t.status === "active" ? "bg-red-500/10 text-red-400 border border-red-500/20" : "bg-zinc-500/10 text-zinc-400"
                      }`}>
                        {t.status === "registration" ? "Registration" : t.status === "active" ? "Live" : "Finished"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2.5">
                        <Link href={`/organizer/manage/${t.id}`} className="px-3 py-1.5 rounded-lg border border-white/10 hover:border-[var(--accent-cyan)]/30 hover:bg-white/5 text-xs font-semibold text-zinc-300 hover:text-white transition-colors">
                          Manage
                        </Link>
                        <button
                          onClick={() => handleDelete(t.id)}
                          disabled={loadingId === t.id}
                          className="p-1.5 rounded-lg border border-red-500/10 hover:border-red-500/30 hover:bg-red-500/10 text-red-400 transition-colors"
                        >
                          <I d={ic.x} s={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
