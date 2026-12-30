"use client";

import { useState } from "react";
import { Mail, Plus } from "lucide-react";
import Reveal from "@/components/site/Reveal";
import { faqs, type SiteSettings } from "@/data/site";

export default function Faq({ site }: { site: SiteSettings }) {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section className="section theme-dark" id="faq">
      <div className="container-x">
        <Reveal>
          <div className="section-head">
            <span className="eyebrow">FAQ</span>
          </div>
        </Reveal>

        <div className="faq-layout">
          <div className="faq-left">
            <Reveal>
              <h2 className="faq-title">Frequently asked questions</h2>
              <p className="faq-copy">
                Passes, teams, fees and what to bring. If your question is not
                answered here, email us and a student from the core team will reply.
              </p>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="faq-contact">
                <div className="small">Still stuck? Email us.</div>
                <a className="mail" href={`mailto:${site.email}`}>
                  <Mail size={18} />
                  {site.email}
                </a>
                <div className="handles">
                  <span>Instagram {site.instagram}</span>
                  <span>{site.hashtag}</span>
                  <span>Help desk: CS&amp;SE Atrium</span>
                </div>
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.06}>
            <div className="faq-list">
              {faqs.map((faq, i) => {
                const isOpen = open === i;
                return (
                  <div className={`faq-item ${isOpen ? "open" : ""}`} key={faq.q}>
                    <button
                      type="button"
                      className="faq-q"
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${i}`}
                      onClick={() => setOpen(isOpen ? null : i)}
                    >
                      <span className="q-text">{faq.q}</span>
                      <span className="plus" aria-hidden="true">
                        <Plus size={16} strokeWidth={2.2} />
                      </span>
                    </button>
                    <div className="faq-a" id={`faq-panel-${i}`} role="region">
                      <div className="faq-a-inner">
                        <p>{faq.a}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
