import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import PageHeader from "@/components/PageHeader";
import TournamentsClient from "@/components/TournamentsClient";
import { getSummaries } from "@/lib/queries";
import { getSiteSettings } from "@/lib/settings-store";

export default async function TournamentsPage() {
  const settings = await getSiteSettings();
  const open = settings.features.tournamentsEnabled;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <PageHeader title="Tournaments">
        {open ? "Pick a cup or a league, ask for a place, and the organizer confirms you." : (
          <>Tournaments are switched off for now.{settings.contactEmail && <> Questions? Write to <a className="text-accent-cyan underline" href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a>.</>}</>
        )}
      </PageHeader>
      {open && <TournamentsClient tournaments={await getSummaries()} />}
      <Footer />
    </div>
  );
}
