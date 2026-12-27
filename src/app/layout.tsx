import type { Metadata } from "next";
import { Archivo, Readex_Pro } from "next/font/google";
import { getViewer } from "@/lib/session";
import { getSiteSettings } from "@/lib/settings-store";
import { imageUrl } from "@/lib/images";
import { SiteProvider, type SiteInfo } from "@/components/SiteContext";
import "./globals.css";

const display = Archivo({
  variable: "--font-display",
  subsets: ["latin"],
  axes: ["wdth"],
});

// Archivo has no Arabic letters; player and tournament names fall through to this.
const arabic = Readex_Pro({
  variable: "--font-arabic",
  subsets: ["arabic"],
  preload: false,
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const favicon = imageUrl(settings.favicon);
  return {
    title: { default: `${settings.siteName} | Esports tournaments in Algeria`, template: `%s | ${settings.siteName}` },
    description: settings.heroSubtitle || "Esports cups and leagues in Algeria.",
    icons: favicon ? { icon: favicon } : undefined,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [settings, user] = await Promise.all([getSiteSettings(), getViewer()]);
  const isAdmin = user?.role === "admin";
  const viewer: SiteInfo["user"] = user && { id: user.id, username: user.username, role: user.role };

  const showMaintenance = settings.maintenanceMode && !isAdmin;

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${display.variable} ${arabic.variable} h-full antialiased dark`}
      style={{
        ["--accent-cyan" as any]: settings.primaryColor,
        ["--accent-purple" as any]: settings.accentColor,
      }}
    >
      <body className="min-h-full flex flex-col bg-[var(--background)] text-white">
        
        <svg width="0" height="0" className="absolute" aria-hidden>
          <filter id="melt"><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -9" /></filter>
        </svg>
        {/* Global Announcement Banner */}
        {settings.announcement.enabled && !showMaintenance && (
          <div 
            className="w-full text-center py-2.5 px-4 text-sm font-medium"
            style={{
              backgroundColor: settings.announcement.backgroundColor,
              color: settings.announcement.textColor
            }}
          >
            <span>{settings.announcement.text}</span>
          </div>
        )}

        {showMaintenance ? (
          /* Maintenance Screen */
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-radial-gradient">
            <div className="relative max-w-md w-full p-8 rounded-3xl bg-[var(--surface)] border border-white/[0.04] shadow-2xl space-y-6">
              
              
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-4xl mx-auto">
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
          <SiteProvider
            value={{
              siteName: settings.siteName,
              logoUrl: imageUrl(settings.siteLogo),
              user: viewer,
              footer: {
                footerText: settings.footerText,
                contactEmail: settings.contactEmail,
                contactSupportInfo: settings.contactSupportInfo,
                socials: settings.socials,
              },
            }}
          >
            {children}
          </SiteProvider>
        )}

      </body>
    </html>
  );
}
