"use client";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";
import type { AdminUser as User } from "@/lib/auth-store";
import { Tournament } from "@/lib/tournament-store";
import { SiteSettings } from "@/lib/settings-store";

interface Props {
  initialUsers: User[];
  initialTournaments: Tournament[];
  initialSettings: SiteSettings;
}

type TabType = "tournaments" | "users" | "settings";

export default function AdminDashboardContent({ initialUsers, initialTournaments, initialSettings }: Props) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>("tournaments");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Data States
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [tournaments, setTournaments] = useState<Tournament[]>(initialTournaments);
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  
  // Interaction States
  const [search, setSearch] = useState("");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  
  // Settings Form States
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSuccess, setSettingsSuccess] = useState("");
  const [settingsError, setSettingsError] = useState("");

  const handleLogout = async () => {
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (res.ok) {
        router.push("/login");
        router.refresh();
      }
    } catch (e) {
      console.error("Logout failed", e);
    }
  };

  const handleToggleBan = async (userId: string) => {
    setLoadingId(userId);
    setError("");
    try {
      const res = await fetch("/api/admin/users/toggle-ban", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update user ban status");

      setUsers(users.map(u => u.id === userId ? { ...u, status: u.status === "Banned" ? "Active" : "Banned" } : u));
    } catch (err: any) {
      setError(err.message || "An error occurred.");
    } finally {
      setLoadingId(null);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm("Are you sure you want to delete this user? This action is permanent.")) return;
    setLoadingId(userId);
    setError("");
    try {
      const res = await fetch("/api/admin/users/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete user");

      setUsers(users.filter(u => u.id !== userId));
    } catch (err: any) {
      setError(err.message || "An error occurred.");
    } finally {
      setLoadingId(null);
    }
  };

  const handleDeleteTournament = async (tournamentId: string) => {
    if (!confirm("Are you sure you want to delete this tournament? This action cannot be undone.")) return;
    setLoadingId(tournamentId);
    setError("");
    try {
      const res = await fetch("/api/tournaments/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tournamentId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete tournament");

      setTournaments(tournaments.filter(t => t.id !== tournamentId));
    } catch (err: any) {
      setError(err.message || "An error occurred.");
    } finally {
      setLoadingId(null);
    }
  };

  // Image upload base64 converter helper
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, key: "siteLogo" | "favicon" | "heroBanner") => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setSettings(prev => ({
        ...prev,
        [key]: reader.result as string
      }));
    };
    reader.readAsDataURL(file);
  };

  // Settings Save Handler
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSuccess("");
    setSettingsError("");

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updates: settings }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save settings");

      setSettingsSuccess("Global site settings updated successfully!");
      router.refresh();
      
      // Auto-clear success message after 4s
      setTimeout(() => {
        setSettingsSuccess("");
      }, 4000);
    } catch (err: any) {
      setSettingsError(err.message || "An error occurred while saving settings.");
    } finally {
      setSavingSettings(false);
    }
  };

  // Calculations
  const totalUsersCount = users.length;
  const activeTourneysCount = tournaments.filter(t => t.status === "registration" || t.status === "active").length;
  const totalMatchesCount = tournaments.flatMap(t => t.matches || []).filter(m => m.status === "played" && m.player1Id !== "BYE" && m.player2Id !== "BYE").length;
  const bannedUsersCount = users.filter(u => u.status === "Banned").length;

  // Filters
  const filteredTournaments = tournaments.filter(t => 
    t.name.toLowerCase().includes(search.toLowerCase()) || 
    t.type.toLowerCase().includes(search.toLowerCase()) ||
    t.id.toLowerCase().includes(search.toLowerCase())
  );

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(search.toLowerCase()) || 
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[var(--background)] text-white flex w-full">
      {/* ── Mobile Sidebar Overlay ── */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/60 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* ── Sidebar ── */}
      <aside className={`fixed md:sticky top-0 left-0 h-screen w-64 bg-[var(--surface)] border-r border-white/[0.04] z-50 transform transition-transform duration-300 flex flex-col shrink-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}>
        <div className="h-16 flex items-center justify-between px-6 border-b border-white/[0.04]">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-gradient-to-br from-[var(--accent-cyan)] to-[var(--accent-purple)] flex items-center justify-center">
              <I d={ic.gamepad} s={12} c="text-white" />
            </div>
            <span className="font-bold text-sm tracking-tight">Admin<span className="text-[var(--accent-cyan)]">Portal</span></span>
          </Link>
          <button className="md:hidden text-zinc-400" onClick={() => setSidebarOpen(false)}>
            <I d={ic.x} s={18} />
          </button>
        </div>

        <div className="p-4 flex-1 flex flex-col gap-1 overflow-y-auto">
          <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-2 px-3">Management</span>
          <button 
            onClick={() => { setActiveTab("tournaments"); setSearch(""); setSidebarOpen(false); }} 
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === "tournaments" ? "bg-[var(--accent-cyan)]/10 text-[var(--accent-cyan)]" : "text-zinc-400 hover:text-white hover:bg-white/5"}`}
          >
            <I d={ic.trophy} s={16} /> Tournaments
          </button>
          <button 
            onClick={() => { setActiveTab("users"); setSearch(""); setSidebarOpen(false); }} 
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === "users" ? "bg-[var(--accent-cyan)]/10 text-[var(--accent-cyan)]" : "text-zinc-400 hover:text-white hover:bg-white/5"}`}
          >
            <I d={ic.users} s={16} /> Users
          </button>

          <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 my-2 px-3">Configuration</span>
          <button 
            onClick={() => { setActiveTab("settings"); setSearch(""); setSidebarOpen(false); }} 
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === "settings" ? "bg-[var(--accent-cyan)]/10 text-[var(--accent-cyan)]" : "text-zinc-400 hover:text-white hover:bg-white/5"}`}
          >
            <I d={ic.settings} s={16} /> Site Customization
          </button>
        </div>

        <div className="p-4 border-t border-white/[0.04]">
          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-400 hover:bg-red-500/10 transition-colors">
            <I d={ic.logout} s={16} /> Exit Admin
          </button>
        </div>
      </aside>

      {/* ── Main Content ── */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Topbar */}
        <header className="h-16 flex items-center justify-between px-6 border-b border-white/[0.04] bg-[var(--surface)]/50 backdrop-blur-md sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-4">
            <button className="md:hidden text-zinc-400" onClick={() => setSidebarOpen(true)}>
              <I d={ic.menu} s={20} />
            </button>
            <h1 className="text-lg font-bold capitalize">
              {activeTab === "settings" ? "Site Customization" : `${activeTab} Management`}
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
            {activeTab !== "settings" && (
              <div className="relative">
                <I d={ic.search} s={14} c="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input 
                  type="text" 
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder={`Search ${activeTab}...`} 
                  className="pl-9 pr-4 py-1.5 rounded-md bg-white/5 border border-white/10 text-sm focus:outline-none focus:border-[var(--accent-cyan)]/50 transition-colors" 
                />
              </div>
            )}
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[var(--accent-cyan)] to-[var(--accent-purple)] flex items-center justify-center font-bold text-xs uppercase shadow">
              SA
            </div>
          </div>
        </header>

        {/* Dashboard Content Container */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-semibold">
              {error}
            </div>
          )}

          {activeTab !== "settings" ? (
            <>
              {/* Stat Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-[var(--surface)] border border-white/[0.04]">
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 block mb-2">Total Users</span>
                  <p className="text-2xl font-black font-mono">{totalUsersCount}</p>
                </div>
                <div className="p-5 rounded-2xl bg-[var(--surface)] border border-white/[0.04]">
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 block mb-2">Active Tourneys</span>
                  <p className="text-2xl font-black font-mono">{activeTourneysCount}</p>
                </div>
                <div className="p-5 rounded-2xl bg-[var(--surface)] border border-white/[0.04]">
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 block mb-2">Matches Played</span>
                  <p className="text-2xl font-black font-mono">{totalMatchesCount}</p>
                </div>
                <div className="p-5 rounded-2xl bg-[var(--surface)] border border-white/[0.04]">
                  <span className="text-xs font-bold uppercase tracking-wider text-red-400 block mb-2">Active Bans</span>
                  <p className="text-2xl font-black text-red-400 font-mono">{bannedUsersCount}</p>
                </div>
              </div>

              {/* Tables Section */}
              <div className="rounded-2xl bg-[var(--surface)] border border-white/[0.04] overflow-hidden shadow-xl">
                {/* Table Header */}
                <div className="p-5 border-b border-white/[0.04] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <h2 className="text-lg font-bold capitalize">{activeTab} List</h2>
                  {activeTab === "tournaments" && (
                    <Link href="/organizer/create" className="px-4 py-2 rounded-lg bg-[var(--accent-cyan)] text-black text-sm font-bold hover:bg-[var(--accent-cyan)]/90 transition-colors flex items-center gap-2 w-fit">
                      <I d={ic.plus} s={16} /> Create Tournament
                    </Link>
                  )}
                </div>

                {/* Table Body */}
                <div className="overflow-x-auto">
                  {activeTab === "tournaments" ? (
                    filteredTournaments.length === 0 ? (
                      <div className="p-16 text-center text-zinc-500 text-sm">
                        No tournaments match the criteria.
                      </div>
                    ) : (
                      <table className="w-full text-sm text-left">
                        <thead className="bg-white/[0.02] text-xs uppercase tracking-wider text-zinc-500 border-b border-white/[0.04]">
                          <tr>
                            <th className="px-6 py-4">ID</th>
                            <th className="px-6 py-4">Name</th>
                            <th className="px-6 py-4">Type</th>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4">Players</th>
                            <th className="px-6 py-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.02]">
                          {filteredTournaments.map(t => (
                            <tr key={t.id} className="hover:bg-white/[0.01] transition-colors">
                              <td className="px-6 py-4 font-mono text-xs text-zinc-500">{t.id.substring(0, 8)}...</td>
                              <td className="px-6 py-4 font-bold">{t.name}</td>
                              <td className="px-6 py-4">
                                <span className="px-2.5 py-1 rounded bg-white/5 text-[10px] uppercase font-bold text-zinc-300 border border-white/5">{t.type}</span>
                              </td>
                              <td className="px-6 py-4">
                                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${t.status === "active" ? "bg-red-500/10 text-red-400" : t.status === "registration" ? "bg-emerald-500/10 text-emerald-400" : "bg-zinc-500/10 text-zinc-400"}`}>
                                  {t.status === "registration" ? "Registration" : t.status === "active" ? "Live" : "Completed"}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-zinc-400">{t.participants.length} / {t.maxPlayers}</td>
                              <td className="px-6 py-4">
                                <div className="flex justify-end gap-2">
                                  <Link href={`/organizer/manage/${t.id}`} className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors" title="Manage Tournament">
                                    <I d={ic.edit} s={14} />
                                  </Link>
                                  <button 
                                    onClick={() => handleDeleteTournament(t.id)}
                                    disabled={loadingId !== null}
                                    className="w-8 h-8 rounded-lg bg-red-500/10 hover:bg-red-500/20 flex items-center justify-center text-red-400 transition-colors"
                                    title="Delete Tournament"
                                  >
                                    <I d={ic.trash} s={14} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )
                  ) : (
                    filteredUsers.length === 0 ? (
                      <div className="p-16 text-center text-zinc-500 text-sm">
                        No users match the criteria.
                      </div>
                    ) : (
                      <table className="w-full text-sm text-left">
                        <thead className="bg-white/[0.02] text-xs uppercase tracking-wider text-zinc-500 border-b border-white/[0.04]">
                          <tr>
                            <th className="px-6 py-4">ID</th>
                            <th className="px-6 py-4">Player</th>
                            <th className="px-6 py-4">Role</th>
                            <th className="px-6 py-4">Country</th>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.02]">
                          {filteredUsers.map(u => (
                            <tr key={u.id} className="hover:bg-white/[0.01] transition-colors">
                              <td className="px-6 py-4 font-mono text-xs text-zinc-500">{u.id.substring(0, 8)}...</td>
                              <td className="px-6 py-4 font-bold flex items-center gap-3">
                                <div className="w-6 h-6 rounded bg-white/10 flex items-center justify-center text-[10px] uppercase">{u.username.charAt(0)}</div>
                                <div>
                                  <span>{u.username}</span>
                                  <span className="block text-[10px] text-zinc-500 font-medium font-mono">{u.email}</span>
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                  u.role === "admin" ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" :
                                  u.role === "organizer" ? "bg-purple-500/10 text-purple-400 border border-purple-500/20" :
                                  "bg-zinc-500/10 text-zinc-400"
                                }`}>{u.role}</span>
                              </td>
                              <td className="px-6 py-4 text-zinc-400 text-xs">
                                {u.country}
                              </td>
                              <td className="px-6 py-4">
                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${u.status === "Banned" ? "bg-red-500/10 text-red-400" : "bg-emerald-500/10 text-emerald-400"}`}>
                                  {u.status || "Active"}
                                </span>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex justify-end gap-2">
                                  {u.role !== "admin" && (
                                    <>
                                      <button 
                                        onClick={() => handleToggleBan(u.id)}
                                        disabled={loadingId !== null}
                                        className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors ${
                                          u.status === "Banned" 
                                            ? "bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400" 
                                            : "bg-red-500/10 hover:bg-red-500/20 text-red-400"
                                        }`}
                                      >
                                        {u.status === "Banned" ? "Unban" : "Ban"}
                                      </button>
                                      <button 
                                        onClick={() => handleDeleteUser(u.id)}
                                        disabled={loadingId !== null}
                                        className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors"
                                      >
                                        <I d={ic.trash} s={14} />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )
                  )}
                </div>
              </div>
            </>
          ) : (
            /* ── Global Customization Tab ── */
            <form onSubmit={handleSaveSettings} className="space-y-6 max-w-4xl animate-[slide-up_.25s_ease-out]">
              {settingsSuccess && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-bold flex items-center gap-2 animate-[pulse_1.5s_infinite]">
                  <span>✅</span> {settingsSuccess}
                </div>
              )}
              {settingsError && (
                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-bold">
                  ❌ {settingsError}
                </div>
              )}

              <div className="grid md:grid-cols-2 gap-6">
                
                {/* 1. General Brand Information */}
                <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04] space-y-4 shadow-md">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--accent-cyan)] flex items-center gap-2 border-b border-white/5 pb-2">
                    <I d={ic.gamepad} s={16} /> Brand Identity
                  </h3>
                  
                  <div className="space-y-1.5">
                    <label className="text-xs text-zinc-400 font-semibold">Site Name</label>
                    <input 
                      type="text" 
                      value={settings.siteName} 
                      onChange={e => setSettings({ ...settings, siteName: e.target.value })} 
                      className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/10 text-sm text-white focus:outline-none focus:border-[var(--accent-cyan)] transition-colors"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs text-zinc-400 font-semibold block">Site Logo</label>
                      <div className="flex flex-col gap-2">
                        {settings.siteLogo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={settings.siteLogo} alt="Preview" className="h-10 max-w-[120px] object-contain rounded bg-black/30 border border-white/5 p-1" />
                        ) : (
                          <div className="h-10 w-24 bg-black/30 rounded border border-white/5 flex items-center justify-center text-[10px] text-zinc-600 font-semibold">No Logo</div>
                        )}
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={e => handleImageUpload(e, "siteLogo")}
                          className="text-xs text-zinc-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[10px] file:font-semibold file:bg-white/10 file:text-white hover:file:bg-white/20 file:cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs text-zinc-400 font-semibold block">Favicon (.ico/.png)</label>
                      <div className="flex flex-col gap-2">
                        {settings.favicon ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={settings.favicon} alt="Favicon" className="w-8 h-8 object-contain rounded bg-black/30 border border-white/5 p-1" />
                        ) : (
                          <div className="w-8 h-8 bg-black/30 rounded border border-white/5 flex items-center justify-center text-[10px] text-zinc-600 font-semibold">Fav</div>
                        )}
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={e => handleImageUpload(e, "favicon")}
                          className="text-xs text-zinc-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[10px] file:font-semibold file:bg-white/10 file:text-white hover:file:bg-white/20 file:cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Global Styling & Themes */}
                <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04] space-y-4 shadow-md">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--accent-purple)] flex items-center gap-2 border-b border-white/5 pb-2">
                    <I d={ic.edit} s={16} /> Theme Colors
                  </h3>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs text-zinc-400 font-semibold block">Primary Color</label>
                      <div className="flex items-center gap-2">
                        <input 
                          type="color" 
                          value={settings.primaryColor} 
                          onChange={e => setSettings({ ...settings, primaryColor: e.target.value })}
                          className="w-10 h-10 rounded border border-white/10 bg-transparent cursor-pointer"
                        />
                        <input 
                          type="text" 
                          value={settings.primaryColor} 
                          onChange={e => setSettings({ ...settings, primaryColor: e.target.value })}
                          className="flex-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs font-mono"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs text-zinc-400 font-semibold block">Accent Color</label>
                      <div className="flex items-center gap-2">
                        <input 
                          type="color" 
                          value={settings.accentColor} 
                          onChange={e => setSettings({ ...settings, accentColor: e.target.value })}
                          className="w-10 h-10 rounded border border-white/10 bg-transparent cursor-pointer"
                        />
                        <input 
                          type="text" 
                          value={settings.accentColor} 
                          onChange={e => setSettings({ ...settings, accentColor: e.target.value })}
                          className="flex-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-zinc-500 leading-relaxed pt-2">
                    ⚠️ Changing these values updates the platform styling variables globally across all dashboards, hero grids, buttons, and leaderboard indicators instantly.
                  </p>
                </div>

                {/* 3. Hero & Banners configuration */}
                <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04] space-y-4 shadow-md md:col-span-2">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2 border-b border-white/5 pb-2">
                    <I d={ic.image || ic.plus} s={16} /> Homepage Hero Customization
                  </h3>

                  <div className="grid md:grid-cols-3 gap-6">
                    <div className="md:col-span-2 space-y-4">
                      <div className="space-y-1.5">
                        <label className="text-xs text-zinc-400 font-semibold">Hero Main Title (Supports &lt;br /&gt; for line wraps)</label>
                        <input 
                          type="text" 
                          value={settings.heroTitle} 
                          onChange={e => setSettings({ ...settings, heroTitle: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/10 text-sm"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs text-zinc-400 font-semibold">Hero Subtitle Text</label>
                        <textarea 
                          rows={2}
                          value={settings.heroSubtitle} 
                          onChange={e => setSettings({ ...settings, heroSubtitle: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/10 text-sm focus:outline-none focus:border-[var(--accent-cyan)] transition-colors resize-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5 flex flex-col justify-between">
                      <div>
                        <label className="text-xs text-zinc-400 font-semibold block mb-1">Hero Background Image</label>
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={e => handleImageUpload(e, "heroBanner")}
                          className="text-xs text-zinc-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[10px] file:font-semibold file:bg-white/10 file:text-white hover:file:bg-white/20 file:cursor-pointer w-full"
                        />
                      </div>

                      {settings.heroBanner ? (
                        <div 
                          className="h-28 w-full bg-cover bg-center rounded-xl border border-white/10 mt-2 relative overflow-hidden" 
                          style={{ backgroundImage: `url(${settings.heroBanner})` }}
                        >
                          <div className="absolute inset-0 bg-black/35 flex items-center justify-center text-[10px] uppercase font-bold tracking-widest text-white">Preview</div>
                        </div>
                      ) : (
                        <div className="h-28 w-full bg-black/30 rounded-xl border border-white/5 flex items-center justify-center text-xs text-zinc-500">
                          Default Hero Cover
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 4. Feature Toggles & Platform Control */}
                <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04] space-y-4 shadow-md">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-rose-500 flex items-center gap-2 border-b border-white/5 pb-2">
                    <I d={ic.shield} s={16} /> Feature Toggles
                  </h3>

                  <div className="space-y-4">
                    {/* Toggle registrations */}
                    <div className="flex items-center justify-between p-3 rounded-xl bg-black/20 border border-white/5">
                      <div>
                        <span className="text-sm font-bold block">User Registrations</span>
                        <span className="text-[11px] text-zinc-500 leading-none">Enable or disable new user signups</span>
                      </div>
                      <input 
                        type="checkbox" 
                        checked={settings.features.registrationsEnabled} 
                        onChange={e => setSettings({
                          ...settings,
                          features: { ...settings.features, registrationsEnabled: e.target.checked }
                        })}
                        className="w-10 h-5 bg-zinc-800 rounded-full appearance-none checked:bg-[var(--accent-cyan)] relative before:content-[''] before:absolute before:h-4 before:w-4 before:rounded-full before:bg-white before:top-0.5 before:left-0.5 checked:before:left-5.5 before:transition-all cursor-pointer transition-colors"
                      />
                    </div>

                    {/* Toggle tournaments */}
                    <div className="flex items-center justify-between p-3 rounded-xl bg-black/20 border border-white/5">
                      <div>
                        <span className="text-sm font-bold block">Tournaments Page Explorer</span>
                        <span className="text-[11px] text-zinc-500 leading-none">Hide or show all tournaments</span>
                      </div>
                      <input 
                        type="checkbox" 
                        checked={settings.features.tournamentsEnabled} 
                        onChange={e => setSettings({
                          ...settings,
                          features: { ...settings.features, tournamentsEnabled: e.target.checked }
                        })}
                        className="w-10 h-5 bg-zinc-800 rounded-full appearance-none checked:bg-[var(--accent-cyan)] relative before:content-[''] before:absolute before:h-4 before:w-4 before:rounded-full before:bg-white before:top-0.5 before:left-0.5 checked:before:left-5.5 before:transition-all cursor-pointer transition-colors"
                      />
                    </div>

                    {/* Toggle organizer creation */}
                    <div className="flex items-center justify-between p-3 rounded-xl bg-black/20 border border-white/5">
                      <div>
                        <span className="text-sm font-bold block">Organizer Capabilities</span>
                        <span className="text-[11px] text-zinc-500 leading-none">Allow organizers to create tournaments</span>
                      </div>
                      <input 
                        type="checkbox" 
                        checked={settings.features.organizerCreationEnabled} 
                        onChange={e => setSettings({
                          ...settings,
                          features: { ...settings.features, organizerCreationEnabled: e.target.checked }
                        })}
                        className="w-10 h-5 bg-zinc-800 rounded-full appearance-none checked:bg-[var(--accent-cyan)] relative before:content-[''] before:absolute before:h-4 before:w-4 before:rounded-full before:bg-white before:top-0.5 before:left-0.5 checked:before:left-5.5 before:transition-all cursor-pointer transition-colors"
                      />
                    </div>
                  </div>
                </div>

                {/* 5. Maintenance Mode */}
                <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04] space-y-4 shadow-md">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-amber-500 flex items-center gap-2 border-b border-white/5 pb-2">
                    🛠️ Maintenance Control
                  </h3>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3.5 rounded-xl bg-amber-500/5 border border-amber-500/20">
                      <div>
                        <span className="text-sm font-bold block text-amber-400">Maintenance Mode</span>
                        <span className="text-[11px] text-zinc-500 leading-relaxed block max-w-[240px]">
                          Locks down the platform for non-admins immediately, redirecting to a premium status card.
                        </span>
                      </div>
                      <input 
                        type="checkbox" 
                        checked={settings.maintenanceMode} 
                        onChange={e => setSettings({ ...settings, maintenanceMode: e.target.checked })}
                        className="w-10 h-5 bg-zinc-800 rounded-full appearance-none checked:bg-amber-500 relative before:content-[''] before:absolute before:h-4 before:w-4 before:rounded-full before:bg-white before:top-0.5 before:left-0.5 checked:before:left-5.5 before:transition-all cursor-pointer transition-colors"
                      />
                    </div>
                    
                    <p className="text-[11px] text-zinc-500">
                      💡 Super admins will still have full accessibility to log in, test settings, and configure the platform dashboards normally under maintenance.
                    </p>
                  </div>
                </div>

                {/* 6. Footer, Contact & Support */}
                <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04] space-y-4 shadow-md md:col-span-2">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2 border-b border-white/5 pb-2">
                    <I d={ic.mail} s={16} /> Footer & Support Information
                  </h3>

                  <div className="grid md:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs text-zinc-400 font-semibold">Contact Email</label>
                      <input 
                        type="email" 
                        value={settings.contactEmail} 
                        onChange={e => setSettings({ ...settings, contactEmail: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/10 text-sm"
                        required
                      />
                    </div>
                    
                    <div className="space-y-1.5 md:col-span-2">
                      <label className="text-xs text-zinc-400 font-semibold">Support Subtitle / Headline</label>
                      <input 
                        type="text" 
                        value={settings.contactSupportInfo} 
                        onChange={e => setSettings({ ...settings, contactSupportInfo: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/10 text-sm"
                      />
                    </div>

                    <div className="space-y-1.5 md:col-span-3">
                      <label className="text-xs text-zinc-400 font-semibold">Footer Copyright Text</label>
                      <input 
                        type="text" 
                        value={settings.footerText} 
                        onChange={e => setSettings({ ...settings, footerText: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/10 text-sm text-zinc-300"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* 7. Social Links */}
                <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04] space-y-4 shadow-md">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-sky-400 flex items-center gap-2 border-b border-white/5 pb-2">
                    🔗 Social Media Connections
                  </h3>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs text-zinc-400 font-semibold">Twitter URL</label>
                      <input 
                        type="url" 
                        placeholder="https://..."
                        value={settings.socials.twitter || ""} 
                        onChange={e => setSettings({
                          ...settings,
                          socials: { ...settings.socials, twitter: e.target.value }
                        })}
                        className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs text-zinc-400 font-semibold">Discord Invite</label>
                      <input 
                        type="url" 
                        placeholder="https://..."
                        value={settings.socials.discord || ""} 
                        onChange={e => setSettings({
                          ...settings,
                          socials: { ...settings.socials, discord: e.target.value }
                        })}
                        className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs text-zinc-400 font-semibold">YouTube Channel</label>
                      <input 
                        type="url" 
                        placeholder="https://..."
                        value={settings.socials.youtube || ""} 
                        onChange={e => setSettings({
                          ...settings,
                          socials: { ...settings.socials, youtube: e.target.value }
                        })}
                        className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs text-zinc-400 font-semibold">Instagram URL</label>
                      <input 
                        type="url" 
                        placeholder="https://..."
                        value={settings.socials.instagram || ""} 
                        onChange={e => setSettings({
                          ...settings,
                          socials: { ...settings.socials, instagram: e.target.value }
                        })}
                        className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* 8. Announcement Banner System */}
                <div className="p-6 rounded-2xl bg-[var(--surface)] border border-white/[0.04] space-y-4 shadow-md">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--accent-purple)] flex items-center gap-2 border-b border-white/5 pb-2">
                    📢 Announcement Banner System
                  </h3>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3.5 rounded-xl bg-black/20 border border-white/5">
                      <div>
                        <span className="text-sm font-bold block">Display Banner</span>
                        <span className="text-[11px] text-zinc-500 leading-none">Render banner across the entire website</span>
                      </div>
                      <input 
                        type="checkbox" 
                        checked={settings.announcement.enabled} 
                        onChange={e => setSettings({
                          ...settings,
                          announcement: { ...settings.announcement, enabled: e.target.checked }
                        })}
                        className="w-10 h-5 bg-zinc-800 rounded-full appearance-none checked:bg-[var(--accent-cyan)] relative before:content-[''] before:absolute before:h-4 before:w-4 before:rounded-full before:bg-white before:top-0.5 before:left-0.5 checked:before:left-5.5 before:transition-all cursor-pointer transition-colors"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs text-zinc-400 font-semibold">Announcement Text</label>
                      <input 
                        type="text" 
                        value={settings.announcement.text} 
                        onChange={e => setSettings({
                          ...settings,
                          announcement: { ...settings.announcement, text: e.target.value }
                        })}
                        className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs text-zinc-400 font-semibold block">Banner Color</label>
                        <div className="flex items-center gap-2">
                          <input 
                            type="color" 
                            value={settings.announcement.backgroundColor} 
                            onChange={e => setSettings({
                              ...settings,
                              announcement: { ...settings.announcement, backgroundColor: e.target.value }
                            })}
                            className="w-8 h-8 rounded border border-white/10 bg-transparent cursor-pointer"
                          />
                          <input 
                            type="text" 
                            value={settings.announcement.backgroundColor} 
                            onChange={e => setSettings({
                              ...settings,
                              announcement: { ...settings.announcement, backgroundColor: e.target.value }
                            })}
                            className="flex-1 px-2.5 py-1.5 rounded bg-black/40 border border-white/10 text-[10px] font-mono"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs text-zinc-400 font-semibold block">Text Color</label>
                        <div className="flex items-center gap-2">
                          <input 
                            type="color" 
                            value={settings.announcement.textColor} 
                            onChange={e => setSettings({
                              ...settings,
                              announcement: { ...settings.announcement, textColor: e.target.value }
                            })}
                            className="w-8 h-8 rounded border border-white/10 bg-transparent cursor-pointer"
                          />
                          <input 
                            type="text" 
                            value={settings.announcement.textColor} 
                            onChange={e => setSettings({
                              ...settings,
                              announcement: { ...settings.announcement, textColor: e.target.value }
                            })}
                            className="flex-1 px-2.5 py-1.5 rounded bg-black/40 border border-white/10 text-[10px] font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

              </div>

              {/* Form Action Controls */}
              <div className="flex items-center justify-end gap-4 pt-4 border-t border-white/5">
                <button 
                  type="button"
                  onClick={() => setSettings(initialSettings)}
                  className="px-6 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-semibold transition-colors"
                >
                  Reset Changes
                </button>
                
                <button 
                  type="submit"
                  disabled={savingSettings}
                  className="px-8 py-3 rounded-xl bg-gradient-to-r from-[var(--accent-cyan)] to-[var(--accent-purple)] text-black font-bold text-sm hover:scale-102 active:scale-98 transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center gap-2"
                >
                  {savingSettings ? "Saving Settings..." : "Save Settings Globally"}
                </button>
              </div>

            </form>
          )}

        </div>
      </main>
    </div>
  );
}
