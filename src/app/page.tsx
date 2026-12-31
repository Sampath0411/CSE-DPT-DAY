import Hero from "@/components/site/Hero";
import Marquee from "@/components/site/Marquee";
import About from "@/components/site/About";
import EventExplorer from "@/components/site/EventExplorer";
import Schedule from "@/components/site/Schedule";
import WallOfFame from "@/components/site/WallOfFame";
import Sponsors from "@/components/site/Sponsors";
import Team from "@/components/site/Team";
import Faq from "@/components/site/Faq";
import Reveal from "@/components/site/Reveal";
import { getContent } from "@/lib/content";
import { sumPrize, totalArenaCount } from "@/data/site";

export default async function HomePage() {
  const { site, events, winners, team } = await getContent();
  const prizeTotal = sumPrize(events);

  return (
    <>
      <Hero site={site} eventCount={events.length} prizeTotal={prizeTotal} />
      <Marquee />
      <About eventCount={events.length} />

      <section className="section theme-dark" id="lineup">
        <div className="container-x">
          <Reveal>
            <div className="section-head">
              <span className="eyebrow">The lineup</span>
            </div>
          </Reveal>

          <div className="lineup-head">
            <Reveal>
              <h2 className="lineup-title">
                {totalArenaCount} arenas.
                <br />
                {events.length} ways to win.
              </h2>
            </Reveal>
            <Reveal delay={0.08}>
              <p className="lineup-copy">
                From a <strong>24-hour hackathon</strong> to the last ball of the
                cricket final, every event is built for students who would rather
                play than watch. Pick your arena, read the rules, bring your team.
              </p>
            </Reveal>
          </div>

          <EventExplorer events={events} deadline={site.deadline} dates={site.dates} />
        </div>
      </section>

      <Schedule
        site={site}
        eventSlugs={events.map((event) => event.slug)}
        eventCount={events.length}
      />
      <WallOfFame winners={winners} />
      <Sponsors />
      <Team team={team} />
      <Faq site={site} />
    </>
  );
}
