"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import SearchDialog from "@/components/SearchDialog";
import { useSite } from "@/components/SiteContext";
import { I } from "@/components/ui/Icon";
import PlayerToken from "@/components/ui/PlayerToken";
import { ic } from "@/lib/icons";

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { siteName, logoUrl, user } = useSite();
  const [menuOpen, setMenuOpen] = useState(false);

  const links = [
    { href: "/tournaments", label: "Tournaments" },
    { href: "/matches", label: "Matches" },
    { href: "/leaderboard", label: "Rankings" },
    { href: "/compare", label: "Compare" },
    ...(user && user.role !== "user" ? [{ href: "/organizer", label: "Organize" }] : []),
    ...(user?.role === "admin" ? [{ href: "/admin", label: "Admin" }] : []),
  ];
  const isCurrent = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const handleLogout = async () => {
    setMenuOpen(false);
    const res = await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    if (res?.ok) {
      router.push("/login");
      router.refresh();
    }
  };

  return (
    <nav aria-label="Main" className="sticky top-3 z-40 mx-[calc(var(--gutter)*.6)] mt-3">
      <div className="glass mx-auto flex h-16 max-w-[106rem] items-center gap-6 rounded-full px-3">
        <Link href="/" className="flex min-w-0 items-center gap-3">
          {logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="" className="logo-tile size-10 object-contain" />
          )}
          <span className="truncate font-semibold">{siteName}</span>
        </Link>

        <div className="ml-auto hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <Link
              key={l.href} href={l.href} aria-current={isCurrent(l.href) ? "page" : undefined}
              className={`rounded-lg px-3 py-2 font-medium transition-colors ${isCurrent(l.href) ? "text-accent-cyan" : "text-zinc-300 hover:bg-white/10 hover:text-white"}`}
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <SearchDialog />
          <div className="hidden items-center gap-2 lg:flex">
            {user ? (
              <>
                <Link href="/profile" className="flex min-h-11 items-center gap-2 rounded-lg px-2 font-medium hover:bg-white/10">
                  <PlayerToken name={user.username} size={28} /> <span className="max-w-32 truncate">{user.username}</span>
                </Link>
                <button onClick={handleLogout} className="min-h-11 rounded-lg px-3 text-zinc-300 hover:bg-white/10 hover:text-white">Log out</button>
              </>
            ) : (
              <>
                <Link href="/login" className="rounded-lg px-3 py-2 font-medium hover:bg-white/10">Log in</Link>
                <Link href="/signup" className="btn btn-primary">Create account</Link>
              </>
            )}
          </div>
          <button
            className="flex size-11 items-center justify-center rounded-lg hover:bg-white/10 lg:hidden"
            onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-controls="mobile-menu" aria-label={menuOpen ? "Close menu" : "Open menu"}
          >
            <I d={menuOpen ? ic.x : ic.menu} s={24} />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="mobile-menu" className="glass absolute inset-x-0 top-[4.5rem] flex flex-col rounded-3xl p-4 text-lg lg:hidden">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setMenuOpen(false)} className={`rounded-lg px-3 py-3 font-medium ${isCurrent(l.href) ? "text-accent-cyan" : ""}`}>{l.label}</Link>
          ))}
          <div className="mt-2 flex gap-2 border-t border-border-subtle pt-4">
            {user ? (
              <>
                <Link href="/profile" onClick={() => setMenuOpen(false)} className="btn btn-primary flex-1">My profile</Link>
                <button onClick={handleLogout} className="btn btn-line flex-1">Log out</button>
              </>
            ) : (
              <>
                <Link href="/signup" onClick={() => setMenuOpen(false)} className="btn btn-primary flex-1">Create account</Link>
                <Link href="/login" onClick={() => setMenuOpen(false)} className="btn btn-line flex-1">Log in</Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
