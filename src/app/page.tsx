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
import { getRegistrationCounts } from "@/lib/registrations";
import { sumPrize } from "@/data/site";
import { copyVars, fillTemplate } from "@/lib/template";

export default async function HomePage() {
  const [content, counts] = await Promise.all([getContent(), getRegistrationCounts()]);
  const { site, events, winners, team, schedule, faqs, sponsors, arenas, copy, controls } =
    content;
  const prizeTotal = sumPrize(events);
  const vars = copyVars(content);
  const paused = controls.registrationsPaused;
  const showCounts = controls.showCounts;

  return (
    <>
      <Hero
        site={site}
        eventCount={events.length}
        prizeTotal={prizeTotal}
        arenaCount={arenas.length}
      />
      <Marquee arenas={arenas} />
      <About
        eventCount={events.length}
        arenas={arenas}
        copy={copy}
        vars={vars}
      />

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
                {fillTemplate(copy.lineupTitle, vars)
                  .split(/\r?\n/)
                  .map((line, index) => (
                    <span key={index}>
                      {index > 0 && <br />}
                      {line}
                    </span>
                  ))}
              </h2>
            </Reveal>
            <Reveal delay={0.08}>
              <p className="lineup-copy">{fillTemplate(copy.lineupCopy, vars)}</p>
            </Reveal>
          </div>

          <EventExplorer
            events={events}
            deadline={site.deadline}
            dates={site.dates}
            counts={counts}
            paused={paused}
            showCounts={showCounts}
          />
        </div>
      </section>

      <Schedule
        site={site}
        schedule={schedule}
        title={fillTemplate(copy.scheduleTitle, vars)}
        note={fillTemplate(copy.scheduleCopy, vars)}
        eventSlugs={events.map((event) => event.slug)}
        eventCount={events.length}
      />
      <WallOfFame winners={winners} />
      <Sponsors sponsors={sponsors} city={site.city} />
      <Team team={team} />
      <Faq site={site} faqs={faqs} copy={copy} />
    </>
  );
}
