"use client";
import { useRouter } from "next/navigation";

type Option = { id: string; name: string };

export default function ComparePicker({ players, a, b }: { players: Option[]; a?: string; b?: string }) {
  const router = useRouter();
  const pick = (side: "a" | "b", id: string) => {
    const next = new URLSearchParams({ ...(a && { a }), ...(b && { b }), [side]: id });
    router.replace(`/compare?${next}`, { scroll: false });
  };
  const select = (side: "a" | "b", value: string | undefined, other: string | undefined, label: string) => (
    <label className="block min-w-0">
      <span className="text-zinc-300">{label}</span>
      <select value={value || ""} onChange={(e) => pick(side, e.target.value)} className="mt-2 min-h-12 w-full rounded-lg bg-deep px-3 text-lg font-semibold sm:px-4">
        <option value="" disabled>Choose a player</option>
        {players.map((p) => <option key={p.id} value={p.id} disabled={p.id === other}>{p.name}</option>)}
      </select>
    </label>
  );
  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-10">
      {select("a", a, b, "First player")}
      {select("b", b, a, "Second player")}
    </div>
  );
}
