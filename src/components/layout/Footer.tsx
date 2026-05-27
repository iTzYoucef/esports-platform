import Link from "next/link";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";
import { getSiteSettings } from "@/lib/settings-store";

export default function Footer() {
  const settings = getSiteSettings();

  return (
    <footer className="border-t border-white/[0.04] bg-[var(--surface)] mt-auto">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
          <div className="lg:col-span-1">
            <Link href="/" className="flex items-center gap-2.5 mb-4 group">
              {settings.siteLogo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={settings.siteLogo} alt="Logo" className="h-8 max-w-[120px] object-contain animate-[fade-in_.3s_ease-out]" />
              ) : (
                <>
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[var(--accent-cyan)] to-[var(--accent-purple)] flex items-center justify-center transition-transform group-hover:scale-105">
                    <I d={ic.gamepad} s={16} c="text-white" />
                  </div>
                  <span className="text-base font-bold">
                    {settings.siteName}
                  </span>
                </>
              )}
            </Link>
            <p className="text-sm text-zinc-500 leading-relaxed">
              {settings.contactSupportInfo || "The premier competitive platform for eFootball esports worldwide. Built for champions."}
            </p>
          </div>
          
          <div>
            <h4 className="text-sm font-semibold mb-4 text-white">Platform</h4>
            <ul className="space-y-2.5">
              <li><Link href="/tournaments" className="text-sm text-zinc-500 hover:text-[var(--accent-cyan)] transition-colors">Tournaments</Link></li>
              <li><Link href="/leaderboard" className="text-sm text-zinc-500 hover:text-[var(--accent-cyan)] transition-colors">Leaderboards</Link></li>
              <li><Link href="/profile" className="text-sm text-zinc-500 hover:text-[var(--accent-cyan)] transition-colors">Profile</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="text-sm font-semibold mb-4 text-white">Contact & Support</h4>
            <ul className="space-y-2.5">
              {settings.contactEmail && (
                <li>
                  <a href={`mailto:${settings.contactEmail}`} className="text-sm text-zinc-500 hover:text-[var(--accent-cyan)] transition-colors flex items-center gap-1.5">
                    <I d={ic.mail} s={14} /> {settings.contactEmail}
                  </a>
                </li>
              )}
              <li><Link href="/admin" className="text-sm text-zinc-500 hover:text-amber-400 transition-colors flex items-center gap-1.5"><I d={ic.shield} s={14} /> Admin Portal</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="text-sm font-semibold mb-4 text-white">Follow Us</h4>
            <div className="flex items-center gap-3">
              {settings.socials.twitter && (
                <a href={settings.socials.twitter} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-[var(--accent-cyan)] hover:border-[var(--accent-cyan)]/30 hover:bg-[var(--accent-cyan)]/5 transition-all font-mono" title="Twitter">
                  X
                </a>
              )}
              {settings.socials.discord && (
                <a href={settings.socials.discord} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-[var(--accent-cyan)] hover:border-[var(--accent-cyan)]/30 hover:bg-[var(--accent-cyan)]/5 transition-all font-mono" title="Discord">
                  D
                </a>
              )}
              {settings.socials.youtube && (
                <a href={settings.socials.youtube} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-[var(--accent-cyan)] hover:border-[var(--accent-cyan)]/30 hover:bg-[var(--accent-cyan)]/5 transition-all font-mono" title="YouTube">
                  Y
                </a>
              )}
              {settings.socials.instagram && (
                <a href={settings.socials.instagram} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-[var(--accent-cyan)] hover:border-[var(--accent-cyan)]/30 hover:bg-[var(--accent-cyan)]/5 transition-all font-mono" title="Instagram">
                  I
                </a>
              )}
            </div>
          </div>
        </div>
        
        <div className="pt-8 border-t border-white/[0.04] flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-zinc-600">
            {settings.footerText || `© 2026 ${settings.siteName}. All rights reserved.`}
          </p>
        </div>
      </div>
    </footer>
  );
}
