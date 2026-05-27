"use client";
import React, { useState } from "react";
import { Tournament, Match } from "@/lib/tournament-store";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";
import TournamentBracket, { BracketRound, BracketPlayer } from "./TournamentBracket";
import LeagueStandings, { LeagueTeam, LeagueFixture } from "./LeagueStandings";

interface Props {
  tournament: Tournament;
}

export default function TournamentProgress({ tournament }: Props) {
  const [activeTab, setActiveTab] = useState<"standings" | "fixtures" | "bracket">(
    tournament.type === "Cup" ? "bracket" : "standings"
  );
  const [filterGroup, setFilterGroup] = useState<string>("All");

  if (!tournament.drawStatus || tournament.drawStatus === "none" || !tournament.matches || tournament.matches.length === 0) {
    return (
      <div className="p-8 rounded-2xl bg-[var(--surface)] border border-white/[0.04] text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-zinc-800 flex items-center justify-center mx-auto text-xl text-zinc-500">
          ⏳
        </div>
        <h3 className="font-bold text-sm text-zinc-300">Draw Not Generated Yet</h3>
        <p className="text-xs text-zinc-500 max-w-sm mx-auto">
          The tournament bracket and match schedule will be visible here once the organizer generates the matchups draw.
        </p>
      </div>
    );
  }

  // Calculate Cup Brackets mapping
  const mapMatchesToBracketRounds = (matchesList: Match[]): BracketRound[] => {
    const roundMap = new Map<number, Match[]>();
    matchesList.forEach(m => {
      if (!roundMap.has(m.round)) {
        roundMap.set(m.round, []);
      }
      roundMap.get(m.round)!.push(m);
    });

    const sortedRounds = Array.from(roundMap.keys()).sort((a, b) => a - b);
    return sortedRounds.map(rNum => {
      const rMatches = roundMap.get(rNum)!;
      rMatches.sort((a, b) => a.matchIndex - b.matchIndex);
      return {
        id: `round-${rNum}`,
        title: rMatches[0]?.roundName || `Round ${rNum}`,
        matches: rMatches.map(m => {
          const p1 = m.player1Id === "TBD" ? null : m.player1Id === "BYE" ? null : {
            id: m.player1Id,
            name: m.player1Name,
            score: m.player1Score,
            isWinner: m.status === "played" && m.winnerId === m.player1Id,
          };
          const p2 = m.player2Id === "TBD" ? null : m.player2Id === "BYE" ? null : {
            id: m.player2Id,
            name: m.player2Name,
            score: m.player2Score,
            isWinner: m.status === "played" && m.winnerId === m.player2Id,
          };
          return {
            id: m.id,
            player1: p1,
            player2: p2,
            status: m.status === "played" ? "completed" as const : "pending" as const,
          };
        })
      };
    });
  };

  const getChampion = (matchesList: Match[]): BracketPlayer | null => {
    const maxRound = Math.max(...matchesList.map(m => m.round));
    const finalMatch = matchesList.find(m => m.round === maxRound);
    if (finalMatch && finalMatch.status === "played" && finalMatch.winnerId) {
      const isP1 = finalMatch.winnerId === finalMatch.player1Id;
      return {
        id: finalMatch.winnerId,
        name: isP1 ? finalMatch.player1Name : finalMatch.player2Name,
        isWinner: true
      };
    }
    return null;
  };

  // Calculate League Standings mapping
  const computeLeagueStandings = (matchesList: Match[]): LeagueTeam[] => {
    const tableMap = new Map<string, Omit<LeagueTeam, "rank">>();
    
    tournament.participants.filter(p => p.status === "approved").forEach(p => {
      tableMap.set(p.userId, {
        id: p.userId,
        name: p.username,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        points: 0,
        form: [],
      });
    });

    matchesList.forEach(m => {
      if (m.status === "played") {
        const p1 = tableMap.get(m.player1Id);
        const p2 = tableMap.get(m.player2Id);
        const s1 = m.player1Score ?? 0;
        const s2 = m.player2Score ?? 0;

        if (p1) {
          p1.played++;
          p1.goalsFor += s1;
          p1.goalsAgainst += s2;
          if (m.winnerId === m.player1Id) {
            p1.won++;
            p1.points += 3;
            p1.form.push("W");
          } else if (m.winnerId === "draw") {
            p1.drawn++;
            p1.points += 1;
            p1.form.push("D");
          } else {
            p1.lost++;
            p1.form.push("L");
          }
        }

        if (p2) {
          p2.played++;
          p2.goalsFor += s2;
          p2.goalsAgainst += s1;
          if (m.winnerId === m.player2Id) {
            p2.won++;
            p2.points += 3;
            p2.form.push("W");
          } else if (m.winnerId === "draw") {
            p2.drawn++;
            p2.points += 1;
            p2.form.push("D");
          } else {
            p2.lost++;
            p2.form.push("L");
          }
        }
      }
    });

    const list = Array.from(tableMap.values());
    list.sort((a, b) => {
      const gdA = a.goalsFor - a.goalsAgainst;
      const gdB = b.goalsFor - b.goalsAgainst;
      return b.points - a.points || gdB - gdA || b.goalsFor - a.goalsFor;
    });

    return list.map((item, idx) => ({
      ...item,
      rank: idx + 1,
      form: item.form.slice(-5)
    }));
  };

  const mapMatchesToFixtures = (matchesList: Match[]): LeagueFixture[] => {
    return matchesList.map(m => ({
      id: m.id,
      round: m.round,
      homeTeam: {
        id: m.player1Id,
        name: m.player1Name,
        score: m.player1Score
      },
      awayTeam: {
        id: m.player2Id,
        name: m.player2Name,
        score: m.player2Score
      },
      status: m.status === "played" ? "completed" as const : "upcoming" as const,
    }));
  };

  // Group Stage computations
  const getGroupStandings = (groupName: string) => {
    const groupObj = tournament.groups?.find(g => g.name === groupName);
    if (!groupObj) return [];
    
    const tableMap = new Map<string, Omit<LeagueTeam, "rank">>();
    groupObj.playerIds.forEach(pid => {
      const username = tournament.participants.find(p => p.userId === pid)?.username || "Unknown";
      tableMap.set(pid, {
        id: pid,
        name: username,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        points: 0,
        form: [],
      });
    });

    const groupMatches = tournament.matches?.filter(m => m.round === 1 && m.group === groupName) || [];
    groupMatches.forEach(m => {
      if (m.status === "played") {
        const p1 = tableMap.get(m.player1Id);
        const p2 = tableMap.get(m.player2Id);
        const s1 = m.player1Score ?? 0;
        const s2 = m.player2Score ?? 0;

        if (p1) {
          p1.played++;
          p1.goalsFor += s1;
          p1.goalsAgainst += s2;
          if (m.winnerId === m.player1Id) {
            p1.won++;
            p1.points += 3;
            p1.form.push("W");
          } else if (m.winnerId === "draw") {
            p1.drawn++;
            p1.points += 1;
            p1.form.push("D");
          } else {
            p1.lost++;
            p1.form.push("L");
          }
        }

        if (p2) {
          p2.played++;
          p2.goalsFor += s2;
          p2.goalsAgainst += s1;
          if (m.winnerId === m.player2Id) {
            p2.won++;
            p2.points += 3;
            p2.form.push("W");
          } else if (m.winnerId === "draw") {
            p2.drawn++;
            p2.points += 1;
            p2.form.push("D");
          } else {
            p2.lost++;
            p2.form.push("L");
          }
        }
      }
    });

    const list = Array.from(tableMap.values());
    list.sort((a, b) => {
      const gdA = a.goalsFor - a.goalsAgainst;
      const gdB = b.goalsFor - b.goalsAgainst;
      return b.points - a.points || gdB - gdA || b.goalsFor - a.goalsFor;
    });

    return list.map((item, idx) => ({
      ...item,
      rank: idx + 1,
      form: item.form.slice(-5)
    }));
  };

  const getKnockoutMatchesOnly = (): Match[] => {
    return tournament.matches?.filter(m => m.round >= 2) || [];
  };

  const getGroupMatchesOnly = (): Match[] => {
    return tournament.matches?.filter(m => m.round === 1) || [];
  };

  const filteredFixturesList = tournament.matches?.filter(m => {
    if (filterGroup === "All") return true;
    if (filterGroup === "Knockout Stage") return m.round >= 2;
    return m.group === filterGroup && m.round === 1;
  }) || [];

  return (
    <div className="space-y-6">
      {/* Dynamic Tab Switcher */}
      <div className="flex border-b border-white/5 gap-4">
        {tournament.type === "League" && (
          <>
            <button
              onClick={() => setActiveTab("standings")}
              className={`pb-3 text-sm font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                activeTab === "standings"
                  ? "border-[var(--accent-cyan)] text-[var(--accent-cyan)]"
                  : "border-transparent text-zinc-500 hover:text-white"
              }`}
            >
              <I d={ic.chart} s={16} /> Standings Table
            </button>
            <button
              onClick={() => setActiveTab("fixtures")}
              className={`pb-3 text-sm font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                activeTab === "fixtures"
                  ? "border-[var(--accent-cyan)] text-[var(--accent-cyan)]"
                  : "border-transparent text-zinc-500 hover:text-white"
              }`}
            >
              <I d={ic.calendar} s={16} /> Fixtures
            </button>
          </>
        )}

        {tournament.type === "Cup" && (
          <>
            <button
              onClick={() => setActiveTab("bracket")}
              className={`pb-3 text-sm font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                activeTab === "bracket"
                  ? "border-[var(--accent-cyan)] text-[var(--accent-cyan)]"
                  : "border-transparent text-zinc-500 hover:text-white"
              }`}
            >
              <I d={ic.trophy} s={16} /> Bracket Tree
            </button>
            <button
              onClick={() => setActiveTab("fixtures")}
              className={`pb-3 text-sm font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                activeTab === "fixtures"
                  ? "border-[var(--accent-cyan)] text-[var(--accent-cyan)]"
                  : "border-transparent text-zinc-500 hover:text-white"
              }`}
            >
              <I d={ic.calendar} s={16} /> Match List
            </button>
          </>
        )}

        {tournament.type === "Group Stage + Knockout" && (
          <>
            <button
              onClick={() => setActiveTab("standings")}
              className={`pb-3 text-sm font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                activeTab === "standings"
                  ? "border-[var(--accent-cyan)] text-[var(--accent-cyan)]"
                  : "border-transparent text-zinc-500 hover:text-white"
              }`}
            >
              <I d={ic.chart} s={16} /> Group Tables
            </button>
            {tournament.drawStatus === "knockout" && (
              <button
                onClick={() => setActiveTab("bracket")}
                className={`pb-3 text-sm font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                  activeTab === "bracket"
                    ? "border-[var(--accent-cyan)] text-[var(--accent-cyan)]"
                    : "border-transparent text-zinc-500 hover:text-white"
                }`}
              >
                <I d={ic.trophy} s={16} /> Knockout Bracket
              </button>
            )}
            <button
              onClick={() => setActiveTab("fixtures")}
              className={`pb-3 text-sm font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                activeTab === "fixtures"
                  ? "border-[var(--accent-cyan)] text-[var(--accent-cyan)]"
                  : "border-transparent text-zinc-500 hover:text-white"
              }`}
            >
              <I d={ic.calendar} s={16} /> Match Schedule
            </button>
          </>
        )}
      </div>

      {/* Render Standings tab */}
      {activeTab === "standings" && (
        <div className="animate-[slide-up_.25s_ease-out]">
          {tournament.type === "League" ? (
            <LeagueStandings
              standings={computeLeagueStandings(tournament.matches)}
              fixtures={mapMatchesToFixtures(tournament.matches)}
            />
          ) : (
            // Group Stage Mode Standings
            <div className="space-y-8">
              <h3 className="text-lg font-bold flex items-center gap-2 text-zinc-300">
                <I d={ic.chart} c="text-[var(--accent-cyan)]" /> Group Stage Leaderboards
              </h3>
              
              <div className="grid md:grid-cols-2 gap-6">
                {tournament.groups?.map(group => {
                  const standings = getGroupStandings(group.name);

                  return (
                    <div key={group.name} className="rounded-2xl bg-[var(--surface)] border border-white/[0.04] p-5 space-y-3 shadow-lg">
                      <div className="flex justify-between items-center border-b border-white/5 pb-2.5">
                        <span className="font-bold text-sm text-[var(--accent-purple)]">{group.name}</span>
                        <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider">Top 2 Qualify</span>
                      </div>
                      
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead>
                            <tr className="text-zinc-500 uppercase tracking-widest text-[9px] border-b border-white/5 font-bold">
                              <th className="py-2 w-8 text-center">#</th>
                              <th className="py-2">Player</th>
                              <th className="py-2 text-center" title="Played">P</th>
                              <th className="py-2 text-center" title="Goal Diff">GD</th>
                              <th className="py-2 text-center text-[var(--accent-cyan)]" title="Points">Pts</th>
                            </tr>
                          </thead>
                          <tbody>
                            {standings.map((team, idx) => (
                              <tr key={team.id} className="border-b border-white/[0.02] last:border-0 font-medium">
                                <td className="py-2.5">
                                  <div className={`w-5 h-5 rounded flex items-center justify-center font-bold text-[10px] ${
                                    idx < 2 ? "bg-[var(--accent-cyan)]/25 text-[var(--accent-cyan)]" : "text-zinc-500"
                                  }`}>
                                    {idx + 1}
                                  </div>
                                </td>
                                <td className="py-2.5 font-bold text-zinc-200">{team.name}</td>
                                <td className="py-2.5 text-center text-zinc-400 font-mono">{team.played}</td>
                                <td className="py-2.5 text-center font-mono text-zinc-400">
                                  {(team.goalsFor - team.goalsAgainst) > 0 ? `+${team.goalsFor - team.goalsAgainst}` : team.goalsFor - team.goalsAgainst}
                                </td>
                                <td className="py-2.5 text-center font-black text-[var(--accent-cyan)] bg-[var(--accent-cyan)]/5 rounded">
                                  {team.points}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Render Bracket Tree tab */}
      {activeTab === "bracket" && (
        <div className="animate-[slide-up_.25s_ease-out]">
          {tournament.type === "Cup" ? (
            <TournamentBracket
              rounds={mapMatchesToBracketRounds(tournament.matches)}
              champion={getChampion(tournament.matches)}
            />
          ) : (
            // Knockout phase of Group Stage
            <div className="space-y-4">
              <h3 className="text-lg font-bold flex items-center gap-2 text-zinc-300">
                <I d={ic.trophy} c="text-[var(--accent-purple)]" /> Playoff Bracket
              </h3>
              <TournamentBracket
                rounds={mapMatchesToBracketRounds(getKnockoutMatchesOnly())}
                champion={getChampion(getKnockoutMatchesOnly())}
              />
            </div>
          )}
        </div>
      )}

      {/* Render Fixtures tab */}
      {activeTab === "fixtures" && (
        <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04] space-y-4 animate-[slide-up_.25s_ease-out]">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-white/5 pb-4">
            <div>
              <h3 className="text-base font-bold flex items-center gap-2">
                <I d={ic.calendar} c="text-[var(--accent-cyan)]" /> Match Schedule & Results
              </h3>
              <p className="text-xs text-zinc-500 mt-1">Real matches progress. Organizer updates these scores dynamically.</p>
            </div>

            {tournament.type === "Group Stage + Knockout" && (
              <div className="relative w-full sm:w-56">
                <select
                  value={filterGroup}
                  onChange={(e) => setFilterGroup(e.target.value)}
                  className="w-full pl-3 pr-10 py-2 rounded-xl bg-[var(--background)] border border-white/10 text-white focus:outline-none appearance-none text-xs font-bold"
                >
                  <option value="All">All Stages / Groups</option>
                  <option value="Knockout Stage">Knockout Stage</option>
                  {tournament.groups?.map(g => (
                    <option key={g.name} value={g.name}>{g.name}</option>
                  ))}
                </select>
                <I d={ic.down} s={14} c="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto pr-1">
            {filteredFixturesList.length === 0 ? (
              <div className="col-span-2 text-center py-12 text-zinc-500 text-xs">
                No fixtures match the selected stage filter.
              </div>
            ) : (
              filteredFixturesList.map(match => (
                <div key={match.id} className="p-4 rounded-xl bg-black/20 border border-white/[0.04] hover:border-white/10 transition-colors flex flex-col justify-between">
                  <div className="flex justify-between items-center text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-2">
                    <span>{match.roundName} {match.group && `• ${match.group}`}</span>
                    <span className={match.status === "played" ? "text-emerald-400" : "text-amber-500"}>
                      {match.status === "played" ? "Full Time" : "Pending"}
                    </span>
                  </div>

                  <div className="space-y-2 py-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className={`font-bold ${match.status === "played" && match.winnerId === match.player1Id ? "text-[var(--accent-cyan)]" : "text-zinc-300"}`}>
                        {match.player1Name}
                      </span>
                      <span className="font-mono font-bold px-2 bg-black/30 rounded text-zinc-200">
                        {match.status === "played" ? match.player1Score : "-"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className={`font-bold ${match.status === "played" && match.winnerId === match.player2Id ? "text-[var(--accent-cyan)]" : "text-zinc-300"}`}>
                        {match.player2Name}
                      </span>
                      <span className="font-mono font-bold px-2 bg-black/30 rounded text-zinc-200">
                        {match.status === "played" ? match.player2Score : "-"}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
