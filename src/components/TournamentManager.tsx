"use client";
import { useState } from "react";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";
import { Tournament, TournamentStatus, ParticipantStatus, TournamentBranding, Match } from "@/lib/tournament-store";

interface Props {
  initialTournament: Tournament;
}

export default function TournamentManager({ initialTournament }: Props) {
  const [tournament, setTournament] = useState<Tournament>(initialTournament);
  const [activeTab, setActiveTab] = useState<"settings" | "branding" | "matches">("settings");
  
  // Settings Form State
  const [rules, setRules] = useState(tournament.rules);
  const [status, setStatus] = useState<TournamentStatus>(tournament.status);
  
  // Branding Form State
  const [primaryColor, setPrimaryColor] = useState(tournament.branding?.primaryColor || "#00f0ff");
  const [accentColor, setAccentColor] = useState(tournament.branding?.accentColor || "#9d4edd");
  const [titleStyle, setTitleStyle] = useState<"standard" | "neon" | "metallic" | "cyberpunk">(tournament.branding?.titleStyle || "standard");
  const [coverImage, setCoverImage] = useState<string>(tournament.coverImage || "/images/cup-banner.jpg");
  const [sponsorLogos, setSponsorLogos] = useState<string[]>(tournament.branding?.sponsorLogos || []);

  // Match management state
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);
  const [p1Score, setP1Score] = useState("");
  const [p2Score, setP2Score] = useState("");
  const [penaltyWinnerId, setPenaltyWinnerId] = useState("");
  const [filterRound, setFilterRound] = useState("All");

  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ text: "", type: "" });
  const [actionUserId, setActionUserId] = useState<string | null>(null);

  const handleUpdateDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg({ text: "", type: "" });

    try {
      const res = await fetch("/api/tournaments/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentId: tournament.id,
          updates: { rules, status },
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to update details");
      }

      setTournament(data.tournament);
      setMsg({ text: "Tournament details updated successfully!", type: "success" });
    } catch (err: any) {
      setMsg({ text: err.message || "An error occurred.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg({ text: "", type: "" });

    const brandingUpdates: TournamentBranding = {
      primaryColor,
      accentColor,
      titleStyle,
      sponsorLogos,
    };

    try {
      const res = await fetch("/api/tournaments/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentId: tournament.id,
          updates: { 
            branding: brandingUpdates,
            coverImage: coverImage
          },
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to update branding settings");
      }

      setTournament(data.tournament);
      setMsg({ text: "Branding settings saved successfully!", type: "success" });
    } catch (err: any) {
      setMsg({ text: err.message || "An error occurred.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, isSponsor = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setMsg({ text: "Image size must be smaller than 2MB.", type: "error" });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      if (isSponsor) {
        setSponsorLogos(prev => [...prev, base64String]);
      } else {
        setCoverImage(base64String);
      }
    };
    reader.readAsDataURL(file);
  };

  const removeSponsor = (indexToRemove: number) => {
    setSponsorLogos(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleParticipantStatus = async (userId: string, newStatus: ParticipantStatus) => {
    setActionUserId(userId);
    setMsg({ text: "", type: "" });

    try {
      const res = await fetch("/api/tournaments/manage-participant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentId: tournament.id,
          userId,
          status: newStatus,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to update participant");
      }

      setTournament(data.tournament);
    } catch (err: any) {
      setMsg({ text: err.message || "An error occurred.", type: "error" });
    } finally {
      setActionUserId(null);
    }
  };

  // Draw and Match actions
  const handleGenerateDraw = async () => {
    setLoading(true);
    setMsg({ text: "", type: "" });

    try {
      const res = await fetch("/api/tournaments/draw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentId: tournament.id,
          drawType: "random",
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to generate draw");
      }

      setTournament(data.tournament);
      setMsg({ text: "Tournament draw and matchups successfully generated!", type: "success" });
    } catch (err: any) {
      setMsg({ text: err.message || "An error occurred.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveMatchScore = async (match: Match) => {
    if (p1Score === "" || p2Score === "") {
      setMsg({ text: "Please enter scores for both players", type: "error" });
      return;
    }

    setLoading(true);
    setMsg({ text: "", type: "" });

    const s1 = parseInt(p1Score, 10);
    const s2 = parseInt(p2Score, 10);
    let winner = "";

    const isKnockoutMatch = tournament.type === "Cup" || tournament.drawStatus === "knockout";

    if (s1 > s2) {
      winner = match.player1Id;
    } else if (s2 > s1) {
      winner = match.player2Id;
    } else {
      // Tie
      if (isKnockoutMatch) {
        if (!penaltyWinnerId) {
          setMsg({ text: "For knockout matches, please select a winner for the draw (e.g. penalties)", type: "error" });
          setLoading(false);
          return;
        }
        winner = penaltyWinnerId;
      } else {
        winner = "draw";
      }
    }

    try {
      const res = await fetch("/api/tournaments/match-result", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentId: tournament.id,
          matchId: match.id,
          score1: s1,
          score2: s2,
          winnerId: winner,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to submit result");
      }

      setTournament(data.tournament);
      setEditingMatchId(null);
      setP1Score("");
      setP2Score("");
      setPenaltyWinnerId("");
      setMsg({ text: "Match score recorded successfully!", type: "success" });
    } catch (err: any) {
      setMsg({ text: err.message || "An error occurred.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateKnockout = async () => {
    setLoading(true);
    setMsg({ text: "", type: "" });

    try {
      const res = await fetch("/api/tournaments/advance-knockout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentId: tournament.id,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to advance tournament");
      }

      setTournament(data.tournament);
      setMsg({ text: "Knockout Stage generated! Groups resolved successfully.", type: "success" });
    } catch (err: any) {
      setMsg({ text: err.message || "An error occurred.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  // Helpers to get unique rounds for filter
  const getUniqueRounds = () => {
    if (!tournament.matches) return [];
    const rounds = new Set<string>();
    tournament.matches.forEach(m => {
      rounds.add(m.roundName + (m.group ? ` (${m.group})` : ""));
    });
    return Array.from(rounds);
  };

  const matchesFiltered = tournament.matches?.filter(m => {
    if (filterRound === "All") return true;
    const matchRoundLabel = m.roundName + (m.group ? ` (${m.group})` : "");
    return matchRoundLabel === filterRound;
  }) || [];

  const approvedPlayersCount = tournament.participants.filter(p => p.status === "approved").length;

  return (
    <div className="space-y-6">
      {/* Tab Switcher */}
      <div className="flex border-b border-white/5 gap-4">
        <button
          onClick={() => { setActiveTab("settings"); setMsg({ text: "", type: "" }); }}
          className={`pb-4 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "settings"
              ? "border-[var(--accent-cyan)] text-[var(--accent-cyan)]"
              : "border-transparent text-zinc-500 hover:text-white"
          }`}
        >
          <I d={ic.shield} s={16} /> Settings
        </button>
        <button
          onClick={() => { setActiveTab("branding"); setMsg({ text: "", type: "" }); }}
          className={`pb-4 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "branding"
              ? "border-[var(--accent-cyan)] text-[var(--accent-cyan)]"
              : "border-transparent text-zinc-500 hover:text-white"
          }`}
        >
          <I d={ic.star} s={16} /> Visual Branding
        </button>
        <button
          onClick={() => { setActiveTab("matches"); setMsg({ text: "", type: "" }); }}
          className={`pb-4 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "matches"
              ? "border-[var(--accent-cyan)] text-[var(--accent-cyan)]"
              : "border-transparent text-zinc-500 hover:text-white"
          }`}
        >
          <I d={ic.trophy} s={16} /> Draw & Match Results
        </button>
      </div>

      {msg.text && (
        <div className={`p-4 rounded-xl text-sm font-semibold border ${
          msg.type === "success" 
            ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
            : "bg-red-500/10 border-red-500/20 text-red-400"
        }`}>
          {msg.text}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-8 animate-[slide-up_.3s_ease-out]">
        
        {/* Left Columns */}
        <div className="lg:col-span-2 space-y-6">
          {activeTab === "settings" && (
            <>
              {/* Settings Form */}
              <form onSubmit={handleUpdateDetails} className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04] space-y-6">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <I d={ic.shield} s={18} c="text-[var(--accent-cyan)]" /> Settings & Status
                </h2>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Tournament Status</label>
                    <div className="relative">
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as TournamentStatus)}
                        className="w-full px-4 py-3 rounded-xl bg-[var(--background)] border border-white/10 text-white focus:outline-none focus:border-[var(--accent-cyan)]/50 appearance-none text-sm"
                      >
                        <option value="registration">Registration Open</option>
                        <option value="active">Active / In Progress</option>
                        <option value="completed">Completed / Finished</option>
                      </select>
                      <I d={ic.down} s={16} c="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Match Format (Read-Only)</label>
                    <div className="px-4 py-3 rounded-xl bg-white/[0.02] border border-white/5 text-zinc-400 text-sm">
                      {tournament.matchFormat}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Tournament Rules</label>
                  <textarea
                    rows={6}
                    value={rules}
                    onChange={(e) => setRules(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[var(--background)] border border-white/10 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[var(--accent-cyan)]/50 focus:ring-1 focus:ring-[var(--accent-cyan)]/20 transition-all resize-none text-sm"
                  />
                </div>

                <button 
                  type="submit" 
                  disabled={loading}
                  className="px-5 py-3 rounded-xl bg-gradient-to-r from-[var(--accent-cyan)] to-[var(--accent-purple)] text-black font-bold text-sm hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2 shadow-lg"
                >
                  {loading ? (
                    <><I d={ic.spin} s={16} c="animate-spin" /> Saving Changes...</>
                  ) : (
                    <><I d={ic.check} s={16} /> Save Settings</>
                  )}
                </button>
              </form>

              {/* Tournament Info Summary Card */}
              <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04] grid sm:grid-cols-3 gap-6 text-sm text-zinc-400">
                <div>
                  <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">Max Capacity</p>
                  <p className="text-white font-bold font-mono">{tournament.maxPlayers} Players</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">Deadline Date</p>
                  <p className="text-white font-bold font-mono">{tournament.registrationDeadline}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">Tournament Type</p>
                  <p className="text-white font-bold font-mono">{tournament.type}</p>
                </div>
              </div>
            </>
          )}

          {activeTab === "branding" && (
            <>
              {/* Branding Customizer Form */}
              <form onSubmit={handleUpdateBranding} className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04] space-y-6">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <I d={ic.star} s={18} c="text-[var(--accent-cyan)]" /> Visual Styling
                </h2>

                <div className="grid sm:grid-cols-2 gap-6">
                  {/* Colors */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Primary Color</label>
                      <div className="flex gap-3">
                        <input
                          type="color"
                          value={primaryColor}
                          onChange={(e) => setPrimaryColor(e.target.value)}
                          className="w-10 h-10 rounded-lg cursor-pointer bg-transparent border-0"
                        />
                        <input
                          type="text"
                          value={primaryColor}
                          onChange={(e) => setPrimaryColor(e.target.value)}
                          className="flex-1 px-4 py-2 rounded-xl bg-[var(--background)] border border-white/10 text-white focus:outline-none focus:border-[var(--accent-cyan)]/50 text-sm font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Accent/Secondary Color</label>
                      <div className="flex gap-3">
                        <input
                          type="color"
                          value={accentColor}
                          onChange={(e) => setAccentColor(e.target.value)}
                          className="w-10 h-10 rounded-lg cursor-pointer bg-transparent border-0"
                        />
                        <input
                          type="text"
                          value={accentColor}
                          onChange={(e) => setAccentColor(e.target.value)}
                          className="flex-1 px-4 py-2 rounded-xl bg-[var(--background)] border border-white/10 text-white focus:outline-none focus:border-[var(--accent-cyan)]/50 text-sm font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Title Style */}
                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Tournament Title Style</label>
                    <div className="relative mb-4">
                      <select
                        value={titleStyle}
                        onChange={(e) => setTitleStyle(e.target.value as any)}
                        className="w-full px-4 py-3 rounded-xl bg-[var(--background)] border border-white/10 text-white focus:outline-none focus:border-[var(--accent-cyan)]/50 appearance-none text-sm font-bold"
                      >
                        <option value="standard">Standard Bold</option>
                        <option value="neon">Neon Glow Effect</option>
                        <option value="metallic">Metallic Gold/Silver</option>
                        <option value="cyberpunk">Cyberpunk Glitch Gradient</option>
                      </select>
                      <I d={ic.down} s={16} c="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
                    </div>
                  </div>
                </div>

                {/* Banner & Sponsors */}
                <div className="grid sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Tournament Banner</label>
                    <div className="relative group border-2 border-dashed border-white/10 hover:border-white/20 rounded-xl p-4 transition-colors text-center cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileChange(e, false)}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                      />
                      <I d={ic.edit} s={20} c="text-zinc-500 group-hover:text-white mx-auto mb-2" />
                      <p className="text-xs font-semibold text-zinc-400 group-hover:text-white">Choose New Cover Banner</p>
                      <p className="text-[10px] text-zinc-600 mt-1">Recommended: 1200x400 px (Max 2MB)</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Add Sponsor Logo</label>
                    <div className="relative group border-2 border-dashed border-white/10 hover:border-white/20 rounded-xl p-4 transition-colors text-center cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileChange(e, true)}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                      />
                      <I d={ic.plus} s={20} c="text-zinc-500 group-hover:text-white mx-auto mb-2" />
                      <p className="text-xs font-semibold text-zinc-400 group-hover:text-white">Add New Sponsor Logo</p>
                      <p className="text-[10px] text-zinc-600 mt-1">PNG format recommended (Max 1MB)</p>
                    </div>
                  </div>
                </div>

                {/* Sponsor Logos Tray */}
                {sponsorLogos.length > 0 && (
                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">Sponsors ({sponsorLogos.length})</label>
                    <div className="flex flex-wrap gap-3">
                      {sponsorLogos.map((logo, idx) => (
                        <div key={idx} className="relative group w-12 h-12 bg-white/5 border border-white/10 rounded-xl p-1 flex items-center justify-center">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={logo} alt="Sponsor" className="max-w-full max-h-full object-contain rounded-lg" />
                          <button
                            type="button"
                            onClick={() => removeSponsor(idx)}
                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-500 text-black font-black text-[10px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg shadow-black/50"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <button 
                  type="submit" 
                  disabled={loading}
                  className="px-5 py-3 rounded-xl bg-gradient-to-r from-[var(--accent-cyan)] to-[var(--accent-purple)] text-black font-bold text-sm hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2 shadow-lg"
                >
                  {loading ? (
                    <><I d={ic.spin} s={16} c="animate-spin" /> Saving Changes...</>
                  ) : (
                    <><I d={ic.check} s={16} /> Save Branding Settings</>
                  )}
                </button>
              </form>
            </>
          )}

          {activeTab === "matches" && (
            <div className="space-y-6">
              {/* Draw generation triggers */}
              {!tournament.drawStatus || tournament.drawStatus === "none" ? (
                <div className="p-8 rounded-2xl bg-[var(--surface)] border border-white/[0.04] text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-[var(--accent-purple)]/10 border border-[var(--accent-purple)]/20 flex items-center justify-center mx-auto text-3xl">
                    🎲
                  </div>
                  <h3 className="text-lg font-bold">Generate Tournament Draw</h3>
                  <p className="text-zinc-400 text-sm max-w-md mx-auto">
                    Approved Players: <span className="font-bold text-white font-mono">{approvedPlayersCount} / {tournament.maxPlayers}</span>. 
                    {approvedPlayersCount < 2 
                      ? " You need at least 2 approved players to generate the fixtures draw." 
                      : " Ready to generate brackets/fixtures. Once drawn, players can view their matchups and scores can be entered."}
                  </p>
                  
                  <button
                    onClick={handleGenerateDraw}
                    disabled={loading || approvedPlayersCount < 2}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-[var(--accent-cyan)] to-[var(--accent-purple)] text-black font-bold hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:scale-100 disabled:pointer-events-none transition-all"
                  >
                    {loading ? "Generating Draw..." : "Generate Matches (Random Draw)"}
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Advance to Knockout stage trigger for Group Stage Mode */}
                  {tournament.type === "Group Stage + Knockout" && tournament.drawStatus === "generated" && (
                    <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04] flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="text-left">
                        <h4 className="text-sm font-bold text-white">Group Stage Progression</h4>
                        <p className="text-xs text-zinc-500 mt-1">If all group stage matches have finished playing, advance to generate the visual knockout bracket.</p>
                      </div>
                      <button
                        onClick={handleGenerateKnockout}
                        disabled={loading}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-black font-black text-xs hover:scale-105 transition-all shrink-0"
                      >
                        Generate Knockout Bracket
                      </button>
                    </div>
                  )}

                  {/* Fixtures / Match list editing */}
                  <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04] space-y-4">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                      <h3 className="text-base font-bold flex items-center gap-2">
                        <I d={ic.trophy} c="text-[var(--accent-cyan)]" /> Match Schedule & Results
                      </h3>

                      {/* Filter by Round */}
                      <div className="relative w-full sm:w-60">
                        <select
                          value={filterRound}
                          onChange={(e) => setFilterRound(e.target.value)}
                          className="w-full pl-4 pr-10 py-2 rounded-xl bg-[var(--background)] border border-white/10 text-white focus:outline-none appearance-none text-xs"
                        >
                          <option value="All">All Rounds / Groups</option>
                          {getUniqueRounds().map(r => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                        <I d={ic.down} s={14} c="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
                      </div>
                    </div>

                    <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                      {matchesFiltered.map(match => {
                        const isEditing = editingMatchId === match.id;
                        const isKnockout = tournament.type === "Cup" || tournament.drawStatus === "knockout";

                        return (
                          <div 
                            key={match.id} 
                            className={`p-4 rounded-xl border transition-all ${
                              match.status === "played" 
                                ? "bg-black/25 border-white/5 opacity-80" 
                                : "bg-white/[0.02] border-white/10"
                            }`}
                          >
                            {/* Match Header (Round name) */}
                            <div className="flex justify-between items-center text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-2">
                              <span>{match.roundName} {match.group && `• ${match.group}`}</span>
                              <span className={match.status === "played" ? "text-emerald-400" : "text-zinc-600"}>
                                {match.status === "played" ? "Completed" : "Pending"}
                              </span>
                            </div>

                            {/* Matchup names & scores */}
                            <div className="flex items-center justify-between gap-4 text-sm py-1">
                              <div className="flex-1 flex items-center justify-between">
                                <span className={`font-bold ${match.winnerId === match.player1Id ? "text-[var(--accent-cyan)]" : "text-zinc-300"}`}>
                                  {match.player1Name}
                                </span>
                                {match.status === "played" && !isEditing && (
                                  <span className="font-mono font-bold text-lg px-2 bg-black/40 rounded text-zinc-200">
                                    {match.player1Score}
                                  </span>
                                )}
                              </div>

                              <span className="text-xs text-zinc-600 font-bold font-mono">VS</span>

                              <div className="flex-1 flex items-center justify-between flex-row-reverse">
                                <span className={`font-bold ${match.winnerId === match.player2Id ? "text-[var(--accent-cyan)]" : "text-zinc-300"}`}>
                                  {match.player2Name}
                                </span>
                                {match.status === "played" && !isEditing && (
                                  <span className="font-mono font-bold text-lg px-2 bg-black/40 rounded text-zinc-200">
                                    {match.player2Score}
                                  </span>
                                )}
                              </div>

                              {/* Action Trigger */}
                              {!isEditing && (
                                <button
                                  onClick={() => {
                                    setEditingMatchId(match.id);
                                    setP1Score(match.player1Score?.toString() || "");
                                    setP2Score(match.player2Score?.toString() || "");
                                    setPenaltyWinnerId(match.winnerId || "");
                                  }}
                                  disabled={match.player1Id === "TBD" || match.player2Id === "TBD" || match.player1Id === "BYE" || match.player2Id === "BYE"}
                                  className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-white/20 text-xs font-bold transition-all disabled:opacity-30 disabled:pointer-events-none"
                                >
                                  {match.status === "played" ? "Edit" : "Enter Score"}
                                </button>
                              )}
                            </div>

                            {/* Score Editor Panel */}
                            {isEditing && (
                              <div className="mt-4 pt-4 border-t border-white/5 grid sm:grid-cols-3 gap-4 animate-[slide-up_.2s_ease-out]">
                                <div>
                                  <label className="block text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-1.5">{match.player1Name} Score</label>
                                  <input
                                    type="number"
                                    min="0"
                                    value={p1Score}
                                    onChange={(e) => setP1Score(e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg bg-[var(--background)] border border-white/10 text-white font-mono text-center text-sm"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-1.5">{match.player2Name} Score</label>
                                  <input
                                    type="number"
                                    min="0"
                                    value={p2Score}
                                    onChange={(e) => setP2Score(e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg bg-[var(--background)] border border-white/10 text-white font-mono text-center text-sm"
                                  />
                                </div>

                                {/* Penalities winner selector if draws not allowed in cup */}
                                {isKnockout && p1Score !== "" && p2Score !== "" && parseInt(p1Score) === parseInt(p2Score) ? (
                                  <div>
                                    <label className="block text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-1.5">Winner (Draw)</label>
                                    <select
                                      value={penaltyWinnerId}
                                      onChange={(e) => setPenaltyWinnerId(e.target.value)}
                                      className="w-full px-3 py-2 rounded-lg bg-[var(--background)] border border-white/10 text-white text-xs font-bold"
                                    >
                                      <option value="">Select Winner</option>
                                      <option value={match.player1Id}>{match.player1Name}</option>
                                      <option value={match.player2Id}>{match.player2Name}</option>
                                    </select>
                                  </div>
                                ) : (
                                  <div className="flex items-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleSaveMatchScore(match)}
                                      className="flex-1 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs transition-colors"
                                    >
                                      Save
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingMatchId(null)}
                                      className="flex-1 py-2 rounded-lg bg-zinc-800 text-zinc-400 hover:text-white font-bold text-xs transition-colors"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                )}

                                {isKnockout && p1Score !== "" && p2Score !== "" && parseInt(p1Score) === parseInt(p2Score) && (
                                  <div className="col-span-full flex gap-2 justify-end">
                                    <button
                                      type="button"
                                      onClick={() => handleSaveMatchScore(match)}
                                      className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs transition-colors"
                                    >
                                      Save Result
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingMatchId(null)}
                                      className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-400 hover:text-white font-bold text-xs transition-colors"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Participant Management */}
        <div className="lg:col-span-1 p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04] flex flex-col h-fit">
          <h2 className="text-base font-bold flex items-center gap-2 mb-6">
            <I d={ic.users} s={18} c="text-[var(--accent-purple)]" /> Participants
            <span className="ml-auto text-xs font-bold text-zinc-400 font-mono">
              {tournament.participants.filter(p => p.status === "approved").length} / {tournament.maxPlayers}
            </span>
          </h2>

          {tournament.participants.length === 0 ? (
            <div className="text-center py-12 text-zinc-500 text-xs">
              <I d={ic.users} s={24} c="mx-auto mb-3 text-zinc-600" />
              No registration requests yet. Share the tournament link with players.
            </div>
          ) : (
            <div className="space-y-4 max-h-[480px] overflow-y-auto pr-1">
              {tournament.participants.map((p) => (
                <div key={p.userId} className="p-3.5 rounded-xl bg-black/20 border border-white/[0.04] flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center font-bold text-[10px] shrink-0">
                      {p.username.charAt(0).toUpperCase()}
                    </div>
                    <span className="font-bold text-zinc-200 truncate">{p.username}</span>
                  </div>

                  <div className="flex items-center shrink-0 gap-2">
                    {p.status === "pending" ? (
                      <>
                        <button
                          onClick={() => handleParticipantStatus(p.userId, "approved")}
                          disabled={actionUserId !== null || tournament.drawStatus === "generated" || tournament.drawStatus === "knockout"}
                          className="px-2.5 py-1 rounded bg-emerald-500 text-black font-bold text-xs hover:bg-emerald-400 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleParticipantStatus(p.userId, "rejected")}
                          disabled={actionUserId !== null || tournament.drawStatus === "generated" || tournament.drawStatus === "knockout"}
                          className="px-2.5 py-1 rounded bg-zinc-800 text-zinc-400 hover:text-red-400 font-bold text-xs hover:bg-red-500/10 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                        >
                          Reject
                        </button>
                      </>
                    ) : (
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                        p.status === "approved" 
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" 
                          : "bg-red-500/10 text-red-400 border border-red-500/20"
                      }`}>
                        {p.status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
