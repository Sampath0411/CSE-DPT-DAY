import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import RegisterFlow from "@/components/site/RegisterFlow";
import { getContent } from "@/lib/content";
import { getRegistrationCounts } from "@/lib/registrations";

export const metadata: Metadata = {
  title: "Register",
  description:
    "Register for CSE 2K27 events. Pick an event, fill in your details and get your QR pass.",
};

export default async function RegisterPage() {
  const [content, counts] = await Promise.all([getContent(), getRegistrationCounts()]);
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
            Pick an event, fill in your details and get your QR pass on the spot.
            Your pass is saved, so you can open it again from the pass page whenever
            you need it.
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
                    Choose the event you want to enter. Team events ask for a team
                    name and optional teammates.
                  </span>
                </li>
                <li>
                  <b>02</b>
                  <span>
                    Add your name, registration number, email, phone number and year
                    of study.
                  </span>
                </li>
                <li>
                  <b>03</b>
                  <span>
                    Get your QR pass and show it at the CS&amp;SE Atrium desk on fest
                    days.
                  </span>
                </li>
              </ol>
            </div>

            <div className="register-aside-note">
              <strong>Already registered?</strong> Open{" "}
              <Link href="/pass">Find your pass</Link> and enter your pass code to view
              or reprint your QR. Questions?{" "}
              <a href={`mailto:${site.email}`}>{site.email}</a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
