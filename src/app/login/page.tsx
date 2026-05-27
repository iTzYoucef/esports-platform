"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Login failed");
      }

      setSuccess("Login successful! Redirecting...");
      setTimeout(() => {
        router.push(data.user.role === "admin" ? "/admin" : "/profile");
        router.refresh();
      }, 1000);
    } catch (err: any) {
      setError(err.message || "Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-white flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-6 py-20">
        <div className="w-full max-w-md animate-[slide-up_.3s_ease-out]">
          <div className="text-center mb-10">
            <h1 className="text-4xl font-extrabold tracking-tight mb-3">Welcome Back</h1>
            <p className="text-zinc-400">Log in to your eFootball Arena account to view your brackets and matches.</p>
          </div>

          <div className="p-8 rounded-3xl bg-[var(--surface)] border border-white/[0.06] shadow-2xl shadow-cyan-500/5">
            <form className="space-y-6" onSubmit={handleSubmit}>
              
              {error && (
                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-semibold animate-pulse">
                  {error}
                </div>
              )}

              {success && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-semibold">
                  {success}
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300 ml-1">Email Address</label>
                <div className="relative">
                  <I d={ic.mail} s={18} c="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input type="email" placeholder="player@example.com" required value={email} onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-[var(--background)] border border-white/10 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[var(--accent-cyan)]/50 focus:ring-1 focus:ring-[var(--accent-cyan)]/20 transition-all" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between ml-1">
                  <label className="text-sm font-medium text-zinc-300">Password</label>
                  <Link href="#" className="text-xs font-semibold text-[var(--accent-cyan)] hover:text-white transition-colors">Forgot password?</Link>
                </div>
                <div className="relative">
                  <I d={ic.lock} s={18} c="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input type="password" placeholder="••••••••" required value={password} onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-12 pr-12 py-3.5 rounded-xl bg-[var(--background)] border border-white/10 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[var(--accent-cyan)]/50 focus:ring-1 focus:ring-[var(--accent-cyan)]/20 transition-all" />
                </div>
              </div>

              <button type="submit" disabled={loading} className="w-full py-4 rounded-xl font-bold text-base bg-gradient-to-r from-[var(--accent-cyan)] to-[var(--accent-purple)] text-black hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_0_15px_rgba(0,229,255,0.2)] flex items-center justify-center gap-2">
                {loading ? (
                  <>
                    <I d={ic.spin} s={18} c="animate-spin" /> Logging in...
                  </>
                ) : (
                  "Log In"
                )}
              </button>

              <div className="relative my-8">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/[0.06]"></div></div>
                <div className="relative flex justify-center text-xs"><span className="bg-[var(--surface)] px-4 text-zinc-500">OR CONTINUE WITH</span></div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button type="button" className="flex items-center justify-center py-3 rounded-xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.06] text-sm font-semibold transition-all">
                  Google
                </button>
                <button type="button" className="flex items-center justify-center py-3 rounded-xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.06] text-sm font-semibold transition-all">
                  Discord
                </button>
              </div>

            </form>
          </div>

          <p className="text-center mt-8 text-zinc-400 text-sm">
            Don't have an account? <Link href="/signup" className="text-white font-bold hover:text-[var(--accent-cyan)] transition-colors">Sign up</Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
