"use client";

import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import Aurora from "@/components/reactbits/Aurora/Aurora";
import SplitText from "@/components/reactbits/SplitText/SplitText";
import Magnet from "@/components/reactbits/Magnet/Magnet";
import CountUp from "@/components/reactbits/CountUp/CountUp";
import GlareHover from "@/components/reactbits/GlareHover/GlareHover";
import Countdown from "@/components/site/Countdown";
import type { SiteSettings } from "@/data/site";

interface HeroProps {
  site: SiteSettings;
  eventCount: number;
  prizeTotal: number;
  arenaCount: number;
}

export default function Hero({ site, eventCount, prizeTotal, arenaCount }: HeroProps) {
  const heroLabel = `${site.heroLine1} ${site.heroConnector} ${site.heroLine2}`;
  const longestLine = Math.max(site.heroLine1.length, site.heroLine2.length);
  const titleStyle =
    longestLine > 11
      ? {
          fontSize: `clamp(1.6rem, ${Math.max(4.2, 124 / longestLine).toFixed(2)}vw, 10.8rem)`,
        }
      : undefined;

  return (
    <section className="hero" id="top">
      <div className="hero-aurora" aria-hidden="true">
        <Aurora
          colorStops={["#ff5b35", "#ff8f6b", "#69d7ff"]}
          amplitude={1.15}
          blend={0.55}
          speed={0.7}
          height={1}
          scale={1.25}
          glow={0.7}
          brightness={0.8}
          opacity={0.55}
          layers={2}
          mouseInteraction
        />
      </div>
      <div className="hero-grid" aria-hidden="true" />

      <div className="container-x" style={{ width: "100%" }}>
        <div className="hero-topbar">
          <span className="left eyebrow">
            <span className="pulse-dot" />
            {site.college}
          </span>
          <span className="right eyebrow">
            {site.city} / {site.dates}
          </span>
        </div>

        <div className="hero-main">
          <h1 className="hero-title" style={titleStyle} aria-label={heroLabel}>
            <SplitText
              text={site.heroLine1}
              tag="span"
              className="hero-line hero-line-1"
              splitType="chars"
              effect="rise"
              delay={0.15}
              duration={0.85}
              staggerFrom="start"
              ease="power4.out"
              trigger="load"
              textAlign="left"
            />
            <span className="hero-line hero-line-2">
              <span className="hero-of">{site.heroConnector}</span>
              <SplitText
                text={site.heroLine2}
                tag="span"
                splitType="chars"
                effect="rise"
                delay={0.42}
                duration={0.85}
                staggerFrom="start"
                ease="power4.out"
                trigger="load"
                textAlign="left"
              />
            </span>
          </h1>

          <div className="hero-subrow">
            <div>
              <p className="hero-copy">{site.heroCopy}</p>

              <div className="hero-cta-row">
                <Magnet padding={44} magnetStrength={1.4}>
                  <Link href="/register" className="btn btn-coral btn-lg">
                    Register for an event
                    <ArrowUpRight size={18} strokeWidth={2.4} />
                  </Link>
                </Magnet>
                <Magnet padding={40} magnetStrength={1.2}>
                  <Link href="/events" className="btn btn-ghost btn-lg">
                    See all events
                  </Link>
                </Magnet>
              </div>

              <Countdown targetISO={site.startISO} />
            </div>

            <div className="hero-badge-wrap">
              <div className="hero-stamp" aria-hidden="true">
                <span>Registrations close</span>
                <b>{site.deadline}</b>
                <span>{site.name}</span>
              </div>
            </div>
          </div>

          <div className="hero-ticket-wrap" aria-hidden="true">
            <GlareHover
              width="286px"
              height="auto"
              borderRadius="16px"
              borderColor="transparent"
              background="transparent"
              glareColor="#ffffff"
              glareOpacity={0.75}
              glareAngle={-35}
              glareSize={75}
              variant="streak"
              transitionDuration={700}
              mode="hover"
            >
              <div className="ticket">
                <div className="ticket-top">
                  <span>Fest pass</span>
                  <span>No. 027</span>
                </div>
                <div className="ticket-title">
                  <span>CSE</span>
                  <span>
                    <em>2K</em>27
                  </span>
                </div>
                <div className="ticket-sub">
                  <span>
                    {site.dates}
                    <br />
                    CS&amp;SE Block, AUCE
                  </span>
                  <span style={{ textAlign: "right" }}>
                    {site.city}
                    <br />
                    Admit one
                  </span>
                </div>
                <div className="ticket-stub">
                  <div className="ticket-barcode" />
                  <div className="ticket-admit">
                    {site.name}
                    <br />
                    Dept Day
                  </div>
                </div>
              </div>
            </GlareHover>
          </div>
        </div>
      </div>

      <div className="container-x" style={{ width: "100%" }}>
        <div className="hero-stats">
          <div className="hero-stat">
            <div className="num">
              <CountUp to={eventCount} duration={1.8} trigger="view" />
            </div>
            <div className="cap">Events over two days</div>
          </div>
          <div className="hero-stat">
            <div className="num">
              <CountUp to={arenaCount} duration={1.8} delay={0.1} trigger="view" />
            </div>
            <div className="cap">Arenas</div>
          </div>
          <div className="hero-stat">
            <div className="num">
              <CountUp
                to={prizeTotal / 100000}
                decimals={2}
                prefix="₹"
                suffix="L"
                duration={2}
                delay={0.2}
                trigger="view"
              />
            </div>
            <div className="cap">Total prize pool</div>
          </div>
          <div className="hero-stat">
            <div className="num">
              <CountUp to={2} duration={1.6} delay={0.3} trigger="view" />
              <span className="suffix">days</span>
            </div>
            <div className="cap">12 and 13 February</div>
          </div>
        </div>
      </div>

      <span className="hero-scroll" aria-hidden="true">
        Scroll
        <ArrowDown size={13} />
      </span>
    </section>
  );
}
