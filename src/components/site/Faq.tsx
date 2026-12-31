"use client";

import { useState } from "react";
import { Mail, Plus } from "lucide-react";
import Reveal from "@/components/site/Reveal";
import type { Faq as FaqItem, SectionCopy, SiteSettings } from "@/data/site";
import { fillTemplate } from "@/lib/template";

export default function Faq({
  site,
  faqs,
  copy,
}: {
  site: SiteSettings;
  faqs: FaqItem[];
  copy: Pick<SectionCopy, "faqTitle" | "faqCopy">;
}) {
  const [open, setOpen] = useState<number | null>(0);
  const title = copy.faqTitle.trim() || "Frequently asked questions";
  const intro = fillTemplate(copy.faqCopy, {
    name: site.name,
    email: site.email,
    instagram: site.instagram,
    year: site.year,
  });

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
              <h2 className="faq-title">{title}</h2>
              <p className="faq-copy">{intro}</p>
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
            {faqs.length === 0 ? (
              <div className="empty-state">
                <b>No questions added yet.</b>
                <p>Email us at {site.email} and a student from the core team will reply.</p>
              </div>
            ) : (
              <div className="faq-list">
                {faqs.map((faq, i) => {
                  const isOpen = open === i;
                  return (
                    <div className={`faq-item ${isOpen ? "open" : ""}`} key={`${faq.q}-${i}`}>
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
            )}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
