import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowUpRight, Calendar, MapPin, Users } from "lucide-react";
import SpotlightCard from "@/components/reactbits/SpotlightCard/SpotlightCard";
import { accentColor, categoryIcon } from "@/components/site/helpers";
import { categoryLabel, type FestEvent } from "@/data/site";
import {
  countLine,
  eventStateLabel,
  getEventAvailability,
  seatsLine,
} from "@/lib/registration-rules";

interface EventCardProps {
  event: FestEvent;
  index: number;
  total: number;
  counts: Record<string, number>;
  paused: boolean;
  showCounts: boolean;
}

export default function EventCard({
  event,
  index,
  total,
  counts,
  paused,
  showCounts,
}: EventCardProps) {
  const Icon = categoryIcon[event.category];
  const availability = getEventAvailability(event, counts, { registrationsPaused: paused });
  const closedLabel = availability.state !== "open" ? eventStateLabel(availability) : "";
  const showRegRow = showCounts || Boolean(closedLabel);

  return (
    <Link
      href={`/events/${event.slug}`}
      className="event-card-link"
      style={{ "--accent-color": accentColor[event.accent] } as CSSProperties}
    >
      <SpotlightCard
        className="event-card-root"
        spotlightColor={accentColor[event.accent]}
        intensity={0.32}
        spotlightSize={420}
        softness={0.62}
        proximity={70}
        borderGlow={0.45}
        ambient
        grain={0.25}
      >
        <div className="event-card-inner">
          <div className="event-card-top">
            <span className="event-index">
              {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </span>
            {event.featured ? (
              <span className="event-badge event-badge-featured">Flagship</span>
            ) : (
              <span className="event-badge">
                <Icon size={11} strokeWidth={2.2} />
                {categoryLabel(event.category)}
              </span>
            )}
          </div>

          <h3 className="event-title">{event.name}</h3>
          <p className="event-desc">{event.description}</p>

          <div className="event-meta">
            <div className="event-meta-row">
              <Calendar size={13} strokeWidth={2} />
              {event.date}, {event.day}
            </div>
            <div className="event-meta-row">
              <MapPin size={13} strokeWidth={2} />
              {event.venue}
            </div>
            <div className="event-meta-row">
              <Users size={13} strokeWidth={2} />
              {event.teamSize}, {event.fee}
            </div>
            {showRegRow && (
              <div className="event-reg-row">
                {closedLabel ? (
                  <span className={`event-reg-pill ${availability.state}`}>{closedLabel}</span>
                ) : (
                  <span className="event-reg-pill open">Registrations open</span>
                )}
                {showCounts && (
                  <span className="event-reg-count">{countLine(availability)}</span>
                )}
                {showCounts && availability.state === "open" && availability.seatsLeft !== null && (
                  <span className="event-reg-seats">{seatsLine(availability)}</span>
                )}
              </div>
            )}
          </div>

          <div className="event-foot">
            <div className="event-prize">
              <small>Prize pool</small>
              <b>{event.prize}</b>
            </div>
            <span className="arrow-chip" aria-hidden="true">
              <ArrowUpRight size={17} strokeWidth={2.2} />
            </span>
          </div>
        </div>
      </SpotlightCard>
    </Link>
  );
}
