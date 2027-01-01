import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, ChevronRight, ShieldCheck, ShieldX } from "lucide-react";
import { getContent } from "@/lib/content";
import { getRegistrationByCode, normalizePassCode } from "@/lib/registrations";
import { allowCodeLookup } from "@/lib/lookup-limit";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Verify certificate",
  robots: { index: false, follow: false },
};

export default async function VerifyCodePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const normalized = normalizePassCode(decodeURIComponent(code));
  const allowed = await allowCodeLookup("certificate");
  const [content, registration] = await Promise.all([
    getContent(),
    allowed ? getRegistrationByCode(normalized) : Promise.resolve(null),
  ]);
  const event = registration
    ? content.events.find((item) => item.slug === registration.eventSlug)
    : undefined;
  const released = content.controls.certificatesReleased;
  const valid = Boolean(registration && event);

  return (
    <section
      className="section theme-dark pass-page"
      style={{ paddingTop: "clamp(132px, 15vh, 168px)" }}
    >
      <div className="container-x">
        <div className="breadcrumb register-crumbs">
          <Link href="/">Home</Link>
          <ChevronRight size={12} />
          <Link href="/verify">Verify certificate</Link>
          <ChevronRight size={12} />
          <span>{normalized || "Certificate"}</span>
        </div>

        {valid && registration && event ? (
          <div className="verify-card">
            <span className="verify-badge ok">
              <ShieldCheck size={15} /> {released ? "Certificate verified" : "Registered participant"}
            </span>
            <span className="verify-kicker">{content.site.name} / Certificate check</span>
            <h1>{registration.fullName}</h1>
            <p className="verify-copy">
              This pass code belongs to a registered participant of{" "}
              <b>{event.name}</b> at {content.site.name} ({content.site.dates}).
              {released
                ? " The participation certificate has been released."
                : " The participation certificate has not been released yet."}
            </p>
            <div className="verify-grid">
              <div>
                <span>Participant</span>
                <b>{registration.fullName}</b>
              </div>
              <div>
                <span>Event</span>
                <b>{event.name}</b>
              </div>
              <div>
                <span>Registration number</span>
                <b>{registration.regNumber}</b>
              </div>
              <div>
                <span>Certificate code</span>
                <b>{registration.passCode}</b>
              </div>
              <div>
                <span>Certificate status</span>
                <b>{released ? "Released" : "Not released yet"}</b>
              </div>
              <div>
                <span>Event date</span>
                <b>
                  {event.date}, {event.day}
                </b>
              </div>
            </div>
            <div className="register-success-actions">
              {released ? (
                <Link
                  href={`/certificate/${registration.passCode}`}
                  className="btn btn-coral btn-sm"
                >
                  Open certificate
                  <ArrowUpRight size={15} />
                </Link>
              ) : null}
              <Link
                href={`/pass/${registration.passCode}`}
                className="btn btn-ghost btn-sm"
              >
                View pass
                <ArrowUpRight size={15} />
              </Link>
              <Link href="/verify" className="btn btn-ghost btn-sm">
                Verify another certificate
              </Link>
            </div>
          </div>
        ) : (
          <div className="verify-card">
            <span className="verify-badge bad">
              <ShieldX size={15} /> Not verified
            </span>
            <span className="verify-kicker">{content.site.name} / Certificate check</span>
            <h1>No certificate found</h1>
            <p className="verify-copy">
              We could not find a CSE 2K27 certificate with the code{" "}
              <b>{normalized || "you entered"}</b>. Check the code printed on the
              certificate and try again.
            </p>
            <div className="register-success-actions">
              <Link href="/verify" className="btn btn-coral btn-sm">
                Try another code
              </Link>
              <Link href="/" className="btn btn-ghost btn-sm">
                Back to the site
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
