"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";
import ConfirmCode from "@/components/ConfirmCode";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.needsCode) {
          // They signed up but never entered the code: send a fresh one.
          await fetch("/api/auth/resend", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) }).catch(() => {});
          setLoading(false);
          setConfirming(true);
          return;
        }
        throw new Error(data.error || "Login failed");
      }

      router.push(data.role === "admin" ? "/admin" : "/profile");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-white flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-6 py-20">
        <div className="w-full max-w-md">
          {confirming ? <ConfirmCode email={email} onBack={() => setConfirming(false)} /> : (<>
          <div className="text-center mb-10">
            <h1 className="text-4xl font-extrabold tracking-tight mb-3">Log in</h1>
            <p className="text-zinc-400">See your fixtures, entries and rating.</p>
          </div>

          <div className="p-8 rounded-3xl bg-[var(--surface)] border border-white/[0.06] shadow-2xl shadow-cyan-500/5">
            <form className="space-y-6" onSubmit={handleSubmit}>
              
              {error && (
                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-semibold animate-pulse">
                  {error}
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
                  "Log in"
                )}
              </button>


            </form>
          </div>

          <p className="text-center mt-8 text-zinc-400 text-sm">
            No account yet? <Link href="/signup" className="text-white font-bold hover:text-[var(--accent-cyan)] transition-colors">Create account</Link>
          </p>
          </>)}
        </div>
      </main>
      <Footer />
    </div>
  );
}
