import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CareerView from "@/components/CareerView";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import PageHeader from "@/components/PageHeader";
import { getCareers } from "@/lib/queries";

type Props = { params: Promise<{ id: string }> };
const find = async (params: Props["params"]) => {
  const { id } = await params;
  return (await getCareers()).find((c) => c.id === id);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const player = await find(params);
  return player ? { title: player.name } : {};
}

export default async function PlayerPage({ params }: Props) {
  const player = await find(params);
  if (!player) notFound();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <PageHeader title={player.name} morph={`player-${player.id}`}>
        <p>{player.country}{player.played > 0 && `, ranked ${player.rank}`}</p>
        <Link href={`/compare?a=${player.id}`} className="btn btn-line mt-5 bg-background text-base">Compare with another player</Link>
      </PageHeader>
      <CareerView career={player} />
      <Footer />
    </div>
  );
}
