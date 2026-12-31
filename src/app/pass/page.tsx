"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, ChevronRight, Ticket } from "lucide-react";

export default function PassLookupPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const normalized = code.trim().toUpperCase();
    if (!/^CSE27-[A-Z0-9]{4,10}$/.test(normalized)) {
      setError("Pass codes look like CSE27-7K3M9Q. Check your confirmation and try again.");
      return;
    }
    setError(null);
    router.push(`/pass/${encodeURIComponent(normalized)}`);
  };

  return (
    <section
      className="section theme-dark pass-page"
      style={{ paddingTop: "clamp(132px, 15vh, 168px)" }}
    >
      <div className="container-x">
        <div className="breadcrumb register-crumbs">
          <Link href="/">Home</Link>
          <ChevronRight size={12} />
          <span>Find your pass</span>
        </div>

        <div className="pass-lookup-layout">
          <aside className="register-aside">
            <p className="eyebrow" style={{ color: "var(--coral)", marginBottom: 16 }}>
              <Ticket size={13} /> Pass desk
            </p>
            <h1 className="register-title">Find your pass</h1>
            <p className="register-copy">
              Lost your confirmation? Enter the pass code from your registration to
              open your QR pass again. You can save the QR image or show the page at
              the entry desk.
            </p>
            <ol className="register-steps">
              <li>
                <b>01</b> Type the pass code you received when you registered.
              </li>
              <li>
                <b>02</b> Open your pass and check the event and participant details.
              </li>
              <li>
                <b>03</b> Show the QR at the registration desk on fest days.
              </li>
            </ol>
          </aside>

          <form className="register-form-card" onSubmit={handleSubmit} noValidate>
            <div className="form-head">
              <div>
                <h2>Enter your pass code</h2>
                <p>Your code starts with CSE27- and has six more characters.</p>
              </div>
            </div>
            <div className="form-grid">
              <div className="form-field full">
                <label htmlFor="pass-code">Pass code</label>
                <input
                  id="pass-code"
                  name="passCode"
                  type="text"
                  autoCapitalize="characters"
                  autoComplete="off"
                  placeholder="CSE27-7K3M9Q"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  autoFocus
                />
              </div>
            </div>
            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}
            <div className="form-actions">
              <span className="foot-note">Pass codes are not case sensitive.</span>
              <button type="submit" className="btn btn-coral">
                Open my pass
                <ArrowRight size={16} strokeWidth={2.4} />
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
