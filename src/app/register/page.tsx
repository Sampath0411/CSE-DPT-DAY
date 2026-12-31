import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import RegisterFlow from "@/components/site/RegisterFlow";
import { getContent } from "@/lib/content";

export const metadata: Metadata = {
  title: "Register",
  description:
    "Get a mock pass for CSE 2K27. Pick an event, fill in your details and get your pass code.",
};

export default async function RegisterPage() {
  const { site, events } = await getContent();

  return (
    <section className="section theme-cream theme-cream-paper" style={{ paddingTop: "clamp(132px, 15vh, 168px)" }}>
      <div className="container-x">
        <div className="breadcrumb" style={{ color: "var(--muted-light)", marginBottom: 34 }}>
          <Link href="/" style={{ color: "var(--ink)" }}>
            Home
          </Link>
          <ChevronRight size={12} />
          <span>Register</span>
        </div>

        <div className="register-layout">
          <aside className="register-aside">
            <p className="eyebrow" style={{ color: "var(--coral-deep)", marginBottom: 16 }}>
              <span
                style={{
                  display: "inline-block",
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: "var(--coral)",
                  marginRight: 8,
                }}
              />
              {site.dates} / {site.city}
            </p>
            <h1 className="register-title">Register</h1>
            <p className="register-copy">
              Pick one event, fill in your details and get a pass code on screen.
              The code is not saved anywhere, so write it down before you leave
              this page.
            </p>

            <ol className="register-steps">
              <li>
                <b>01</b> Choose the event you want to play.
              </li>
              <li>
                <b>02</b> Add your name, college email and college.
              </li>
              <li>
                <b>03</b> Get your mock pass code and show it at the Atrium desk.
              </li>
            </ol>

            <div
              style={{
                marginTop: 28,
                padding: "16px 18px",
                borderRadius: 18,
                border: "1px dashed rgba(8,9,11,0.25)",
                fontSize: "0.85rem",
                lineHeight: 1.65,
                color: "var(--muted-light)",
              }}
            >
              <strong style={{ color: "var(--ink)" }}>Note:</strong> this preview uses
              mock data and a mock form. No account is created, no fee is collected
              and nothing leaves your browser. Questions?{" "}
              <a href={`mailto:${site.email}`} style={{ color: "var(--coral-deep)", textDecoration: "underline" }}>
                {site.email}
              </a>
            </div>
          </aside>

          <Suspense
            fallback={
              <div className="register-form-card" aria-hidden="true">
                <div className="form-head">
                  <div>
                    <h2>Your details</h2>
                    <p>Loading the pass form...</p>
                  </div>
                </div>
              </div>
            }
          >
            <RegisterFlow events={events} />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
