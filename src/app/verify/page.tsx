"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, ChevronRight, ShieldCheck } from "lucide-react";

export default function VerifyLookupPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const normalized = code.trim().toUpperCase();
    if (!/^CSE27-[A-Z0-9]{4,10}$/.test(normalized)) {
      setError("Certificate codes look like CSE27-7K3M9Q. Check the code printed on the certificate and try again.");
      return;
    }
    setError(null);
    router.push(`/verify/${encodeURIComponent(normalized)}`);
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
          <span>Verify certificate</span>
        </div>

        <div className="pass-lookup-layout">
          <aside className="register-aside">
            <p className="eyebrow" style={{ color: "var(--coral)", marginBottom: 16 }}>
              <ShieldCheck size={13} /> Certificate check
            </p>
            <h1 className="register-title">Verify certificate</h1>
            <p className="register-copy">
              Check that a CSE 2K27 participation certificate is genuine. Enter the pass
              code printed on the certificate to confirm the participant, event and
              certificate status.
            </p>
            <ol className="register-steps">
              <li>
                <b>01</b> Find the pass code printed on the certificate.
              </li>
              <li>
                <b>02</b> Enter the code and verify the participant and event details.
              </li>
              <li>
                <b>03</b> Certificate status shows whether it has been released yet.
              </li>
            </ol>
          </aside>

          <form className="register-form-card" onSubmit={handleSubmit} noValidate>
            <div className="form-head">
              <div>
                <h2>Enter certificate code</h2>
                <p>The code starts with CSE27- and matches the participant&apos;s pass code.</p>
              </div>
            </div>
            <div className="form-grid">
              <div className="form-field full">
                <label htmlFor="verify-code">Certificate code</label>
                <input
                  id="verify-code"
                  name="certificateCode"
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
              <span className="foot-note">Codes are not case sensitive.</span>
              <button type="submit" className="btn btn-coral">
                Verify certificate
                <ArrowRight size={16} strokeWidth={2.4} />
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
