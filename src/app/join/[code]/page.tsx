import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Users } from "lucide-react";
import TeamJoinForm from "@/components/site/TeamJoinForm";
import { getContent } from "@/lib/content";
import { getRegistrationByCode, normalizePassCode } from "@/lib/registrations";
import { allowCodeLookup } from "@/lib/lookup-limit";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Join a team",
  robots: { index: false, follow: false },
};

export default async function TeamJoinPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const normalized = normalizePassCode(decodeURIComponent(code));
  const allowed = await allowCodeLookup("pass");
  const [content, registration] = await Promise.all([
    getContent(),
    allowed ? getRegistrationByCode(normalized) : Promise.resolve(null),
  ]);
  const event = registration
    ? content.events.find((item) => item.slug === registration.eventSlug)
    : undefined;
  const teamMax = Math.max(1, Number(event?.teamMax) || 1);
  const validTeam = Boolean(registration && event && teamMax > 1 && registration.teamName);

  return (
    <section
      className="section theme-dark register-page"
      style={{ paddingTop: "clamp(124px, 14vh, 156px)" }}
    >
      <div className="container-x">
        <div className="breadcrumb register-crumbs">
          <Link href="/">Home</Link>
          <ChevronRight size={12} />
          <Link href="/register">Register</Link>
          <ChevronRight size={12} />
          <span>Join team</span>
        </div>

        {validTeam && registration && event ? (
          <div className="team-join-layout">
            <aside className="register-aside">
              <p className="eyebrow" style={{ color: "var(--coral)", marginBottom: 16 }}>
                <Users size={13} /> Team invite
              </p>
              <h1 className="register-title">{registration.teamName}</h1>
              <p className="register-copy">
                {registration.fullName} invited you to join their team for {event.name} at{" "}
                {content.site.name}.
              </p>
              <div className="team-join-meta">
                <div>
                  <span>Event</span>
                  <b>{event.name}</b>
                </div>
                <div>
                  <span>Team leader</span>
                  <b>{registration.fullName}</b>
                </div>
                <div>
                  <span>Team size</span>
                  <b>
                    {1 + registration.teammates.length} / {teamMax}
                  </b>
                </div>
                <div>
                  <span>Members</span>
                  <b>
                    {[registration.fullName, ...registration.teammates.map((m) => m.name)].join(
                      ", ",
                    )}
                  </b>
                </div>
              </div>
              <p className="register-aside-note">
                Already joined? <Link href={`/pass/${registration.passCode}`}>Open the team pass</Link>.
              </p>
            </aside>

            <TeamJoinForm
              code={registration.passCode}
              teamName={registration.teamName}
              eventName={event.name}
              leaderName={registration.fullName}
              maxMembers={teamMax}
              currentCount={1 + registration.teammates.length}
            />
          </div>
        ) : (
          <div className="register-form-card pass-not-found">
            <div className="form-head">
              <div>
                <h2>Team invite not found</h2>
                <p>
                  This invite link is invalid or the registration is not a team event.
                  Ask your team leader to share the invite link again.
                </p>
              </div>
            </div>
            <div className="register-success-actions">
              <Link href="/register" className="btn btn-coral btn-sm">
                Register for an event
              </Link>
              <Link href="/pass" className="btn btn-ghost btn-sm">
                Find your pass
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
