import { Trophy } from "lucide-react";
import GlareHover from "@/components/reactbits/GlareHover/GlareHover";
import Reveal from "@/components/site/Reveal";
import type { Winner } from "@/data/site";

const tileStyle: Record<string, { bg: string; color: string }> = {
  lime: { bg: "var(--lime)", color: "var(--ink)" },
  coral: { bg: "var(--coral)", color: "var(--ink)" },
  sky: { bg: "var(--sky)", color: "var(--ink)" },
  cream: { bg: "var(--cream)", color: "var(--ink)" },
};

export default function WallOfFame({ winners }: { winners: Winner[] }) {
  const edition = winners.find((w) => w.edition.trim())?.edition ?? "2K26";

  return (
    <section className="section theme-dark" id="wall">
      <div className="container-x">
        <Reveal>
          <div className="section-head">
            <span className="eyebrow">Wall of fame</span>
          </div>
        </Reveal>

        <div className="wall-head">
          <Reveal>
            <h2 className="wall-title">Winners from {edition}</h2>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="wall-sub">
              Who took the trophies home at CSE {edition}. More names get added this
              February.
            </p>
          </Reveal>
        </div>

        <div className="wall-grid">
          {winners.length === 0 ? (
            <div className="empty-state">
              <b>No winners added yet.</b>
              <p>Add last year&apos;s winners from the admin panel.</p>
            </div>
          ) : (
            winners.map((winner, i) => {
              const t = tileStyle[winner.accent] ?? tileStyle.lime;
              return (
                <Reveal key={`${winner.title}-${i}`} delay={i * 0.07}>
                  <GlareHover
                    width="100%"
                    height="100%"
                    background={t.bg}
                    borderRadius="24px"
                    borderColor="transparent"
                    glareColor="#ffffff"
                    glareOpacity={0.65}
                    glareAngle={-40}
                    glareSize={110}
                    variant="streak"
                    transitionDuration={750}
                    mode="hover"
                    className="wall-tile"
                  >
                    <div className="wall-tile-inner" style={{ color: t.color }}>
                      <div className="wall-tile-top">
                        <span>{winner.edition || "Previous"} winner</span>
                      </div>

                      <h3 className="wall-tile-title">{winner.title}</h3>
                      <div className="wall-tile-winner">
                        <Trophy size={17} strokeWidth={2.1} />
                        {winner.winner}
                      </div>
                      <p className="wall-tile-note">{winner.note}</p>

                      {winner.stat && <span className="wall-tile-stat">{winner.stat}</span>}
                    </div>
                  </GlareHover>
                </Reveal>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
