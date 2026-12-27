"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";

type Entry = { id: string; name: string; detail: string };
type Hit = { href: string; name: string; detail: string };

const PAGES: Hit[] = [
  { href: "/tournaments", name: "Tournaments", detail: "Page" },
  { href: "/matches", name: "Matches", detail: "Page" },
  { href: "/leaderboard", name: "Rankings", detail: "Page" },
  { href: "/compare", name: "Compare players", detail: "Page" },
];

const OPEN = "site-search:open";
/** Opens the search box from anywhere on the page. */
export const openSearch = () => window.dispatchEvent(new Event(OPEN));

export default function SearchDialog() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<Hit[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const open = () => {
    if (dialog.current?.open) return;
    setQuery("");
    setActive(0);
    setFailed(false);
    dialog.current?.showModal();
    fetch("/api/search")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { players: Entry[]; tournaments: Entry[] }) =>
        setIndex([
          ...d.tournaments.map((t) => ({ href: `/tournaments/${t.id}`, name: t.name, detail: t.detail })),
          ...d.players.map((p) => ({ href: `/players/${p.id}`, name: p.name, detail: `Player, ${p.detail}` })),
        ])
      )
      .catch(() => setFailed(true));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN, open);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN, open);
    };
  }, []);

  const hits = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = [...(q ? [] : PAGES), ...(index || []), ...(q ? PAGES : [])];
    return all.filter((h) => h.name.toLowerCase().includes(q)).slice(0, 8);
  }, [query, index]);

  const go = (hit?: Hit) => {
    if (!hit) return;
    dialog.current?.close();
    router.push(hit.href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") setActive((a) => Math.min(a + 1, hits.length - 1));
    else if (e.key === "ArrowUp") setActive((a) => Math.max(a - 1, 0));
    else if (e.key === "Enter") go(hits[active]);
    else return;
    e.preventDefault();
  };

  return (
    <>
      <button onClick={open} className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-zinc-300 hover:bg-white/10 hover:text-white" aria-label="Search" title="Search (Ctrl K)">
        <I d={ic.search} s={20} />
      </button>
      <dialog
        ref={dialog}
        aria-label="Search"
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="mx-auto mt-[12vh] w-[min(36rem,calc(100vw-2rem))] rounded-xl bg-surface p-0 text-foreground shadow-2xl backdrop:bg-ink/70"
      >
        <div onKeyDown={onKeyDown}>
          <input
            autoFocus
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            placeholder="Find a player or tournament"
            role="combobox"
            aria-label="Find a player or tournament"
            aria-expanded="true"
            aria-controls="search-hits"
            aria-activedescendant={hits[active] ? `hit-${active}` : undefined}
            className="w-full border-b border-border-subtle bg-transparent px-5 py-4 text-lg placeholder:text-zinc-500 focus:outline-none"
          />
          <ul id="search-hits" role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
            {hits.map((h, i) => (
              <li
                key={h.href} id={`hit-${i}`} role="option" aria-selected={i === active}
                onMouseEnter={() => setActive(i)} onClick={() => go(h)}
                className={`flex cursor-pointer items-center justify-between gap-4 rounded-lg px-3 py-3 ${i === active ? "bg-accent-cyan text-ink" : ""}`}
              >
                <span className="truncate font-medium">{h.name}</span>
                <span className="shrink-0 text-sm opacity-80">{h.detail}</span>
              </li>
            ))}
            {hits.length === 0 && (
              <li className="px-3 py-6 text-center text-zinc-400">
                {failed ? "Search could not load. Close this and try again." : index ? `Nothing matches “${query}”.` : "Loading…"}
              </li>
            )}
          </ul>
        </div>
      </dialog>
    </>
  );
}
