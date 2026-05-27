"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { I } from "@/components/ui/Icon";
import { ic } from "@/lib/icons";

interface Props {
  tournamentId: string;
  status: string;
}

export default function TournamentDetailClient({ tournamentId, status }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ text: "", type: "" });

  const handleJoin = async () => {
    setLoading(true);
    setMsg({ text: "", type: "" });

    try {
      const res = await fetch("/api/tournaments/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tournamentId }),
      });
      const data = await res.json();

      if (!res.ok) {
        // If unauthorized, redirect to login
        if (res.status === 401) {
          router.push(`/login?redirect=/tournaments/${tournamentId}`);
          return;
        }
        throw new Error(data.error || "Failed to join tournament");
      }

      setMsg({ text: "Successfully registered! Awaiting organizer approval.", type: "success" });
      router.refresh();
    } catch (err: any) {
      setMsg({ text: err.message || "Something went wrong.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      {status === "registration" && (
        <button
          onClick={handleJoin}
          disabled={loading}
          className="w-full py-4 rounded-xl font-bold text-sm bg-gradient-to-r from-[var(--accent-cyan)] to-[var(--accent-purple)] text-black shadow-xl shadow-cyan-500/20 hover:shadow-cyan-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
        >
          {loading ? (
            <><I d={ic.spin} s={18} c="animate-spin" /> Joining...</>
          ) : (
            "Join Tournament"
          )}
        </button>
      )}

      {msg.text && (
        <div className={`p-3 rounded-xl text-xs font-semibold text-center border ${
          msg.type === "success"
            ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
            : "bg-red-500/10 border-red-500/20 text-red-400"
        }`}>
          {msg.text}
        </div>
      )}
    </div>
  );
}
