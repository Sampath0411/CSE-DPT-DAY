import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import RegisterFlow from "@/components/site/RegisterFlow";
import { getContent } from "@/lib/content";
import { getRegistrationCounts } from "@/lib/registrations";
import { getStudentFromCookies } from "@/lib/students";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Register",
  description:
    "Create your CSE 2K27 student account, pick an event and get your QR pass in your profile.",
};

export default async function RegisterPage() {
  const [content, counts, student] = await Promise.all([
    getContent(),
    getRegistrationCounts(),
    getStudentFromCookies(),
  ]);
  const { site, events, controls } = content;

  return (
    <section
      className="section theme-dark register-page"
      style={{ paddingTop: "clamp(124px, 14vh, 156px)" }}
    >
      <div className="container-x">
        <div className="breadcrumb register-crumbs">
          <Link href="/">Home</Link>
          <ChevronRight size={12} />
          <span>Register</span>
        </div>

        <header className="register-head">
          <div className="register-head-main">
            <p className="eyebrow register-eyebrow">
              <span className="register-eyebrow-dot" aria-hidden="true" />
              {site.dates} / {site.city}
            </p>
            <h1 className="register-title">Register</h1>
          </div>
          <p className="register-copy">
            Create your student account or log in, then pick an event to get your QR pass.
            Your details, events, QR passes and certificates stay together in your profile.
          </p>
        </header>

        <div className="register-layout">
          <div className="register-main">
            <Suspense
              fallback={
                <div className="register-form-card" aria-hidden="true">
                  <div className="form-head">
                    <div>
                      <h2>Your details</h2>
                      <p>Loading the registration form...</p>
                    </div>
                  </div>
                </div>
              }
            >
              <RegisterFlow
                events={events}
                counts={counts}
                paused={controls.registrationsPaused}
                showCounts={controls.showCounts}
                siteName={site.name}
                dates={site.dates}
                student={student}
              />
            </Suspense>
          </div>

          <aside className="register-aside">
            <div className="register-steps-card">
              <span className="register-steps-title">How it works</span>
              <ol className="register-steps">
                <li>
                  <b>01</b>
                  <span>
                    Create your student account with your name, registration number,
                    email, phone number and year of study.
                  </span>
                </li>
                <li>
                  <b>02</b>
                  <span>
                    Choose the event you want to enter. Team events ask for a team
                    name and optional teammates.
                  </span>
                </li>
                <li>
                  <b>03</b>
                  <span>
                    Get your QR pass instantly. Your events, passes and certificates
                    stay in your profile.
                  </span>
                </li>
              </ol>
            </div>

            <div className="register-aside-note">
              <strong>Already have an account?</strong>{" "}
              <Link href="/login?next=/register">Log in</Link> or open{" "}
              <Link href="/profile">My profile</Link> to see your details, events, QR
              passes and certificates. Questions?{" "}
              <a href={`mailto:${site.email}`}>{site.email}</a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
