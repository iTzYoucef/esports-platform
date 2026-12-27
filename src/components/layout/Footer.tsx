"use client";
import Link from "next/link";
import { useSite } from "@/components/SiteContext";

const SOCIALS = [["discord", "Discord"], ["youtube", "YouTube"], ["instagram", "Instagram"], ["twitter", "X"]] as const;

export default function Footer() {
  const { siteName, logoUrl, footer } = useSite();
  const link = "inline-block py-1.5 text-zinc-300 hover:text-white hover:underline";

  return (
    <footer className="mt-auto border-t border-border-subtle">
      <div className="wrap grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div>
          <Link href="/" className="flex items-center gap-3 text-lg font-semibold">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {logoUrl && <img src={logoUrl} alt="" className="logo-tile size-11 object-contain" />}
            {siteName}
          </Link>
          <p className="mt-4 max-w-xs text-zinc-400">{footer.contactSupportInfo}</p>
        </div>
        <nav aria-label="Compete">
          <h2 className="font-sans font-semibold [font-stretch:normal]">Compete</h2>
          <ul className="mt-2">
            <li><Link href="/tournaments" className={link}>Tournaments</Link></li>
            <li><Link href="/matches" className={link}>Matches</Link></li>
            <li><Link href="/leaderboard" className={link}>Rankings</Link></li>
            <li><Link href="/compare" className={link}>Compare players</Link></li>
          </ul>
        </nav>
        <nav aria-label="Organize">
          <h2 className="font-sans font-semibold [font-stretch:normal]">Organize</h2>
          <ul className="mt-2">
            <li><Link href="/organizer" className={link}>Your tournaments</Link></li>
            <li><Link href="/admin" className={link}>Admin</Link></li>
          </ul>
        </nav>
        <div>
          <h2 className="font-sans font-semibold [font-stretch:normal]">Contact</h2>
          <ul className="mt-2">
            {footer.contactEmail && <li><a href={`mailto:${footer.contactEmail}`} className={link}>{footer.contactEmail}</a></li>}
            {SOCIALS.map(([key, label]) => footer.socials[key] && (
              <li key={key}><a href={footer.socials[key]} target="_blank" rel="noopener noreferrer" className={link}>{label}</a></li>
            ))}
          </ul>
        </div>
      </div>
      <p className="wrap pb-10 text-sm text-zinc-500">{footer.footerText || `© 2026 ${siteName}.`}</p>
    </footer>
  );
}
