"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSite } from "@/components/SiteContext";

interface Props {
  tournamentId: string;
  name: string;
  phase: "open" | "closed" | "live" | "finished";
  entries: { userId: string; status: "pending" | "approved" | "rejected" }[];
}

const ENTRY = {
  pending: "Your entry is waiting for the organizer to confirm it.",
  approved: "You are in. Your fixtures appear here after the draw.",
  rejected: "The organizer declined your entry.",
};

export default function TournamentDetailClient({ tournamentId, name, phase, entries }: Props) {
  const router = useRouter();
  const { user } = useSite();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const entry = entries.find((e) => e.userId === user?.id);

  const enter = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/tournaments/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tournamentId }),
      });
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.refresh();
    } catch (e) {
      setError((e instanceof Error && e.message) || "Your entry was not sent. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: name, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // The visitor closed the share sheet, or the browser blocked the clipboard.
    }
  };

  return (
    <div>
      {entry ? (
        <p className="rounded-lg bg-deep px-4 py-3 font-medium">{ENTRY[entry.status]}</p>
      ) : phase === "open" ? (
        user ? (
          <button onClick={enter} disabled={loading} className="btn btn-primary w-full text-lg">
            {loading ? "Sending entry…" : "Enter tournament"}
          </button>
        ) : (
          <Link href="/login" className="btn btn-primary w-full text-lg">Log in to enter</Link>
        )
      ) : null}
      {error && <p role="alert" className="mt-3 rounded-lg bg-live px-4 py-3 font-medium text-white">{error}</p>}
      <div className="mt-3 flex gap-2">
        <a href={`/api/tournaments/calendar?id=${tournamentId}`} className="btn btn-line flex-1">Add to calendar</a>
        <button onClick={share} className="btn btn-line flex-1" aria-live="polite">{copied ? "Link copied" : "Share"}</button>
      </div>
    </div>
  );
}
