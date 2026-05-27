"use client";

import React, { useState } from "react";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";

/* ── Types ── */
export type LeagueTeam = {
  id: string;
  rank: number;
  name: string;
  avatar?: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  form: ("W" | "D" | "L")[];
};

export type LeagueFixture = {
  id: string;
  round: number;
  homeTeam: { id: string; name: string; avatar?: string; score?: number };
  awayTeam: { id: string; name: string; avatar?: string; score?: number };
  status: "upcoming" | "live" | "completed";
  time?: string; // Date or "89'" for live
};

interface LeagueModeProps {
  standings: LeagueTeam[];
  fixtures: LeagueFixture[];
}


export default function LeagueStandings({ standings, fixtures }: LeagueModeProps) {
  const [fixtureFilter, setFixtureFilter] = useState<"all" | "live" | "completed" | "upcoming">("all");

  const filteredFixtures = fixtures.filter(f => fixtureFilter === "all" || f.status === fixtureFilter);

  // Helper to color-code form circles
  const getFormColor = (result: "W" | "D" | "L") => {
    switch(result) {
      case "W": return "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30";
      case "D": return "bg-amber-500/20 text-amber-400 border border-amber-500/30";
      case "L": return "bg-red-500/20 text-red-400 border border-red-500/30";
    }
  };

  return (
    <div className="w-full grid lg:grid-cols-3 gap-8">
      
      {/* ── Standings Table (Left, 2/3 width) ── */}
      <div className="lg:col-span-2 flex flex-col">
        <div className="flex items-center gap-2 mb-4">
          <I d={ic.chart} s={20} c="text-[var(--accent-purple)]" />
          <h2 className="text-xl font-bold tracking-tight text-white">League Table</h2>
        </div>

        <div className="rounded-2xl bg-[var(--surface)] border border-white/[0.04] overflow-hidden shadow-lg shadow-black/20">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="bg-white/[0.02] border-b border-white/[0.04] text-xs uppercase tracking-wider text-zinc-500">
                  <th className="px-4 py-3 text-center w-12">#</th>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-3 py-3 text-center" title="Matches Played">MP</th>
                  <th className="px-3 py-3 text-center" title="Wins">W</th>
                  <th className="px-3 py-3 text-center" title="Draws">D</th>
                  <th className="px-3 py-3 text-center" title="Losses">L</th>
                  <th className="px-3 py-3 text-center" title="Goals For">GF</th>
                  <th className="px-3 py-3 text-center" title="Goals Against">GA</th>
                  <th className="px-3 py-3 text-center" title="Goal Difference">GD</th>
                  <th className="px-4 py-3 text-center text-[var(--accent-cyan)] font-bold" title="Points">Pts</th>
                  <th className="px-4 py-3 text-center hidden sm:table-cell">Form</th>
                </tr>
              </thead>
              <tbody>
                {standings.map((team, idx) => {
                  const gd = team.goalsFor - team.goalsAgainst;
                  const isTop4 = team.rank <= 4;
                  const isRelegation = team.rank > standings.length - 3 && standings.length >= 8;

                  return (
                    <tr key={team.id} className={`border-b border-white/[0.02] hover:bg-white/[0.02] transition-colors ${idx % 2 === 0 ? "bg-transparent" : "bg-white/[0.01]"}`}>
                      
                      {/* Rank Indicator */}
                      <td className="px-4 py-3">
                        <div className={`w-6 h-6 mx-auto rounded flex items-center justify-center font-bold text-xs ${
                          team.rank === 1 ? "bg-gradient-to-br from-amber-300 to-amber-500 text-black shadow-[0_0_10px_rgba(251,191,36,0.3)]" :
                          isTop4 ? "bg-[var(--accent-cyan)]/20 text-[var(--accent-cyan)]" :
                          isRelegation ? "bg-red-500/20 text-red-400" : "text-zinc-400"
                        }`}>
                          {team.rank}
                        </div>
                      </td>

                      {/* Team Info */}
                      <td className="px-4 py-3 font-medium text-white flex items-center gap-3">
                        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[var(--accent-purple)]/20 to-[var(--accent-cyan)]/20 flex items-center justify-center text-[10px] shrink-0 border border-white/5">
                          {team.avatar || team.name.charAt(0)}
                        </div>
                        <span className="truncate max-w-[120px] sm:max-w-[200px]">{team.name}</span>
                      </td>

                      <td className="px-3 py-3 text-center text-zinc-300">{team.played}</td>
                      <td className="px-3 py-3 text-center text-emerald-400">{team.won}</td>
                      <td className="px-3 py-3 text-center text-zinc-400">{team.drawn}</td>
                      <td className="px-3 py-3 text-center text-red-400">{team.lost}</td>
                      <td className="px-3 py-3 text-center text-zinc-300">{team.goalsFor}</td>
                      <td className="px-3 py-3 text-center text-zinc-300">{team.goalsAgainst}</td>
                      <td className={`px-3 py-3 text-center font-mono ${gd > 0 ? "text-emerald-400" : gd < 0 ? "text-red-400" : "text-zinc-500"}`}>
                        {gd > 0 ? `+${gd}` : gd}
                      </td>
                      <td className="px-4 py-3 text-center font-extrabold text-[var(--accent-cyan)] bg-[var(--accent-cyan)]/5">
                        {team.points}
                      </td>

                      {/* Form History */}
                      <td className="px-4 py-3 text-center hidden sm:table-cell">
                        <div className="flex items-center justify-center gap-1">
                          {team.form.map((result, i) => (
                            <span key={i} className={`w-5 h-5 flex items-center justify-center rounded text-[9px] font-bold ${getFormColor(result)}`}>
                              {result}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          
          {/* Legend */}
          <div className="px-6 py-3 bg-white/[0.01] border-t border-white/[0.04] text-[11px] text-zinc-500 flex flex-wrap gap-4">
            <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-gradient-to-br from-amber-300 to-amber-500" /> Champion</div>
            <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-[var(--accent-cyan)]/50" /> Promotion / Playoffs</div>
            <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-red-500/50" /> Relegation</div>
          </div>
        </div>
      </div>

      {/* ── Fixtures List (Right, 1/3 width) ── */}
      <div className="flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <I d={ic.calendar} s={20} c="text-[var(--accent-cyan)]" />
            <h2 className="text-xl font-bold tracking-tight text-white">Fixtures</h2>
          </div>
        </div>

        <div className="flex flex-col rounded-2xl bg-[var(--surface)] border border-white/[0.04] shadow-lg shadow-black/20 h-full max-h-[600px] overflow-hidden">
          
          {/* Filters */}
          <div className="flex p-2 border-b border-white/[0.04] bg-white/[0.01]">
            {(["all", "live", "completed", "upcoming"] as const).map(f => (
              <button key={f} onClick={() => setFixtureFilter(f)} 
                className={`flex-1 py-1.5 text-xs font-semibold uppercase tracking-wider rounded-lg transition-all ${
                  fixtureFilter === f ? "bg-white/10 text-white" : "text-zinc-500 hover:text-zinc-300 hover:bg-white/5"
                }`}>
                {f}
              </button>
            ))}
          </div>

          {/* Matches Container */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
            {filteredFixtures.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-zinc-500 py-10">No matches found.</div>
            ) : (
              filteredFixtures.map(fixture => (
                <div key={fixture.id} className={`p-4 rounded-xl border transition-colors ${
                  fixture.status === "live" ? "bg-red-500/5 border-red-500/30" : "bg-black/20 border-white/[0.04] hover:border-white/10"
                }`}>
                  
                  {/* Status Bar */}
                  <div className="flex justify-between items-center mb-3 text-[11px] font-bold uppercase tracking-widest text-zinc-500">
                    <span>Round {fixture.round}</span>
                    {fixture.status === "live" ? (
                      <span className="text-red-500 flex items-center gap-1"><span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" /> LIVE {fixture.time}</span>
                    ) : fixture.status === "upcoming" ? (
                      <span className="text-[var(--accent-cyan)]">{fixture.time}</span>
                    ) : (
                      <span>FT</span>
                    )}
                  </div>

                  {/* Teams */}
                  <div className="space-y-2">
                    {/* Home */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded bg-white/5 flex items-center justify-center text-[10px] font-bold">{fixture.homeTeam.avatar || fixture.homeTeam.name.charAt(0)}</div>
                        <span className={`text-sm font-medium ${fixture.status === "completed" && fixture.homeTeam.score! > fixture.awayTeam.score! ? "text-white" : "text-zinc-300"}`}>
                          {fixture.homeTeam.name}
                        </span>
                      </div>
                      <span className={`font-mono text-sm font-bold ${fixture.status === "upcoming" ? "text-zinc-600" : "text-white"}`}>
                        {fixture.status === "upcoming" ? "-" : fixture.homeTeam.score}
                      </span>
                    </div>

                    {/* Away */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded bg-white/5 flex items-center justify-center text-[10px] font-bold">{fixture.awayTeam.avatar || fixture.awayTeam.name.charAt(0)}</div>
                        <span className={`text-sm font-medium ${fixture.status === "completed" && fixture.awayTeam.score! > fixture.homeTeam.score! ? "text-white" : "text-zinc-300"}`}>
                          {fixture.awayTeam.name}
                        </span>
                      </div>
                      <span className={`font-mono text-sm font-bold ${fixture.status === "upcoming" ? "text-zinc-600" : "text-white"}`}>
                        {fixture.status === "upcoming" ? "-" : fixture.awayTeam.score}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
