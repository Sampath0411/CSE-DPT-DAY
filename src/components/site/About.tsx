import CountUp from "@/components/reactbits/CountUp/CountUp";
import TiltedCard from "@/components/reactbits/TiltedCard/TiltedCard";
import Reveal from "@/components/site/Reveal";
import { arenas, totalArenaCount } from "@/data/site";

export default function About({ eventCount }: { eventCount: number }) {
  return (
    <section className="section theme-cream theme-cream-paper" id="about">
      <div className="container-x">
        <Reveal>
          <div className="section-head">
            <span className="eyebrow">About the fest</span>
          </div>
        </Reveal>

        <div className="about-grid">
          <div>
            <Reveal>
              <h2 className="about-title">
                Department Day, run by <span className="underlined">students.</span>
              </h2>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="about-copy">
                <p>
                  For two days every February, the CS&amp;SE Block stops being just
                  classrooms and labs. There is a <strong>24-hour hackathon</strong> in
                  the Innovation Lab, a short film crew taking over the atrium, and a
                  cricket match on the main grounds.
                </p>
                <p>
                  CSE 2K27 is the annual Department Day of Computer Science &amp; Systems
                  Engineering. {eventCount} events across{" "}
                  <strong>{totalArenaCount} arenas</strong>, written, designed and run
                  entirely by students.
                </p>
              </div>
            </Reveal>

            <Reveal delay={0.12}>
              <div className="about-stats">
                <div className="about-stat">
                  <div className="num">
                    <CountUp to={2} duration={1.5} trigger="view" />
                    <em>days</em>
                  </div>
                  <div className="cap">12 and 13 February</div>
                </div>
                <div className="about-stat">
                  <div className="num">
                    <CountUp to={eventCount} duration={1.7} trigger="view" />
                    <em>events</em>
                  </div>
                  <div className="cap">Across six categories</div>
                </div>
                <div className="about-stat">
                  <div className="num">
                    <CountUp to={totalArenaCount} duration={1.6} delay={0.1} trigger="view" />
                    <em>arenas</em>
                  </div>
                  <div className="cap">On and around campus</div>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.16}>
              <div className="arena-list" aria-label="Fest arenas">
                {arenas.map((arena) => (
                  <span className="arena-chip" key={arena}>
                    {arena}
                  </span>
                ))}
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.14}>
            <div className="poster-shell">
              <TiltedCard
                containerWidth="100%"
                containerHeight="clamp(420px, 118vw, 560px)"
                imageWidth="100%"
                imageHeight="clamp(420px, 118vw, 560px)"
                rotateAmplitude={9}
                scaleOnHover={1.03}
                showTooltip={false}
                glare={0.32}
                glareColor="#ffffff"
                shadow={0.55}
                parallax={0.8}
                radius={22}
                intro
              >
                <div className="poster-inner">
                  <div className="poster-top">
                    <span>
                      Dept. of CS&amp;SE
                      <br />
                      Andhra University
                    </span>
                    <span className="stamp">Dept Day &apos;27</span>
                  </div>

                  <div className="poster-mid">
                    <div className="poster-kicker">CSE 2K27 presents</div>
                    <div className="poster-title">
                      <span>Dept</span>
                      <span className="rows">Day</span>
                      <span className="day">2K27</span>
                    </div>
                  </div>

                  <div className="poster-bottom">
                    <div className="poster-date">
                      12-13 FEB
                      <small>CS&amp;SE Block, AUCE, Vizag</small>
                    </div>
                    <div className="poster-barcode" aria-hidden="true" />
                  </div>
                </div>
              </TiltedCard>
            </div>
            <p className="poster-caption">Dept Day &apos;27 poster</p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
