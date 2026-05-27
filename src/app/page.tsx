import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";
import { getSiteSettings } from "@/lib/settings-store";

export default function Home() {
  const settings = getSiteSettings();

  return (
    <div className="min-h-screen bg-[var(--background)] text-white flex flex-col">
      <Navbar />

      {/* ── Hero Section ── */}
      <section 
        className="relative pt-32 pb-20 md:pt-48 md:pb-32 overflow-hidden flex-1 bg-cover bg-center"
        style={settings.heroBanner ? { backgroundImage: `url(${settings.heroBanner})` } : undefined}
      >
        {/* Background Effects */}
        <div className="absolute inset-0 z-0 bg-black/85" />
        <div className="absolute inset-0 z-0">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-[radial-gradient(ellipse,var(--accent-cyan)_0%,transparent_60%)] opacity-10" />
          <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[radial-gradient(ellipse,var(--accent-purple)_0%,transparent_50%)] opacity-10 blur-3xl" />
          {/* Grid pattern */}
          <div className="absolute inset-0" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px)", backgroundSize: "40px 40px" }} />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-6 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-bold tracking-widest uppercase text-[var(--accent-cyan)] mb-8 animate-[slide-up_.4s_ease-out]">
            <I d={ic.trophy} s={14} /> The Ultimate eFootball Experience
          </div>
          
          <h1 className="text-5xl md:text-7xl font-black tracking-tighter mb-6 animate-[slide-up_.5s_ease-out] uppercase">
            {settings.heroTitle?.split("<br />").map((text, idx) => (
              <span key={idx}>
                {text}
                {idx === 0 && <br className="hidden md:block" />}
              </span>
            )) || (
              <>
                Compete, Win, and <br className="hidden md:block" />
                <span className="bg-gradient-to-r from-[var(--accent-cyan)] to-[var(--accent-purple)] bg-clip-text text-transparent">Dominate the Pitch</span>
              </>
            )}
          </h1>
          
          <p className="text-lg md:text-xl text-zinc-400 mb-10 max-w-2xl mx-auto animate-[slide-up_.6s_ease-out]">
            {settings.heroSubtitle || "Join premium tournaments, track your global ranking, and prove you're the best eFootball player in the world."}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-[slide-up_.7s_ease-out]">
            {settings.features.registrationsEnabled && (
              <Link href="/signup" className="w-full sm:w-auto px-8 py-4 rounded-xl bg-gradient-to-r from-[var(--accent-cyan)] to-[var(--accent-purple)] text-black font-bold text-lg hover:scale-105 active:scale-95 transition-all shadow-[0_0_20px_rgba(0,229,255,0.3)]">
                Start Competing
              </Link>
            )}
            <Link href="/tournaments" className="w-full sm:w-auto px-8 py-4 rounded-xl bg-white/5 text-white font-bold text-lg border border-white/10 hover:bg-white/10 transition-colors">
              Browse Tournaments
            </Link>
          </div>

          {/* Stats Bar */}
          <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-8 py-8 border-y border-white/[0.06] animate-[slide-up_.8s_ease-out]">
            {[
              { label: "Active Players", value: "10,000+" },
              { label: "Tournaments", value: "250+" },
              { label: "Prize Pool", value: "$50k+" },
              { label: "Matches Played", value: "1.2M" }
            ].map((stat, i) => (
              <div key={i} className="flex flex-col items-center">
                <span className="text-3xl md:text-4xl font-black text-white mb-1">{stat.value}</span>
                <span className="text-xs text-zinc-500 uppercase tracking-widest font-semibold">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features Section ── */}
      <section id="features" className="py-24 bg-[#0a0a0f] relative">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Professional Platform Features</h2>
            <p className="text-zinc-400">Everything you need to manage and participate in esports tournaments.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: ic.chart, title: "Global Leaderboards", desc: "Climb the ranks with our custom ELO system and see where you stand globally." },
              { icon: ic.shield, title: "Secure Matchmaking", desc: "Anti-cheat integration and dispute resolution for a fair competitive environment." },
              { icon: ic.clock, title: "Automated Brackets", desc: "Real-time bracket updates, automatic seedings, and instant result processing." }
            ].map((f, i) => (
              <div key={i} className="p-8 rounded-2xl bg-[var(--surface)] border border-white/[0.04] hover:border-[var(--accent-cyan)]/30 transition-all hover:-translate-y-1 group">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--accent-cyan)]/20 to-[var(--accent-purple)]/20 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <I d={f.icon} s={24} c="text-[var(--accent-cyan)]" />
                </div>
                <h3 className="text-xl font-bold mb-3">{f.title}</h3>
                <p className="text-zinc-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Tournament Modes ── */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute top-1/2 left-0 w-96 h-96 bg-[var(--accent-purple)]/10 blur-[100px]" />
        
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center justify-between mb-16 gap-6">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Choose Your Path</h2>
              <p className="text-zinc-400 max-w-xl">Whether you prefer the knockout pressure of cups or the consistency of leagues.</p>
            </div>
            <Link href="/tournaments" className="flex items-center gap-2 text-[var(--accent-cyan)] font-semibold hover:gap-4 transition-all">
              View All Tournaments <I d={ic.arrowRight} s={18} />
            </Link>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Cup Mode */}
            <div className="relative rounded-3xl overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent z-10" />
              <img src="https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=1200&auto=format&fit=crop" alt="Cup Mode" className="w-full h-[400px] object-cover group-hover:scale-105 transition-transform duration-700" />
              <div className="absolute inset-0 z-20 p-8 flex flex-col justify-end">
                <span className="px-3 py-1 rounded-md bg-[var(--accent-cyan)] text-black text-xs font-bold uppercase tracking-wider w-fit mb-4">Single Elimination</span>
                <h3 className="text-3xl font-bold mb-2">Cup Mode</h3>
                <p className="text-zinc-300 mb-6 max-w-md">High stakes, single elimination brackets. One mistake and you're out. Prove you have ice in your veins.</p>
                <Link href="/tournaments" className="px-6 py-3 rounded-lg bg-white/10 backdrop-blur-md w-fit font-semibold hover:bg-white/20 transition-colors">Find Cups</Link>
              </div>
            </div>

            {/* League Mode */}
            <div className="relative rounded-3xl overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent z-10" />
              <img src="https://images.unsplash.com/photo-1511512578047-dfb367046420?q=80&w=1200&auto=format&fit=crop" alt="League Mode" className="w-full h-[400px] object-cover group-hover:scale-105 transition-transform duration-700" />
              <div className="absolute inset-0 z-20 p-8 flex flex-col justify-end">
                <span className="px-3 py-1 rounded-md bg-[var(--accent-purple)] text-white text-xs font-bold uppercase tracking-wider w-fit mb-4">Round Robin</span>
                <h3 className="text-3xl font-bold mb-2">League Mode</h3>
                <p className="text-zinc-300 mb-6 max-w-md">Consistency is key. Compete over multiple weeks, gather points, and win the divisional title.</p>
                <Link href="/tournaments" className="px-6 py-3 rounded-lg bg-white/10 backdrop-blur-md w-fit font-semibold hover:bg-white/20 transition-colors">Find Leagues</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA Section ── */}
      <section className="py-24 relative">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <div className="p-12 rounded-3xl bg-gradient-to-b from-[var(--surface)] to-transparent border border-white/[0.06] relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse,var(--accent-cyan)_0%,transparent_70%)] opacity-5" />
            <h2 className="text-4xl font-bold mb-6">Ready to make your mark?</h2>
            <p className="text-zinc-400 mb-8 text-lg">Join thousands of players already competing daily on eFootball Arena.</p>
            <Link href="/signup" className="inline-block px-10 py-4 rounded-xl bg-white text-black font-bold text-lg hover:bg-zinc-200 transition-colors">
              Create Free Account
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
