"use client";
import { useState } from "react";
import TournamentRow, { PHASE } from "@/components/TournamentRow";
import type { TournamentSummary } from "@/lib/queries";

type Filter = "all" | TournamentSummary["phase"];

export default function TournamentsClient({ tournaments }: { tournaments: TournamentSummary[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [game, setGame] = useState("");
  const games = [...new Set(tournaments.flatMap((t) => t.game ?? []))].sort();

  const count = (f: Filter) => tournaments.filter((t) => f === "all" || t.phase === f).length;
  const shown = tournaments.filter(
    (t) => (filter === "all" || t.phase === filter) && (!game || t.game === game) && t.name.toLowerCase().includes(search.trim().toLowerCase())
  );
  const filters = (["all", ...Object.keys(PHASE)] as Filter[]).filter((f) => f === "all" || count(f) > 0);

  return (
    <main className="wrap flex-1 py-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by status">
          {filters.map((f) => (
            <button
              key={f} onClick={() => setFilter(f)} aria-pressed={f === filter}
              className={`min-h-11 rounded-lg px-4 font-medium transition-colors ${f === filter ? "bg-foreground text-ink" : "text-zinc-300 hover:bg-white/10"}`}
            >
              {f === "all" ? "All" : PHASE[f].label} <span className="opacity-75">{count(f)}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
        {games.length > 1 && (
          <select value={game} onChange={(e) => setGame(e.target.value)} aria-label="Game" className="min-h-11 rounded-lg bg-deep px-4">
            <option value="">All games</option>
            {games.map((g) => <option key={g}>{g}</option>)}
          </select>
        )}
        <input
          type="search" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name" aria-label="Search tournaments by name"
          className="min-h-11 w-full rounded-lg bg-deep px-4 placeholder:text-zinc-500 md:w-72"
        />
        </div>
      </div>

      {shown.length > 0 ? (
        <div className="mt-6 divide-y divide-border-subtle">
          {shown.map((t) => <TournamentRow key={t.id} t={t} />)}
        </div>
      ) : (
        <div className="py-24 text-center">
          <p className="text-lg">{tournaments.length === 0 ? "No tournaments have been created yet." : "No tournament matches that."}</p>
          {tournaments.length > 0 && (
            <button onClick={() => { setFilter("all"); setSearch(""); setGame(""); }} className="btn btn-line mt-5">Show all tournaments</button>
          )}
        </div>
      )}
    </main>
  );
}
