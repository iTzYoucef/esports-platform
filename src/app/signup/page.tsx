"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";
import { countries, getCountryFlag } from "@/lib/countries";

export default function Signup() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedCountry, setSelectedCountry] = useState("");
  const [countryQuery, setCountryQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [siteSettings, setSiteSettings] = useState<any>(null);
  
  const reqs = [
    { label: "8+ characters", met: password.length >= 8 },
    { label: "1 uppercase", met: /[A-Z]/.test(password) },
    { label: "1 number", met: /[0-9]/.test(password) }
  ];
  const strength = reqs.filter(r => r.met).length;

  const filteredCountries = countries.filter(c =>
    c.name.toLowerCase().includes(countryQuery.toLowerCase())
  );

  useState(() => {
    fetch("/api/admin/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setSiteSettings(data.settings);
        }
      })
      .catch(() => {});
  });

  const registrationsClosed = siteSettings && !siteSettings.features.registrationsEnabled;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (registrationsClosed) {
      setError("Registrations are currently closed by the platform administrator.");
      return;
    }
    setError("");
    setSuccess("");

    if (!selectedCountry) {
      setError("Please select your country.");
      return;
    }

    if (strength < 3) {
      setError("Please satisfy all password strength requirements.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password, country: selectedCountry }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Signup failed");
      }

      setSuccess("Account created successfully! Redirecting to profile...");
      setTimeout(() => {
        router.push("/profile");
        router.refresh();
      }, 1500);
    } catch (err: any) {
      setError(err.message || "An error occurred. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-white flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-6 py-20">
        <div className="w-full max-w-md animate-[slide-up_.3s_ease-out]">
          <div className="text-center mb-10">
            <h1 className="text-4xl font-extrabold tracking-tight mb-3">Create Account</h1>
            <p className="text-zinc-400">Join the arena and start competing today.</p>
          </div>

          {registrationsClosed ? (
            <div className="p-8 rounded-3xl bg-[var(--surface)] border border-white/[0.06] shadow-2xl text-center space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-4xl mx-auto">
                🔒
              </div>
              <h2 className="text-xl font-bold text-zinc-300">Registrations Closed</h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                New player registrations are temporarily suspended by the platform administrator. Please check back later.
              </p>
              {siteSettings?.contactEmail && (
                <div className="pt-2 text-xs text-zinc-500">
                  Support contact: <a href={`mailto:${siteSettings.contactEmail}`} className="text-[var(--accent-cyan)] font-bold hover:underline">{siteSettings.contactEmail}</a>
                </div>
              )}
            </div>
          ) : (
            <div className="p-8 rounded-3xl bg-[var(--surface)] border border-white/[0.06] shadow-2xl shadow-cyan-500/5">
            <form className="space-y-5" onSubmit={handleSubmit}>
              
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
                <label className="text-sm font-medium text-zinc-300 ml-1">Username</label>
                <div className="relative">
                  <I d={ic.users} s={18} c="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input type="text" placeholder="e.g. AceStriker" required value={username} onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 rounded-xl bg-[var(--background)] border border-white/10 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[var(--accent-cyan)]/50 focus:ring-1 focus:ring-[var(--accent-cyan)]/20 transition-all" />
                </div>
              </div>

              {/* Country Selection */}
              <div className="space-y-2 relative">
                <label className="text-sm font-medium text-zinc-300 ml-1">Country</label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className="w-full pl-4 pr-10 py-3 rounded-xl bg-[var(--background)] border border-white/10 text-white text-left focus:outline-none focus:border-[var(--accent-cyan)]/50 focus:ring-1 focus:ring-[var(--accent-cyan)]/20 transition-all flex items-center gap-2 text-sm"
                  >
                    {selectedCountry ? (
                      <>
                        <span className="text-base">{getCountryFlag(selectedCountry)}</span>
                        <span>{selectedCountry}</span>
                      </>
                    ) : (
                      <span className="text-zinc-600">Select your country</span>
                    )}
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 text-xs">▼</span>
                  </button>

                  {dropdownOpen && (
                    <div className="absolute z-30 w-full mt-2 rounded-xl bg-[var(--surface)] border border-white/10 shadow-2xl overflow-hidden max-h-60 flex flex-col">
                      <input
                        type="text"
                        placeholder="Search country..."
                        value={countryQuery}
                        onChange={(e) => setCountryQuery(e.target.value)}
                        className="p-3 w-full bg-[var(--background)] border-b border-white/10 text-white placeholder:text-zinc-600 focus:outline-none text-sm"
                      />
                      <div className="overflow-y-auto flex-1">
                        {filteredCountries.length === 0 ? (
                          <div className="p-3 text-sm text-zinc-600 text-center">No countries found</div>
                        ) : (
                          filteredCountries.map((c) => (
                            <button
                              key={c.code}
                              type="button"
                              onClick={() => {
                                setSelectedCountry(c.name);
                                setDropdownOpen(false);
                                setCountryQuery("");
                              }}
                              className="w-full px-4 py-2.5 text-sm text-left hover:bg-white/[0.05] transition-colors flex items-center gap-2 text-zinc-300 hover:text-white"
                            >
                              <span className="text-base">{c.flag}</span>
                              <span>{c.name}</span>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300 ml-1">Email Address</label>
                <div className="relative">
                  <I d={ic.mail} s={18} c="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input type="email" placeholder="player@example.com" required value={email} onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 rounded-xl bg-[var(--background)] border border-white/10 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[var(--accent-cyan)]/50 focus:ring-1 focus:ring-[var(--accent-cyan)]/20 transition-all" />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300 ml-1">Password</label>
                <div className="relative">
                  <I d={ic.lock} s={18} c="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input type="password" placeholder="••••••••" required value={password} onChange={e => setPassword(e.target.value)}
                    className="w-full pl-12 pr-12 py-3 rounded-xl bg-[var(--background)] border border-white/10 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[var(--accent-cyan)]/50 focus:ring-1 focus:ring-[var(--accent-cyan)]/20 transition-all" />
                </div>

                {/* Password Strength */}
                {password && (
                  <div className="pt-2 animate-[slide-up_.2s_ease-out]">
                    <div className="flex gap-1 mb-2">
                      {[1,2,3].map(i => (
                        <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${strength >= i ? (strength === 3 ? "bg-emerald-500" : strength === 2 ? "bg-amber-400" : "bg-red-500") : "bg-white/10"}`} />
                      ))}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {reqs.map((r, i) => (
                        <div key={i} className="flex items-center gap-1.5 text-[10px] font-medium">
                          <I d={ic.check} s={12} c={r.met ? "text-emerald-500" : "text-zinc-600"} />
                          <span className={r.met ? "text-zinc-300" : "text-zinc-600"}>{r.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 flex items-start gap-3">
                <input type="checkbox" id="terms" required className="mt-1 w-4 h-4 rounded border-white/20 bg-black/50 accent-[var(--accent-cyan)]" />
                <label htmlFor="terms" className="text-xs text-zinc-400 leading-relaxed">
                  I agree to the <Link href="/" className="text-[var(--accent-cyan)] hover:underline">Terms of Service</Link> and <Link href="/" className="text-[var(--accent-cyan)] hover:underline">Privacy Policy</Link>.
                </label>
              </div>
              <button type="submit" disabled={loading} className="w-full py-4 mt-2 rounded-xl font-bold text-base bg-gradient-to-r from-[var(--accent-cyan)] to-[var(--accent-purple)] text-black hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_0_15px_rgba(0,229,255,0.2)] flex items-center justify-center gap-2">
                {loading ? (
                  <>
                    <I d={ic.spin} s={18} c="animate-spin" /> Registering...
                  </>
                ) : (
                  "Create Account"
                )}
              </button>

            </form>
          </div>
          )}

          <p className="text-center mt-8 text-zinc-400 text-sm">
            Already have an account? <Link href="/login" className="text-white font-bold hover:text-[var(--accent-cyan)] transition-colors">Log in</Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
