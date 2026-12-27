"use client";

import React from "react";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";

/* ── Types for Reusability ── */
export type BracketPlayer = {
  id: string;
  name: string;
  avatar?: string;
  score?: number;
  isWinner?: boolean;
};

export type BracketMatch = {
  id: string;
  player1: BracketPlayer | null;
  player2: BracketPlayer | null;
  status: "pending" | "live" | "completed";
};

export type BracketRound = {
  id: string;
  title: string;
  matches: BracketMatch[];
};

interface TournamentBracketProps {
  rounds: BracketRound[];
  champion?: BracketPlayer | null;
}


/* ── Player Row Component ── */
const PlayerRow = ({ player, isTop }: { player: BracketPlayer | null; isTop: boolean }) => {
  if (!player) {
    return (
      <div className={`flex items-center justify-between px-3 py-2 ${isTop ? "border-b border-white/[0.04]" : ""} bg-black/20 text-zinc-600 h-[42px]`}>
        <span className="text-sm font-medium text-zinc-600">TBD</span>
        <span className="font-mono text-sm opacity-50">-</span>
      </div>
    );
  }

  const isWinner = player.isWinner;
  
  return (
    <div className={`flex items-center justify-between px-3 py-2 ${isTop ? "border-b border-white/[0.04]" : ""} transition-colors h-[42px] ${isWinner ? "bg-[var(--accent-cyan)]/5" : "bg-black/20"}`}>
      <div className="flex items-center gap-2 overflow-hidden">
        <div className={`w-5 h-5 rounded-sm flex items-center justify-center text-[10px] font-bold shrink-0 ${isWinner ? "bg-[var(--accent-cyan)] text-black" : "bg-white/10 text-white"}`}>
          {player.avatar || player.name.charAt(0).toUpperCase()}
        </div>
        <span className={`text-sm font-medium truncate ${isWinner ? "text-white" : "text-zinc-400"}`}>
          {player.name}
        </span>
      </div>
      <span className={`font-mono text-sm ml-3 shrink-0 ${isWinner ? "text-[var(--accent-cyan)] font-bold" : "text-zinc-500"}`}>
        {player.score !== undefined ? player.score : "-"}
      </span>
    </div>
  );
};

/* ── Match Card Component ── */
const MatchNode = ({ match, roundIndex, isLastRound }: { match: BracketMatch; roundIndex: number; isLastRound: boolean }) => {
  return (
    <div className="relative flex items-center group w-64">
      {/* The Match Card */}
      <div className={`w-full relative z-10 rounded-lg border flex flex-col overflow-hidden transition-all duration-300 ${match.status === "live" ? "border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.15)] bg-red-500/5" : "border-white/[0.08] bg-[var(--surface)] hover:border-[var(--accent-cyan)]/40 hover:shadow-lg hover:shadow-cyan-500/5"}`}>
        
        {/* Status Indicator */}
        {match.status === "live" && (
          <div className="absolute top-0 right-0 px-2 py-0.5 bg-red-500 text-black text-[9px] font-bold uppercase tracking-wider rounded-bl-lg z-20">Live</div>
        )}
        
        <PlayerRow player={match.player1} isTop={true} />
        <PlayerRow player={match.player2} isTop={false} />
      </div>

      {/* Connectors (CSS) */}
      {/* We use pseudo-elements to draw the tree lines to the next match */}
      {!isLastRound && (
        <>
          {/* Horizontal line coming out of the right */}
          <div className="absolute right-[-24px] top-1/2 w-6 h-[2px] bg-white/[0.08] group-hover:bg-[var(--accent-cyan)]/40 transition-colors" />
          
          {/* Vertical connector line (handled by the parent column CSS for even spacing, 
              but we can draw the vertical half-lines here based on odd/even pseudo-classes if mapped, 
              or simpler: let the parent handle the right-side bracket borders) */}
        </>
      )}
    </div>
  );
};

/* ── Main Export ── */
export default function TournamentBracket({ rounds, champion }: TournamentBracketProps) {
  if (!rounds || rounds.length === 0) return null;

  return (
    <div className="w-full overflow-x-auto pb-8 hide-scrollbar cursor-grab active:cursor-grabbing">
      <div className="min-w-max flex items-stretch gap-12 p-8 bg-[var(--background)] relative">
        
        {rounds.map((round, rIndex) => {
          const isLastRound = rIndex === rounds.length - 1;
          
          return (
            <div key={round.id} className="flex flex-col relative">
              {/* Round Header */}
              <div className="text-center mb-6">
                <h3 className="text-sm font-bold uppercase tracking-widest text-[var(--accent-purple)]">{round.title}</h3>
                <p className="text-xs text-zinc-500 mt-1">{round.matches.length} Match{round.matches.length !== 1 ? 'es' : ''}</p>
              </div>

              {/* Matches Column */}
              <div className="flex-1 flex flex-col justify-around gap-6 relative">
                {round.matches.map((match, mIndex) => {
                  const isEven = mIndex % 2 === 0;
                  
                  return (
                    <div key={match.id} className="relative flex items-center justify-center flex-1">
                      <MatchNode match={match} roundIndex={rIndex} isLastRound={isLastRound} />
                      
                      {/* Vertical connector drawing logic for standard power-of-2 brackets */}
                      {!isLastRound && (
                        <div 
                          className={`absolute right-[-24px] w-[24px] border-r-[2px] border-white/[0.08] ${isEven ? "border-t-[2px] top-1/2 h-[50%]" : "border-b-[2px] bottom-1/2 h-[50%]"}`} 
                          style={{
                            // Fix heights to span exactly to the next match
                            // Since flex space-around handles spacing, 50% height with top/bottom anchors draws perfect brackets.
                            transform: isEven ? "translateY(-1px)" : "translateY(1px)",
                            borderTopRightRadius: isEven ? "6px" : "0",
                            borderBottomRightRadius: !isEven ? "6px" : "0",
                          }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* ── Champion Node ── */}
        <div className="flex flex-col justify-center relative pl-12">
          {/* Connector to champion */}
          <div className="absolute left-[-24px] top-1/2 w-12 h-[2px] bg-[var(--accent-cyan)]/40" />
          
          <div className="text-center mb-6">
            <h3 className="text-sm font-bold uppercase tracking-widest text-[var(--accent-cyan)]">Champion</h3>
            <p className="text-xs text-zinc-500 mt-1">Winner</p>
          </div>

          <div className="relative group">
            {/* Glow */}
            <div className="absolute -inset-4 bg-gradient-to-r from-[var(--accent-cyan)]/30 to-[var(--accent-purple)]/30 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
            
            <div className="relative z-10 w-64 p-6 rounded-2xl bg-gradient-to-br from-[var(--surface)] to-[var(--surface-2)] border border-[var(--accent-cyan)]/30 flex flex-col items-center shadow-2xl shadow-cyan-500/10 transition-transform hover:-translate-y-1">
              <div className="w-16 h-16 rounded-full bg-gradient-to-r from-[var(--accent-cyan)] to-[var(--accent-purple)] p-1 flex items-center justify-center mb-4 shadow-lg">
                <div className="w-full h-full bg-black rounded-full flex items-center justify-center">
                  {champion ? (
                    <span className="text-2xl font-bold text-white">{champion.avatar || champion.name.charAt(0)}</span>
                  ) : (
                    <I d={ic.trophy} s={24} c="text-[var(--accent-cyan)]" />
                  )}
                </div>
              </div>
              
              <h4 className="text-xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-zinc-400 mb-1">
                {champion ? champion.name : "TBD"}
              </h4>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-cyan)] uppercase tracking-wider">
                <I d={ic.trophy} s={14} /> Tournament Winner
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
