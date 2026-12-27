import Link from "next/link";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import MatchList from "@/components/MatchList";
import PageHeader from "@/components/PageHeader";
import { getMatchRows } from "@/lib/queries";

export const metadata = { title: "Matches" };

export default async function MatchesPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { fixtures, results } = await getMatchRows();
  const requested = (await searchParams).view;
  const view = requested === "results" || (requested !== "fixtures" && fixtures.length === 0) ? "results" : "fixtures";
  const shown = view === "results" ? results : fixtures;
  const tabs = [["fixtures", "To play", fixtures.length], ["results", "Results", results.length]] as const;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <PageHeader title="Matches">Every fixture and result, across all tournaments.</PageHeader>
      <main className="wrap flex-1 py-8">
        <nav aria-label="Match view" className="flex gap-1">
          {tabs.map(([key, label, n]) => (
            <Link
              key={key} href={`/matches?view=${key}`} scroll={false} aria-current={view === key ? "page" : undefined}
              className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-4 font-medium ${view === key ? "bg-foreground text-ink" : "text-zinc-300 hover:bg-white/10"}`}
            >
              {label} <span className="opacity-75">{n}</span>
            </Link>
          ))}
        </nav>
        {shown.length > 0 ? <div className="mt-4"><MatchList matches={shown} /></div> : (
          <div className="py-24 text-center">
            <p className="text-lg">{view === "results" ? "No results yet." : "Nothing left to play. Fixtures appear once an organizer makes a draw."}</p>
            <Link href="/tournaments" className="btn btn-primary mt-5">Find a tournament</Link>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
