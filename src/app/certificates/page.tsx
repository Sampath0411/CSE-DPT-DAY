import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import CertToolbar from "@/components/certificate/CertToolbar";
import CertificateSheet from "@/components/certificate/CertificateSheet";
import { getContent } from "@/lib/content";
import { getStaffFromCookies } from "@/lib/auth";
import { listRegistrations } from "@/lib/registrations";

export const metadata: Metadata = {
  title: "Certificates",
  robots: { index: false, follow: false },
};

interface SearchParams {
  event?: string;
  ids?: string;
}

export default async function CertificatesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const staff = await getStaffFromCookies();
  const { event: eventSlug = "", ids = "" } = await searchParams;

  if (!staff) {
    return (
      <div className="cert-page-dark">
        <div className="cert-message">
          <span className="admin-kicker">CSE 2K27 / Certificates</span>
          <h1>Staff login needed</h1>
          <p>
            The bulk certificate sheet is for the fest team. Log in to the admin or
            organizer dashboard and open Certificates from the registrations desk.
          </p>
          <div className="cert-message-actions">
            <Link href="/admin" className="btn btn-coral btn-sm">
              Admin login
            </Link>
            <Link href="/organizer" className="admin-link">
              <ChevronRight size={14} /> Organizer login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const [content, all] = await Promise.all([getContent(), listRegistrations()]);
  const dashHref = staff.role === "admin" ? "/admin" : "/organizer";
  const idList = ids
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  const selected = all.filter((reg) => {
    if (idList.length > 0) return idList.includes(reg.id);
    if (eventSlug) return reg.eventSlug === eventSlug;
    return false;
  });

  if (!eventSlug && idList.length === 0) {
    const counts: Record<string, number> = {};
    for (const reg of all) counts[reg.eventSlug] = (counts[reg.eventSlug] ?? 0) + 1;

    return (
      <div className="cert-page-dark">
        <div className="cert-single" style={{ paddingTop: 0 }}>
          <CertToolbar backHref={dashHref} backLabel="Back to dashboard" title="Bulk certificates" />
          <div className="cert-chooser">
            <div className="cert-chooser-head">
              <span className="admin-kicker">One per A4 page</span>
              <h1>Pick an event to print certificates</h1>
              <p>
                Every confirmed registration for the event gets its own landscape A4
                page. Use your browser print dialog and choose Save as PDF.
              </p>
            </div>
            <div className="cert-event-list">
              {content.events.map((event) => {
                const count = counts[event.slug] ?? 0;
                return (
                  <Link
                    key={event.slug}
                    href={`/certificates?event=${encodeURIComponent(event.slug)}`}
                    className={`cert-event-row ${count === 0 ? "is-empty" : ""}`}
                  >
                    <span>
                      <b>{event.name}</b>
                      <small>
                        {count} registration{count === 1 ? "" : "s"}
                      </small>
                    </span>
                    <ChevronRight size={16} />
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const event = content.events.find((item) => item.slug === eventSlug);
  const backHref = eventSlug
    ? `/certificates?event=${encodeURIComponent(eventSlug)}`
    : dashHref;
  const backLabel = eventSlug ? "Choose another event" : "Back to dashboard";

  return (
    <div className="cert-bulk-page">
      <CertToolbar
        backHref={backHref}
        backLabel={backLabel}
        title={
          event
            ? `${event.name} / ${selected.length} certificate${selected.length === 1 ? "" : "s"}`
            : `${selected.length} certificate${selected.length === 1 ? "" : "s"}`
        }
        note="Each sheet prints on its own A4 landscape page."
      />
      {selected.length === 0 ? (
        <div className="cert-message cert-message-inline">
          <h1>No registrations here yet</h1>
          <p>Once students register for this event their certificates show up on this sheet.</p>
          <div className="cert-message-actions">
            <Link href={backHref} className="btn btn-coral btn-sm">
              Pick another event
            </Link>
          </div>
        </div>
      ) : (
        <div className="cert-bulk">
          {selected.map((registration) => (
            <CertificateSheet
              key={registration.id}
              content={content}
              registration={registration}
            />
          ))}
        </div>
      )}
    </div>
  );
}
