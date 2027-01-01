import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import StudentLogoutButton from "@/components/site/StudentLogoutButton";
import StudentPassCard, {
  type ProfileEventInfo,
} from "@/components/site/StudentPassCard";
import { getContent } from "@/lib/content";
import { formatPhone } from "@/lib/registration-rules";
import { listRegistrationsByStudent } from "@/lib/registrations";
import { getStudentFromCookies } from "@/lib/students";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My profile",
  robots: { index: false, follow: false },
};

function formatMemberSince(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export default async function ProfilePage() {
  const student = await getStudentFromCookies();
  if (!student) redirect("/login?next=/profile");

  const [content, registrations] = await Promise.all([
    getContent(),
    listRegistrationsByStudent(student.id),
  ]);
  const { site, events, controls } = content;
  const eventByName = new Map(events.map((event) => [event.slug, event]));

  return (
    <section
      className="section theme-dark register-page profile-page"
      style={{ paddingTop: "clamp(124px, 14vh, 156px)" }}
    >
      <div className="container-x">
        <div className="breadcrumb register-crumbs">
          <Link href="/">Home</Link>
          <ChevronRight size={12} />
          <span>My profile</span>
        </div>

        <header className="register-head profile-head">
          <div className="register-head-main">
            <p className="eyebrow register-eyebrow">
              <span className="register-eyebrow-dot" aria-hidden="true" />
              {site.name} / Student account
            </p>
            <h1 className="register-title">My profile</h1>
            <p className="register-copy profile-head-copy">
              Your account details, registered events, QR passes and certificates all live
              here. Show the QR for each event at the registration desk on fest days.
            </p>
          </div>
          <div className="profile-head-actions">
            <Link href="/register" className="btn btn-coral btn-sm">
              Register for an event
              <ArrowUpRight size={15} />
            </Link>
            <StudentLogoutButton />
          </div>
        </header>

        <div className="profile-layout">
          <aside className="profile-details-card">
            <span className="profile-card-kicker">Student details</span>
            <h2>{student.fullName}</h2>
            <div className="profile-detail-rows">
              <div>
                <span>Registration number</span>
                <b>{student.regNumber}</b>
              </div>
              <div>
                <span>Email</span>
                <b>{student.email}</b>
              </div>
              <div>
                <span>Phone / WhatsApp</span>
                <b>{formatPhone(student.phone)}</b>
              </div>
              <div>
                <span>Year of study</span>
                <b>{student.year}</b>
              </div>
              <div>
                <span>Fee status</span>
                <b className={student.feePaid ? "fee-status-paid" : "fee-status-pending"}>
                  {student.feePaid ? "Fee paid" : "Please pay the fee amount"}
                </b>
              </div>
              <div>
                <span>Account created</span>
                <b>{formatMemberSince(student.createdAt)}</b>
              </div>
            </div>
            {!student.feePaid && (
              <div className="profile-fee-notice" role="status">
                <strong>Please pay the fee amount</strong>
                <span>
                  Pay at the registration desk and ask the admin to mark your fee as paid.
                  Event registration opens as soon as your fee is marked.
                </span>
              </div>
            )}
            <div className="profile-details-note">
              <strong>{registrations.length}</strong>{" "}
              {registrations.length === 1 ? "event registration" : "event registrations"}
            </div>
          </aside>

          <div className="profile-main">
            <div className="profile-section-head">
              <div>
                <span className="profile-card-kicker">Your events</span>
                <h2>Events, QR passes and certificates</h2>
              </div>
              <Link href="/events" className="admin-link profile-events-link">
                Browse events <ArrowUpRight size={13} />
              </Link>
            </div>

            {registrations.length === 0 ? (
              <div className="register-form-card profile-empty">
                <div className="form-head">
                  <div>
                    <h2>No events yet</h2>
                    <p>
                      Pick an event and your QR pass will appear here with your details
                      and certificate link.
                    </p>
                  </div>
                </div>
                <div className="register-success-actions">
                  <Link href="/register" className="btn btn-coral btn-sm">
                    Register for an event
                    <ArrowUpRight size={15} />
                  </Link>
                  <Link href="/events" className="btn btn-ghost btn-sm">
                    Browse events
                  </Link>
                </div>
              </div>
            ) : (
              <div className="profile-events">
                {registrations.map((registration) => {
                  const event = eventByName.get(registration.eventSlug);
                  const eventInfo: ProfileEventInfo | null = event
                    ? {
                        name: event.name,
                        date: event.date,
                        day: event.day,
                        time: event.time,
                        venue: event.venue,
                        teamSize: event.teamSize,
                        fee: event.fee,
                      }
                    : null;
                  return (
                    <StudentPassCard
                      key={registration.id}
                      registration={registration}
                      event={eventInfo}
                      certificateReady={Boolean(event && controls.certificatesReleased)}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
