import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import PassView from "@/components/site/PassView";
import { getContent } from "@/lib/content";
import { getRegistrationByCode, normalizePassCode } from "@/lib/registrations";
import { allowCodeLookup } from "@/lib/lookup-limit";

export const metadata: Metadata = {
  title: "Your pass",
  robots: { index: false, follow: false },
};

export default async function PassPage({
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
  const { site, events, controls } = content;
  const event = registration
    ? events.find((item) => item.slug === registration.eventSlug)
    : undefined;
  const certificateReady = Boolean(
    registration &&
      event &&
      controls.certificatesReleased,
  );

  return (
    <section
      className="section theme-dark pass-page"
      style={{ paddingTop: "clamp(132px, 15vh, 168px)" }}
    >
      <div className="container-x">
        <div className="breadcrumb register-crumbs">
          <Link href="/">Home</Link>
          <ChevronRight size={12} />
          <Link href="/pass">Find your pass</Link>
          <ChevronRight size={12} />
          <span>{normalized || "Pass"}</span>
        </div>

        {registration ? (
          <PassView
            registration={registration}
            event={
              event
                ? {
                    name: event.name,
                    date: event.date,
                    day: event.day,
                    time: event.time,
                    venue: event.venue,
                    teamSize: event.teamSize,
                    fee: event.fee,
                  }
                : null
            }
            siteName={site.name}
            siteDates={site.dates}
            certificateReady={certificateReady}
          />
        ) : (
          <div className="register-form-card pass-not-found">
            <div className="form-head">
              <div>
                <h2>No pass found for {normalized || "that code"}</h2>
                <p>
                  Check the code from your confirmation and try again. If you registered
                  at the desk, a volunteer can look it up by your name or phone number.
                </p>
              </div>
            </div>
            <div className="register-success-actions">
              <Link href="/pass" className="btn btn-coral btn-sm">
                Try another code
              </Link>
              <Link href="/register" className="btn btn-ghost btn-sm">
                Register for an event
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
