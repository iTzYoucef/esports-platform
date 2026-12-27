"use client";
import { useState } from "react";
import Link from "next/link";
import Form from "@/components/ui/Form";
import Shared from "@/components/morph/Shared";
import PlayerToken from "@/components/ui/PlayerToken";

type Player = {
  id: string; rank: number; name: string; country: string; rating: number; points: number;
  played: number; wins: number; draws: number; losses: number; titles: number; form: ("W" | "D" | "L")[];
};

export default function LeaderboardClient({ players }: { players: Player[] }) {
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState("");
  const countries = [...new Set(players.map((p) => p.country))].sort();
  const shown = players.filter((p) => (!country || p.country === country) && p.name.toLowerCase().includes(search.trim().toLowerCase()));
  const field = "min-h-11 rounded-lg bg-deep px-4 placeholder:text-zinc-500";

  return (
    <main className="wrap flex-1 py-8">
      <div className="flex flex-col gap-3 sm:flex-row">
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a player" aria-label="Find a player" className={`${field} sm:w-72`} />
        <select value={country} onChange={(e) => setCountry(e.target.value)} aria-label="Country" className={field}>
          <option value="">All countries</option>
          {countries.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full text-left">
          <thead className="border-b-2 border-chalk text-sm text-zinc-400">
            <tr>
              <th className="w-12 py-3 font-medium">Rank</th>
              <th className="px-3 py-3 font-medium">Player</th>
              <th className="px-3 py-3 text-right font-medium">Rating</th>
              <th className="hidden px-3 py-3 text-right font-medium md:table-cell">Played</th>
              <th className="hidden px-3 py-3 text-right font-medium md:table-cell">Won</th>
              <th className="hidden px-3 py-3 text-right font-medium md:table-cell">Drawn</th>
              <th className="hidden px-3 py-3 text-right font-medium md:table-cell">Lost</th>
              <th className="hidden px-3 py-3 text-right font-medium lg:table-cell">Points</th>
              <th className="hidden px-3 py-3 text-right font-medium lg:table-cell">Titles</th>
              <th className="hidden py-3 pl-6 font-medium sm:table-cell">Last five</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {shown.map((p) => (
              <tr key={p.id} className="relative hover:bg-white/5">
                <td className="py-3.5 text-lg font-semibold">{p.played ? p.rank : <span className="text-zinc-400" title="Not ranked until the first match">–</span>}</td>
                <td className="px-3 py-3.5">
                  <div className="flex items-center gap-3">
                    <PlayerToken name={p.name} size={36} />
                    <div className="min-w-0">
                      <Link href={`/players/${p.id}`} className="font-semibold after:absolute after:inset-0"><Shared name={`player-${p.id}`}><span className="inline-block">{p.name}</span></Shared></Link>
                      <div className="text-sm text-zinc-400">{p.country}</div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3.5 text-right text-xl font-bold text-accent-cyan">{p.rating}</td>
                <td className="hidden px-3 text-right md:table-cell">{p.played}</td>
                <td className="hidden px-3 text-right md:table-cell">{p.wins}</td>
                <td className="hidden px-3 text-right md:table-cell">{p.draws}</td>
                <td className="hidden px-3 text-right md:table-cell">{p.losses}</td>
                <td className="hidden px-3 text-right lg:table-cell">{p.points}</td>
                <td className="hidden px-3 text-right lg:table-cell">{p.titles}</td>
                <td className="hidden pl-6 sm:table-cell"><Form results={p.form} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="py-16 text-center text-lg text-zinc-300">{players.length ? "No player matches that." : "No players have signed up yet."}</p>}
      </div>
    </main>
  );
}
