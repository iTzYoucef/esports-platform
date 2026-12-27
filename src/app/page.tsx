import Link from "next/link";
import FeaturedCard from "@/components/home/FeaturedCard";
import FormatPicker from "@/components/home/FormatPicker";
import Hero from "@/components/home/Hero";
import LiveBanner from "@/components/home/LiveBanner";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import MatchList from "@/components/MatchList";
import Shared from "@/components/morph/Shared";
import MorphField from "@/components/morph/MorphField";
import Form from "@/components/ui/Form";
import FormatMark from "@/components/ui/FormatMark";
import { imageUrl } from "@/lib/images";
import { getCareers, getMatchRows, getSpotlight, getSummaries } from "@/lib/queries";
import { getSiteSettings } from "@/lib/settings-store";

export default async function Home() {
  const [settings, careers, summaries, { results }, nextMatch] = await Promise.all([getSiteSettings(), getCareers(), getSummaries(), getMatchRows(), getSpotlight()]);
  const ranked = careers.filter((c) => c.played > 0);
  const tournaments = settings.features.tournamentsEnabled ? summaries.slice(0, 4) : [];
  const spotlight = settings.features.tournamentsEnabled ? nextMatch : null;
  const title = (settings.heroTitle || "Pick your game.<br />Take the title.").split(/<br\s*\/?>/);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <MorphField />

      <Hero title={title} subtitle={settings.heroSubtitle} banner={imageUrl(settings.heroBanner)} tournaments={tournaments} />

      {tournaments.length > 0 && (
        <section className="relative z-10">
          <div className="wrap grid items-center gap-x-6 pt-16 lg:min-h-svh lg:grid-cols-12 lg:pt-0">
            <div className="lg:col-span-7">
              <h2 className="unfold display text-[clamp(3rem,8vw,8.5rem)]">Something to play for</h2>
              <p className="mt-6 max-w-lg text-lg text-zinc-300">Every tournament ends with one name on the cup. Find yours below.</p>
              <Link href="/tournaments" className="btn btn-line mt-8 text-lg">All tournaments</Link>
            </div>
            <div data-morph="trophy" className="flex h-[95vw] items-center justify-center lg:col-span-5 lg:h-[min(46rem,82svh)]">
              <FormatMark type="Cup" className="morph-still w-1/2 text-bone transition-opacity" />
            </div>
          </div>
          <div data-morph="drop" className="wrap grid gap-x-6 gap-y-16 py-16 md:grid-cols-2 lg:pb-32">
            {tournaments.map((t, i) => (
              // An odd one out takes the full width, so there is never a hole in the grid.
              <div key={t.id} className={i === 0 && tournaments.length % 2 === 1 ? "md:col-span-2" : ""}>
                <FeaturedCard t={t} large={i === 0 && tournaments.length % 2 === 1} />
              </div>
            ))}
          </div>
        </section>
      )}

      {spotlight && <LiveBanner spotlight={spotlight} ratings={Object.fromEntries(careers.map((c) => [c.id, c.rating]))} />}

      {ranked.length > 0 && (
          <section data-morph="drop" className="wrap relative z-10 grid gap-x-16 gap-y-20 py-20 lg:grid-cols-2 lg:py-32">
            <div>
              <h2 className="unfold display text-[clamp(2.1rem,4.3vw,4.1rem)]">Top players right now</h2>
              <ol className="mt-8 divide-y divide-border-subtle">
                {ranked.slice(0, 5).map((p) => (
                  <li key={p.id} className="flex items-center gap-4 py-3.5">
                    <span className="w-5 text-quiet">{p.rank}</span>
                    <Link href={`/players/${p.id}`} className="min-w-0 flex-1 truncate text-lg font-semibold hover:underline"><Shared name={`player-${p.id}`}><span className="inline-block">{p.name}</span></Shared></Link>
                    <span className="hidden sm:block"><Form results={p.matches.map((m) => m.result)} /></span>
                    <span className="w-14 text-right text-lg font-bold">{p.rating}</span>
                  </li>
                ))}
              </ol>
              <Link href="/leaderboard" className="mt-4 inline-block py-2 font-semibold text-bone hover:text-foreground">Full rankings</Link>
            </div>
            <div>
            <h2 className="unfold display text-[clamp(2.1rem,4.3vw,4.1rem)]">Latest results</h2>
            <div className="mt-8"><MatchList matches={results.slice(0, 5)} showTournament={false} /></div>
            <Link href="/matches?view=results" className="mt-4 inline-block py-2 font-semibold text-bone hover:text-foreground">All results</Link>
            </div>
          </section>
      )}

      <FormatPicker />

      <section className="wrap relative z-10 pb-28 pt-10 lg:pb-44">
        <div data-morph="controller" className="h-[60vw] max-h-[60svh]" />
        <h2 className="unfold display text-[clamp(3rem,9.6vw,9.5rem)]">Run your own tournament</h2>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
          <p className="max-w-xl text-lg text-zinc-300">Pick a format, approve your players, and make the draw. Tables and brackets fill themselves in as you enter scores.</p>
          <Link href="/organizer/create" className="btn btn-primary text-lg">Create a tournament</Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
