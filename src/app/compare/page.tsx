import ComparePicker from "@/components/ComparePicker";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import PageHeader from "@/components/PageHeader";
import Form from "@/components/ui/Form";
import type { Career } from "@/lib/career";
import { getCareers } from "@/lib/queries";

export const metadata = { title: "Compare players" };

const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
const perMatch = (n: number, c: Career) => (c.played ? n / c.played : 0);

const ROWS: { label: string; value: (c: Career) => number; show?: (n: number) => string; lowWins?: boolean }[] = [
  { label: "Rating", value: (c) => c.rating },
  { label: "Matches won", value: (c) => pct(c.wins, c.played), show: (n) => `${n}%` },
  { label: "Points", value: (c) => c.points },
  { label: "Scored per match", value: (c) => perMatch(c.goalsFor, c), show: (n) => n.toFixed(1) },
  { label: "Conceded per match", value: (c) => perMatch(c.goalsAgainst, c), show: (n) => n.toFixed(1), lowWins: true },
  { label: "Titles", value: (c) => c.titles.length },
];

export default async function ComparePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const careers = await getCareers();
  const a = careers.find((c) => c.id === query.a);
  const b = careers.find((c) => c.id === query.b && c.id !== a?.id);
  const meetings = a && b ? a.matches.filter((m) => m.opponentId === b.id) : [];
  const count = (r: string) => meetings.filter((m) => m.result === r).length;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <PageHeader title="Compare players">Put two players side by side and see who comes out ahead.</PageHeader>
      <main className="wrap max-w-5xl flex-1 py-10">
        <ComparePicker players={careers.map(({ id, name }) => ({ id, name })).sort((x, y) => x.name.localeCompare(y.name))} a={a?.id} b={b?.id} />

        {a && b ? (
          <>
            <table className="mt-10 w-full table-fixed text-center">
              <thead className="sr-only"><tr><th>{a.name}</th><th>Measure</th><th>{b.name}</th></tr></thead>
              <tbody className="divide-y divide-border-subtle">
                {ROWS.map((row) => {
                  const va = row.value(a), vb = row.value(b);
                  const comparable = a.played > 0 && b.played > 0;
                  const better = !comparable || va === vb ? null : va > vb !== Boolean(row.lowWins) ? "a" : "b";
                  const cell = (v: number, side: "a" | "b") => (
                    <td className="py-4">
                      <span className={`inline-block rounded-lg px-3 sm:min-w-20 py-1 text-2xl font-bold ${better === side ? "bg-accent-cyan text-ink" : ""}`}>{row.show ? row.show(v) : v}</span>
                    </td>
                  );
                  return <tr key={row.label}>{cell(va, "a")}<th scope="row" className="font-medium text-zinc-300">{row.label}</th>{cell(vb, "b")}</tr>;
                })}
                <tr>
                  <td className="py-5"><Form results={a.matches.map((m) => m.result)} /></td>
                  <th scope="row" className="font-medium text-zinc-300">Last five</th>
                  <td className="py-5"><Form results={b.matches.map((m) => m.result)} /></td>
                </tr>
              </tbody>
            </table>

            <section className="mt-12">
              <h2 className="display text-2xl">When they met</h2>
              {meetings.length > 0 ? (
                <>
                  <p className="mt-3 text-lg text-zinc-300">{a.name} won {count("W")}, {b.name} won {count("L")}, drawn {count("D")}.</p>
                  <ul className="mt-4 divide-y divide-border-subtle">
                    {meetings.map((m) => (
                      <li key={m.id} className="flex items-center justify-between gap-4 py-3">
                        <span className="min-w-0 text-zinc-300">{m.tournament}, {m.round}</span>
                        <span className="shrink-0 text-xl font-bold">{m.goalsFor} : {m.goalsAgainst}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : <p className="mt-3 text-zinc-300">These two have not played each other yet.</p>}
            </section>
          </>
        ) : (
          <p className="mt-12 text-center text-lg text-zinc-300">Choose two players to compare them.</p>
        )}
      </main>
      <Footer />
    </div>
  );
}
