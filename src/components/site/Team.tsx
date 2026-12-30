import SpotlightCard from "@/components/reactbits/SpotlightCard/SpotlightCard";
import Reveal from "@/components/site/Reveal";
import { avatarColor, initials } from "@/components/site/helpers";
import type { TeamMember } from "@/data/site";

export default function Team({ team }: { team: TeamMember[] }) {
  return (
    <section className="section theme-cream" id="team" style={{ paddingTop: 0 }}>
      <div className="container-x">
        <Reveal>
          <div className="section-head">
            <span className="eyebrow">Core team</span>
          </div>
        </Reveal>

        <div className="team-head">
          <Reveal>
            <h2 className="team-title">Who is running the fest</h2>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="team-copy">
              Students from CS&amp;SE coordinate CSE 2K27 with a volunteer crew of
              forty. Find us at the help desk near the Atrium, or email before the
              fest.
            </p>
          </Reveal>
        </div>

        <div className="team-grid">
          {team.length === 0 ? (
            <div className="empty-state">
              <b>No core team members added yet.</b>
              <p>Add the people running the fest from the admin panel.</p>
            </div>
          ) : (
            team.map((member, i) => (
              <Reveal key={`${member.name}-${i}`} delay={i * 0.05}>
                <SpotlightCard
                  theme="light"
                  className="team-card-root"
                  spotlightColor={avatarColor[member.accent]}
                  intensity={0.5}
                  spotlightSize={360}
                  proximity={70}
                  borderGlow={0.35}
                  ambient
                >
                  <div className="team-card-inner">
                    <div className="team-top">
                      <span
                        className="team-avatar"
                        style={{ backgroundColor: avatarColor[member.accent] }}
                        aria-hidden="true"
                      >
                        {initials(member.name)}
                      </span>
                    </div>

                    <h3 className="team-name">{member.name}</h3>
                    <div className="team-role">{member.role}</div>
                    <p className="team-focus">{member.focus}</p>

                    <div className="team-foot">
                      <span>{member.year}</span>
                    </div>
                  </div>
                </SpotlightCard>
              </Reveal>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
