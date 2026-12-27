"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const WAIT = 60;

async function post(path: string, body: object) {
  const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong. Try again in a moment.");
}

/** The step after signing up: type the code that was emailed. */
export default function ConfirmCode({ email, onBack }: { email: string; onBack: () => void }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [wait, setWait] = useState(WAIT);

  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const attempt = async (action: () => Promise<void>) => {
    setBusy(true);
    setError("");
    setNote("");
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again in a moment.");
    }
    setBusy(false);
  };

  const confirm = (e: React.FormEvent) => {
    e.preventDefault();
    void attempt(async () => {
      await post("/api/auth/verify", { email, code });
      router.push("/profile");
      router.refresh();
    });
  };
  const resend = () =>
    void attempt(async () => {
      await post("/api/auth/resend", { email });
      setCode("");
      setNote("A new code is on its way. Only the newest one works.");
      setWait(WAIT);
    });

  return (
    <div>
      <h1 className="display text-4xl sm:text-5xl">Check your email</h1>
      <p className="mt-4 text-lg text-zinc-300">We sent a code to <strong className="break-words text-foreground">{email}</strong>. Enter it here to finish. If it is not there, look in spam.</p>
      <form onSubmit={confirm} className="mt-8">
        <label htmlFor="code" className="font-medium">Code</label>
        <input
          id="code" autoFocus required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,12}" maxLength={12}
          value={code} onChange={(e) => setCode(e.target.value.replace(/[^\d ]/g, ""))}
          aria-describedby="code-message"
          className="mt-2 w-full rounded-lg bg-deep px-4 py-4 text-center text-3xl font-semibold tracking-[0.3em]"
        />
        <div id="code-message" role="status" className="empty:hidden">
          {error && <p className="mt-3 rounded-lg bg-live px-4 py-3 font-medium text-white">{error}</p>}
          {note && <p className="mt-3 text-zinc-300">{note}</p>}
        </div>
        <button type="submit" disabled={busy} className="btn btn-primary mt-5 w-full text-lg">{busy ? "Checking…" : "Confirm email"}</button>
      </form>
      <div className="mt-4 flex flex-wrap justify-between gap-2">
        <button onClick={resend} disabled={busy || wait > 0} className="min-h-11 text-bone hover:text-foreground disabled:text-quiet">
          {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
        </button>
        <button onClick={onBack} className="min-h-11 text-bone hover:text-foreground">Use another email</button>
      </div>
    </div>
  );
}
