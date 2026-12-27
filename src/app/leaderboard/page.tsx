import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import LeaderboardClient from "@/components/LeaderboardClient";
import PageHeader from "@/components/PageHeader";
import { getCareers } from "@/lib/queries";

export const metadata = { title: "Rankings" };

export default async function LeaderboardPage() {
  const players = (await getCareers()).map((c) => ({
    id: c.id, rank: c.rank, name: c.name, country: c.country, rating: c.rating, points: c.points,
    played: c.played, wins: c.wins, draws: c.draws, losses: c.losses, titles: c.titles.length,
    form: c.matches.slice(0, 5).map((m) => m.result),
  }));

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <PageHeader title="Rankings">
        Everyone starts at 1000. Beat a higher-rated player and you gain more than you would from beating a lower one.
      </PageHeader>
      <LeaderboardClient players={players} />
      <Footer />
    </div>
  );
}
