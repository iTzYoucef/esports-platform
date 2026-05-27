import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/session";
import { getSiteSettings } from "@/lib/settings-store";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = getSiteSettings();
  return {
    title: `${settings.siteName} — Professional Esports Platform`,
    description: settings.heroSubtitle || "The premier competitive platform for eFootball esports.",
    icons: settings.favicon ? { icon: settings.favicon } : undefined,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = getSiteSettings();
  
  // Verify if the current user is admin
  let isAdmin = false;
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("session")?.value;
    const user = token ? await verifySession(token) : null;
    isAdmin = user?.role === "admin";
  } catch (e) {
    isAdmin = false;
  }

  const showMaintenance = settings.maintenanceMode && !isAdmin;

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
      style={{
        ["--accent-cyan" as any]: settings.primaryColor,
        ["--accent-purple" as any]: settings.accentColor,
      }}
    >
      <body className="min-h-full flex flex-col bg-[var(--background)] text-white">
        
        {/* Global Announcement Banner */}
        {settings.announcement.enabled && !showMaintenance && (
          <div 
            className="w-full text-center py-2.5 px-4 text-xs font-bold transition-all relative z-50 flex items-center justify-center gap-2 border-b border-black/10 select-none"
            style={{
              backgroundColor: settings.announcement.backgroundColor,
              color: settings.announcement.textColor
            }}
          >
            <span>📢</span>
            <span>{settings.announcement.text}</span>
          </div>
        )}

        {showMaintenance ? (
          /* Maintenance Screen */
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-radial-gradient">
            <div className="relative max-w-md w-full p-8 rounded-3xl bg-[var(--surface)] border border-white/[0.04] shadow-2xl space-y-6">
              
              {/* Pulse Glow */}
              <div className="absolute -inset-4 bg-gradient-to-r from-[var(--accent-cyan)]/20 to-[var(--accent-purple)]/20 blur-2xl rounded-full opacity-50 -z-10 animate-pulse" />
              
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-4xl mx-auto animate-bounce">
                🛠️
              </div>

              <div className="space-y-2">
                <h1 className="text-2xl font-black tracking-tight text-white">System Maintenance</h1>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  {settings.siteName} is currently undergoing scheduled upgrades to optimize your competitive gaming experience.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-2 text-xs">
                <p className="font-semibold text-zinc-300">Expected back online shortly.</p>
                {settings.contactEmail && (
                  <p className="text-zinc-500">
                    Contact support: <a href={`mailto:${settings.contactEmail}`} className="text-[var(--accent-cyan)] font-bold hover:underline">{settings.contactEmail}</a>
                  </p>
                )}
              </div>

              <div className="text-[10px] text-zinc-600 uppercase tracking-widest font-black">
                Powering Esports Arena
              </div>
            </div>
          </div>
        ) : (
          children
        )}

      </body>
    </html>
  );
}
