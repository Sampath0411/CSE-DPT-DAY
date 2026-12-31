import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import EventExplorer from "@/components/site/EventExplorer";
import { getContent } from "@/lib/content";
import { sumPrize, totalArenaCount } from "@/data/site";

export const metadata: Metadata = {
  title: "Events",
  description:
    "All events at CSE 2K27: hackathon, film, design, e-sports, sports and culture.",
};

export default async function EventsPage() {
  const { site, events } = await getContent();
  const totalPrize = sumPrize(events);

  return (
    <>
      <section className="page-hero">
        <div className="container-x">
          <div className="breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={12} />
            <span>Events</span>
          </div>
          <p className="eyebrow text-lime" style={{ marginBottom: 18 }}>
            {events.length} events / {totalArenaCount} arenas / {site.dates}
          </p>
          <h1 className="page-title">The lineup</h1>
          <p className="page-lead">
            {events.length} events over two days at the CS&amp;SE Block. Hack, design,
            film, play, or walk the ramp. The total prize pool is ₹
            {totalPrize.toLocaleString("en-IN")}.
          </p>
        </div>
      </section>

      <section className="section theme-dark" style={{ paddingTop: "clamp(44px, 6vw, 72px)" }}>
        <div className="container-x">
          <EventExplorer events={events} deadline={site.deadline} dates={site.dates} />
        </div>
      </section>
    </>
  );
}
