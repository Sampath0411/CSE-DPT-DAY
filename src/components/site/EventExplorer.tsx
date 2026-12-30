"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import EventCard from "@/components/site/EventCard";
import { categories, type CategoryId, type FestEvent } from "@/data/site";

type FilterId = "all" | CategoryId;

export default function EventExplorer({
  events,
  deadline,
  dates,
}: {
  events: FestEvent[];
  deadline: string;
  dates: string;
}) {
  const [active, setActive] = useState<FilterId>("all");

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: events.length };
    for (const event of events) {
      map[event.category] = (map[event.category] ?? 0) + 1;
    }
    return map;
  }, [events]);

  const visible = useMemo(
    () => (active === "all" ? events : events.filter((e) => e.category === active)),
    [active, events],
  );

  return (
    <div>
      <div className="filters-row">
        <div className="filters" role="tablist" aria-label="Filter events by category">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active === cat.id}
              className={`filter-btn ${active === cat.id ? "active" : ""}`}
              onClick={() => setActive(cat.id)}
            >
              {cat.label}
              <span className="count">{counts[cat.id] ?? 0}</span>
            </button>
          ))}
        </div>
        <span className="filters-note" aria-live="polite">
          Showing {visible.length} of {events.length} events
        </span>
      </div>

      <div className="events-grid">
        {visible.length === 0 ? (
          <div className="empty-state">
            <b>Nothing in this category.</b>
            <p>Try another category or check back soon.</p>
          </div>
        ) : (
          visible.map((event) => (
            <EventCard
              key={event.slug}
              event={event}
              index={events.findIndex((e) => e.slug === event.slug)}
            />
          ))
        )}
      </div>

      <div className="lineup-foot">
        <p>
          Every event runs <b>{dates}</b> in the CS&amp;SE Block.
          <br />
          You can sign up for up to three events. Registration closes {deadline}.
        </p>
        <Link href="/register" className="btn btn-lime btn-sm">
          Register for events
          <ArrowUpRight size={15} strokeWidth={2.4} />
        </Link>
      </div>
    </div>
  );
}
