import Link from "next/link";
import { ChevronRight } from "lucide-react";
import StudentAuthPanel from "@/components/site/StudentAuthPanel";

export default function StudentAuthShell({
  mode,
  next,
}: {
  mode: "login" | "signup";
  next: string;
}) {
  const isSignup = mode === "signup";
  return (
    <section
      className="section theme-dark register-page"
      style={{ paddingTop: "clamp(124px, 14vh, 156px)" }}
    >
      <div className="container-x">
        <div className="breadcrumb register-crumbs">
          <Link href="/">Home</Link>
          <ChevronRight size={12} />
          <span>{isSignup ? "Create student account" : "Student login"}</span>
        </div>

        <div className="register-layout">
          <div className="register-main">
            <StudentAuthPanel initialMode={mode} next={next} />
          </div>

          <aside className="register-aside">
            <div className="register-steps-card">
              <span className="register-steps-title">Your student account</span>
              <ol className="register-steps">
                <li>
                  <b>01</b>
                  <span>
                    {isSignup
                      ? "Create your account with your name, registration number, email, phone number and year of study."
                      : "Log in with the email and password you used when creating your account."}
                  </span>
                </li>
                <li>
                  <b>02</b>
                  <span>
                    Pick any event and register. Your account details are used on every
                    event pass you book.
                  </span>
                </li>
                <li>
                  <b>03</b>
                  <span>
                    Open your profile anytime to see your details, registered events, QR
                    passes and certificates.
                  </span>
                </li>
              </ol>
            </div>

            <div className="register-aside-note">
              <strong>One account, every event.</strong> Your details stay saved, so
              registering for another event takes just a few seconds. Questions? Ask at
              the registration desk.
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
