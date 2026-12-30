"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import GlareHover from "@/components/reactbits/GlareHover/GlareHover";
import Reveal from "@/components/site/Reveal";
import { schedule, type SiteSettings } from "@/data/site";

interface ScheduleProps {
  site: SiteSettings;
  eventSlugs: string[];
  eventCount: number;
}

export default function Schedule({ site, eventSlugs, eventCount }: ScheduleProps) {
  const [dayIndex, setDayIndex] = useState(0);
  const day = schedule[dayIndex];
  const validSlugs = new Set(eventSlugs);

  return (
    <section className="section theme-cream" id="schedule">
      <div className="container-x">
        <Reveal>
          <div className="section-head">
            <span className="eyebrow">Schedule</span>
          </div>
        </Reveal>

        <div className="schedule-head">
          <Reveal>
            <h2 className="schedule-title">Two days, hour by hour</h2>
          </Reveal>

          <div className="day-tabs" role="tablist" aria-label="Choose a day">
            {schedule.map((d, i) => (
              <button
                key={d.id}
                type="button"
                role="tab"
                aria-selected={dayIndex === i}
                className={`day-tab ${dayIndex === i ? "active" : ""}`}
                onClick={() => setDayIndex(i)}
              >
                <b>{d.label}</b>
                <span>{d.date}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="schedule-layout">
          <div>
            <p className="day-theme" key={`${day.id}-theme`}>
              {day.theme}
            </p>

            <ol className="timeline" key={day.id}>
              {day.items.map((item) => (
                <li
                  key={`${day.id}-${item.time}-${item.title}`}
                  className={`timeline-item ${item.highlight ? "highlight" : ""}`}
                >
                  <span className="timeline-time">{item.time}</span>
                  <span className="timeline-rail" aria-hidden="true">
                    <span className="timeline-dot" />
                  </span>
                  <div className="timeline-body">
                    <div>
                      {item.eventSlug && validSlugs.has(item.eventSlug) ? (
                        <Link href={`/events/${item.eventSlug}`} className="timeline-title">
                          {item.title}
                        </Link>
                      ) : (
                        <span className="timeline-title">{item.title}</span>
                      )}
                      <div className="timeline-venue">
                        <MapPin size={11} strokeWidth={2.2} />
                        {item.venue}
                      </div>
                    </div>
                    <span className="timeline-tag">{item.tag}</span>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <aside className="schedule-aside">
            <GlareHover
              width="100%"
              height="auto"
              background="var(--coral)"
              borderRadius="26px"
              borderColor="rgba(8, 9, 11, 0.2)"
              glareColor="#ffffff"
              glareOpacity={0.7}
              glareAngle={-32}
              glareSize={95}
              variant="sheen"
              transitionDuration={700}
              mode="hover"
              className="deptday-glare"
            >
              <div className="deptday-card">
                <div className="deptday-kicker">
                  <span>Dept Day &apos;27</span>
                  <span>13.02.27</span>
                </div>
                <div className="deptday-title">
                  <span>The</span>
                  <span>Department</span>
                  <span>Day</span>
                </div>
                <div className="deptday-details">
                  <div className="deptday-detail">
                    <span>Dates</span>
                    <b>12-13 Feb 2027</b>
                  </div>
                  <div className="deptday-detail">
                    <span>Venue</span>
                    <b>CS&amp;SE Block, AUCE</b>
                  </div>
                  <div className="deptday-detail">
                    <span>Hours</span>
                    <b>9 AM to 9 PM</b>
                  </div>
                  <div className="deptday-detail">
                    <span>Entry</span>
                    <b>Free with college ID</b>
                  </div>
                </div>
                <Link href="/events" className="deptday-cta">
                  See all {eventCount} events
                  <ArrowUpRight size={16} strokeWidth={2.4} />
                </Link>
              </div>
            </GlareHover>

            <div className="schedule-note">
              <b>Good to know</b>
              All venues are inside the {site.department} block unless marked.
              Outdoor events move indoors if it rains. Updated timings go up on the
              schedule board and on {site.instagram}.
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
