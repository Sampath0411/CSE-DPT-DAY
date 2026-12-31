import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  Clock,
  MapPin,
  Ticket,
  Users,
} from "lucide-react";
import EventCard from "@/components/site/EventCard";
import Reveal from "@/components/site/Reveal";
import { accentColor, categoryIcon } from "@/components/site/helpers";
import { getContent } from "@/lib/content";
import { getRegistrationCounts } from "@/lib/registrations";
import {
  countLine,
  eventStateLabel,
  getEventAvailability,
  seatsLine,
} from "@/lib/registration-rules";
import {
  categoryLabel,
  type FestEvent,
} from "@/data/site";

interface Params {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const { events } = await getContent();
  const event = events.find((item) => item.slug === slug);
  if (!event) return { title: "Event not found" };
  return {
    title: `${event.name} - ${categoryLabel(event.category)}`,
    description: event.description,
  };
}

export default async function EventDetailPage({ params }: Params) {
  const { slug } = await params;
  const [content, counts] = await Promise.all([getContent(), getRegistrationCounts()]);
  const { site, events, controls } = content;
  const event: FestEvent | undefined = events.find((item) => item.slug === slug);
  if (!event) notFound();

  const availability = getEventAvailability(event, counts, controls);
  const showCounts = controls.showCounts;
  const stateLabel = eventStateLabel(availability);

  const Icon = categoryIcon[event.category];
  const related = events
    .filter((e) => e.slug !== event.slug)
    .sort((a, b) => {
      const aSame = a.category === event.category ? 0 : 1;
      const bSame = b.category === event.category ? 0 : 1;
      return aSame - bSame;
    })
    .slice(0, 3);

  return (
    <>
      <section
        className="page-hero"
        style={{ "--accent-color": accentColor[event.accent] } as CSSProperties}
      >
        <div className="container-x">
          <div className="breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={12} />
            <Link href="/events">Events</Link>
            <ChevronRight size={12} />
            <span>{event.name}</span>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              alignItems: "center",
              marginBottom: 22,
            }}
          >
            <span className="event-badge" style={{ background: "rgba(243,237,223,0.06)" }}>
              <Icon size={11} strokeWidth={2.2} style={{ color: "var(--accent-color)" }} />
              {categoryLabel(event.category)}
            </span>
            {event.featured && (
              <span className="event-badge event-badge-featured">Flagship event</span>
            )}
            <span className="eyebrow" style={{ color: "rgba(243,237,223,0.48)" }}>
              {event.day} / {event.date}
            </span>
          </div>

          <h1 className="page-title">{event.name}</h1>
          <p className="page-lead" style={{ color: "rgba(243,237,223,0.8)", fontWeight: 500 }}>
            {event.tagline}
          </p>

          <div className="detail-meta-grid" style={{ marginTop: 38 }}>
            <div className="detail-meta-cell">
              <small>Date &amp; time</small>
              <b>{event.date}</b>
              <span>{event.time}</span>
            </div>
            <div className="detail-meta-cell">
              <small>Venue</small>
              <b>{event.venue}</b>
              <span>CS&amp;SE Block, AUCE</span>
            </div>
            <div className="detail-meta-cell">
              <small>Team &amp; entry</small>
              <b>{event.teamSize}</b>
              <span>{event.fee}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section theme-dark">
        <div className="container-x">
          <div className="detail-grid">
            <div className="detail-main">
              <Reveal>
                <div>
                  <div className="detail-block-title">Overview</div>
                  <p className="detail-lead">{event.tagline}</p>
                  <p className="detail-text">{event.description}</p>
                </div>
              </Reveal>

              <Reveal>
                <div>
                  <div className="detail-block-title">Rules</div>
                  <ol className="detail-list">
                    {event.rules.map((rule, i) => (
                      <li key={rule}>
                        <span className="no">{String(i + 1).padStart(2, "0")}</span>
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </Reveal>

              <Reveal>
                <div>
                  <div className="detail-block-title">Judging criteria</div>
                  <ol className="detail-list judging">
                    {event.judging.map((row, i) => (
                      <li key={row}>
                        <span className="no">{String(i + 1).padStart(2, "0")}</span>
                        <span>{row}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </Reveal>

              <Reveal>
                <Link
                  href="/events"
                  className="btn btn-ghost btn-sm"
                  style={{ justifySelf: "start" }}
                >
                  <ArrowLeft size={15} />
                  Back to all events
                </Link>
              </Reveal>
            </div>

            <aside className="detail-aside">
              <Reveal>
                <div className="detail-pass">
                  <div className="detail-pass-kicker">
                    <span>Prize pool</span>
                    <span>2K27</span>
                  </div>
                  <div className="detail-prize">{event.prize}</div>
                  <div className="detail-prize-label">For the winning team</div>

                  {showCounts && (
                    <div className="detail-reg-stats" aria-live="polite">
                      <span>{countLine(availability)}</span>
                      {availability.capacity > 0 && availability.state === "open" && (
                        <b>{seatsLine(availability)}</b>
                      )}
                    </div>
                  )}

                  {availability.isOpen ? (
                    <Link
                      href={`/register?event=${event.slug}`}
                      className="btn btn-coral"
                    >
                      Register for this event
                      <ArrowUpRight size={16} strokeWidth={2.4} />
                    </Link>
                  ) : (
                    <span className="detail-closed-btn" role="status">
                      {stateLabel}
                    </span>
                  )}

                  <div className="detail-pass-rows">
                    <div className="detail-pass-row">
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                        <Clock size={13} /> When
                      </span>
                      <b>{event.date}</b>
                    </div>
                    <div className="detail-pass-row">
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                        <MapPin size={13} /> Where
                      </span>
                      <b style={{ maxWidth: 170 }}>{event.venue}</b>
                    </div>
                    <div className="detail-pass-row">
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                        <Users size={13} /> Team
                      </span>
                      <b>{event.teamSize}</b>
                    </div>
                    <div className="detail-pass-row">
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                        <Ticket size={13} /> Entry
                      </span>
                      <b>{event.fee}</b>
                    </div>
                    <div className="detail-pass-row">
                      <span>Deadline</span>
                      <b>{event.deadline}</b>
                    </div>
                  </div>
                </div>
              </Reveal>

              <div className="detail-help">
                Questions about this event? Write to{" "}
                <a href={`mailto:${site.email}`}>{site.email}</a> or drop by
                the registration desk at the CS&amp;SE Atrium on Day 1.
              </div>
            </aside>
          </div>

          <div
            style={{
              marginTop: "clamp(58px, 8vw, 100px)",
              paddingTop: "clamp(34px, 4vw, 48px)",
              borderTop: "1px solid var(--line-dark-soft)",
            }}
          >
            <div className="section-head">
              <span className="eyebrow">More events</span>
            </div>
            <div className="events-grid">
              {related.map((item) => (
                <EventCard
                  key={item.slug}
                  event={item}
                  index={events.findIndex((e) => e.slug === item.slug)}
                  total={events.length}
                  counts={counts}
                  paused={controls.registrationsPaused}
                  showCounts={showCounts}
                />
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
