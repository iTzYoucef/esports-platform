import Link from "next/link";
import { redirect } from "next/navigation";
import CareerView from "@/components/CareerView";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import PageHeader from "@/components/PageHeader";
import { getCareers, getMatchRows } from "@/lib/queries";
import { getViewer } from "@/lib/session";
import { getAllTournaments } from "@/lib/tournament-store";

export const metadata = { title: "My profile" };

const ENTRY = { pending: "Waiting for the organizer", approved: "You are in", rejected: "Entry declined" };

export default async function ProfilePage() {
  const user = await getViewer();
  if (!user) redirect("/login");

  const [careers, tournaments, { fixtures }] = await Promise.all([getCareers(), getAllTournaments(), getMatchRows()]);
  const career = careers.find((c) => c.id === user.id);
  const entries = tournaments.flatMap((t) => {
    const entry = t.participants.find((p) => p.userId === user.id);
    return entry ? [{ id: t.id, name: t.name, status: entry.status }] : [];
  });
  const next = fixtures.filter((m) => m.home.id === user.id || m.away.id === user.id).slice(0, 5);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <PageHeader title={user.username}>
        {user.email}. {user.country}, joined {new Date(user.createdAt).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}.
      </PageHeader>
      {career ? (
        <CareerView career={career}>
          <section>
            <h2 className="display text-2xl">Up next</h2>
            {next.length > 0 ? (
              <ul className="mt-4 divide-y divide-border-subtle">
                {next.map((m) => {
                  const rival = m.home.id === user.id ? m.away : m.home;
                  return (
                    <li key={m.id} className="py-3">
                      <Link href={`/compare?a=${user.id}&b=${rival.id}`} className="font-semibold hover:underline">{rival.name}</Link>
                      <div className="text-sm text-zinc-400">{m.tournament}, {m.round}</div>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="mt-4 text-zinc-300">No fixtures waiting.</p>}
          </section>
          <section>
            <h2 className="display text-2xl">Your entries</h2>
            {entries.length > 0 ? (
              <ul className="mt-4 divide-y divide-border-subtle">
                {entries.map((e) => (
                  <li key={e.id} className="py-3">
                    <Link href={`/tournaments/${e.id}`} className="font-semibold hover:underline">{e.name}</Link>
                    <div className="text-sm text-zinc-400">{ENTRY[e.status]}</div>
                  </li>
                ))}
              </ul>
            ) : <Link href="/tournaments" className="btn btn-primary mt-4">Find a tournament</Link>}
          </section>
        </CareerView>
      ) : (
        <main className="wrap flex-1 py-16 text-lg">This account is suspended. Contact support if you think that is a mistake.</main>
      )}
      <Footer />
    </div>
  );
}
