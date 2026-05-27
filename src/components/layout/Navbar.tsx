"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";

interface SessionUser {
  username: string;
  email: string;
  role: "user" | "organizer" | "admin";
}

export default function Navbar() {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [siteSettings, setSiteSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    
    // Fetch session
    fetch("/api/auth/session")
      .then((res) => res.json())
      .then((data) => {
        setUser(data.user);
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
      });

    // Fetch site settings
    fetch("/api/admin/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setSiteSettings(data.settings);
        }
      })
      .catch(() => {});

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = async () => {
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (res.ok) {
        setUser(null);
        router.push("/login");
        router.refresh();
      }
    } catch (e) {
      console.error("Logout failed", e);
    }
  };

  return (
    <nav className={`sticky top-0 z-50 border-b border-white/[0.06] transition-all duration-300 ${scrolled ? "bg-[#050508]/90 backdrop-blur-xl shadow-lg shadow-black/20" : "bg-[var(--background)]/80 backdrop-blur-xl"}`}>
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          {siteSettings?.siteLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={siteSettings.siteLogo} alt="Logo" className="h-8 max-w-[120px] object-contain animate-[fade-in_.3s_ease-out]" />
          ) : (
            <>
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[var(--accent-cyan)] to-[var(--accent-purple)] flex items-center justify-center transition-transform group-hover:scale-105">
                <I d={ic.gamepad} s={16} c="text-white" />
              </div>
              <span className="font-bold tracking-tight">
                {siteSettings?.siteName ? (
                  siteSettings.siteName
                ) : (
                  <>eFootball<span className="text-[var(--accent-cyan)]">Arena</span></>
                )}
              </span>
            </>
          )}
        </Link>
        
        <div className="hidden md:flex items-center gap-8 text-sm font-medium">
          <Link href="/tournaments" className="text-zinc-400 hover:text-[var(--accent-cyan)] transition-colors">Tournaments</Link>
          <Link href="/leaderboard" className="text-zinc-400 hover:text-[var(--accent-cyan)] transition-colors">Leaderboard</Link>
          {user && (
            <Link href="/profile" className="text-zinc-400 hover:text-[var(--accent-cyan)] transition-colors">Profile</Link>
          )}
          {(user?.role === "organizer" || user?.role === "admin") && (
            <Link href="/organizer" className="text-zinc-400 hover:text-[var(--accent-purple)] transition-colors flex items-center gap-1.5">
              <I d={ic.shield} s={14} /> Organizer
            </Link>
          )}
          {user?.role === "admin" && (
            <Link href="/admin" className="text-zinc-400 hover:text-amber-400 transition-colors">Admin</Link>
          )}
        </div>
        
        <div className="hidden md:flex items-center gap-4">
          {!loading && (
            <>
              {user ? (
                <>
                  <span className="text-xs text-zinc-500 font-mono">
                    Logged in as <span className="text-zinc-300 font-bold">{user.username}</span>
                    {user.role !== "user" && (
                      <span className={`ml-2 px-1.5 py-0.5 rounded text-[9px] uppercase font-bold tracking-wider ${user.role === "admin" ? "bg-amber-500/15 text-amber-400" : "bg-purple-500/15 text-purple-400"}`}>
                        {user.role}
                      </span>
                    )}
                  </span>
                  <button onClick={handleLogout} className="px-4 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-xs font-semibold text-red-400 transition-colors">
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link href="/login" className="text-sm font-medium text-zinc-300 hover:text-white transition-colors">Log in</Link>
                  <Link href="/signup" className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm font-medium transition-colors">Sign up</Link>
                </>
              )}
            </>
          )}
        </div>

        <button className="md:hidden text-zinc-400 p-2" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          <I d={mobileMenuOpen ? ic.x : ic.menu} />
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden absolute inset-x-0 top-16 bg-[var(--surface)] border-b border-white/[0.06] p-4 flex flex-col gap-4 shadow-xl animate-[slide-up_.2s_ease-out]">
          <Link href="/tournaments" className="text-zinc-300 p-2 hover:text-[var(--accent-cyan)] transition-colors" onClick={() => setMobileMenuOpen(false)}>Tournaments</Link>
          <Link href="/leaderboard" className="text-zinc-300 p-2 hover:text-[var(--accent-cyan)] transition-colors" onClick={() => setMobileMenuOpen(false)}>Leaderboard</Link>
          {user && (
            <Link href="/profile" className="text-zinc-300 p-2 hover:text-[var(--accent-cyan)] transition-colors" onClick={() => setMobileMenuOpen(false)}>Profile</Link>
          )}
          {(user?.role === "organizer" || user?.role === "admin") && (
            <Link href="/organizer" className="text-zinc-300 p-2 hover:text-[var(--accent-purple)] transition-colors" onClick={() => setMobileMenuOpen(false)}>Organizer Dashboard</Link>
          )}
          {user?.role === "admin" && (
            <Link href="/admin" className="text-zinc-300 p-2 hover:text-amber-400 transition-colors" onClick={() => setMobileMenuOpen(false)}>Admin Dashboard</Link>
          )}
          <div className="h-px bg-white/10 my-2" />
          {user ? (
            <div className="flex flex-col gap-2 p-2">
              <span className="text-xs text-zinc-500 font-mono">Logged in as {user.username}</span>
              <button onClick={() => { handleLogout(); setMobileMenuOpen(false); }} className="w-full py-2.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-sm font-semibold text-red-400 transition-colors text-center">
                Log out
              </button>
            </div>
          ) : (
            <>
              <Link href="/login" className="text-zinc-300 p-2 hover:text-white transition-colors" onClick={() => setMobileMenuOpen(false)}>Log in</Link>
              <Link href="/signup" className="text-center py-2.5 rounded-lg bg-gradient-to-r from-[var(--accent-cyan)] to-[var(--accent-purple)] text-black font-semibold" onClick={() => setMobileMenuOpen(false)}>Sign up Free</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
