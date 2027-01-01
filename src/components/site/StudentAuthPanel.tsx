"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, UserPlus } from "lucide-react";
import { YEAR_OPTIONS } from "@/lib/registration-rules";

type AuthMode = "login" | "signup";

interface Props {
  initialMode?: AuthMode;
  next?: string;
  onSuccess?: () => void;
  intro?: string;
}

interface FormState {
  fullName: string;
  regNumber: string;
  phone: string;
  email: string;
  year: string;
  password: string;
}

const emptyForm: FormState = {
  fullName: "",
  regNumber: "",
  phone: "",
  email: "",
  year: "",
  password: "",
};

function safeNext(value: string | undefined) {
  if (value && value.startsWith("/") && !value.startsWith("//")) return value;
  return "/profile";
}

export default function StudentAuthPanel({
  initialMode = "login",
  next,
  onSuccess,
  intro,
}: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrors({});
    setError(null);
  }

  function update(field: keyof FormState, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (mode === "signup") {
      const nextErrors: Record<string, string> = {};
      if (!form.fullName.trim()) nextErrors.fullName = "Enter your full name.";
      if (!form.regNumber.trim()) nextErrors.regNumber = "Enter your college registration number.";
      if (!form.email.trim()) nextErrors.email = "Enter your email address.";
      if (!form.phone.trim()) nextErrors.phone = "Enter your phone number.";
      if (!form.year) nextErrors.year = "Choose your year of study.";
      if (form.password.length < 8) nextErrors.password = "Password must be at least 8 characters.";
      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        setError(Object.values(nextErrors)[0]);
        return;
      }
    } else if (!form.email.trim() || !form.password) {
      setError("Enter your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = mode === "signup" ? "/api/student/signup" : "/api/student/login";
      const payload =
        mode === "signup"
          ? {
              fullName: form.fullName,
              regNumber: form.regNumber,
              phone: form.phone,
              email: form.email,
              year: form.year,
              password: form.password,
            }
          : { email: form.email, password: form.password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        errors?: Record<string, string>;
        field?: string;
      };
      if (!res.ok) {
        const nextErrors = data.errors ?? (data.field && data.error ? { [data.field]: data.error } : {});
        setErrors(nextErrors);
        setError(data.error ?? "Could not complete that request. Please try again.");
        return;
      }

      setErrors({});
      setError(null);
      if (mode === "signup") setForm((prev) => ({ ...prev, password: "" }));
      if (onSuccess) {
        onSuccess();
        return;
      }
      router.push(safeNext(next));
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const copy =
    intro ??
    (mode === "signup"
      ? "Create one account to register for events and keep your details, QR passes and certificates in one profile."
      : "Log in to register for events and open your details, QR passes and certificates.");

  return (
    <div className="register-form-card student-auth-card">
      <div className="student-auth-tabs" role="tablist" aria-label="Student account">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          className={mode === "login" ? "active" : ""}
          onClick={() => switchMode("login")}
        >
          Log in
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          className={mode === "signup" ? "active" : ""}
          onClick={() => switchMode("signup")}
        >
          Create account
        </button>
      </div>

      <div className="form-head">
        <div>
          <h2>{mode === "signup" ? "Create your student account" : "Student login"}</h2>
          <p>{copy}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          {mode === "signup" && (
            <>
              <div className="form-field full">
                <label htmlFor="signup-full-name">Full name</label>
                <input
                  id="signup-full-name"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="e.g. Ananya Sree"
                  value={form.fullName}
                  onChange={(e) => update("fullName", e.target.value)}
                  aria-invalid={Boolean(errors.fullName)}
                  required
                />
                {errors.fullName && <small className="field-error">{errors.fullName}</small>}
              </div>

              <div className="form-field">
                <label htmlFor="signup-reg-number">Registration number</label>
                <input
                  id="signup-reg-number"
                  name="regNumber"
                  type="text"
                  autoCapitalize="characters"
                  placeholder="e.g. 321234567001"
                  value={form.regNumber}
                  onChange={(e) => update("regNumber", e.target.value)}
                  aria-invalid={Boolean(errors.regNumber)}
                  required
                />
                {errors.regNumber && <small className="field-error">{errors.regNumber}</small>}
              </div>

              <div className="form-field">
                <label htmlFor="signup-year">Year of study</label>
                <select
                  id="signup-year"
                  name="year"
                  value={form.year}
                  onChange={(e) => update("year", e.target.value)}
                  aria-invalid={Boolean(errors.year)}
                  required
                >
                  <option value="" disabled>
                    Select your year
                  </option>
                  {YEAR_OPTIONS.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
                {errors.year && <small className="field-error">{errors.year}</small>}
              </div>

              <div className="form-field">
                <label htmlFor="signup-email">Email</label>
                <input
                  id="signup-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@college.edu.in"
                  value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                  aria-invalid={Boolean(errors.email)}
                  required
                />
                {errors.email && <small className="field-error">{errors.email}</small>}
              </div>

              <div className="form-field">
                <label htmlFor="signup-phone">Phone / WhatsApp number</label>
                <input
                  id="signup-phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+91 90000 00000"
                  value={form.phone}
                  onChange={(e) => update("phone", e.target.value)}
                  aria-invalid={Boolean(errors.phone)}
                  required
                />
                {errors.phone && <small className="field-error">{errors.phone}</small>}
              </div>

              <div className="form-field full">
                <label htmlFor="signup-password">Password</label>
                <input
                  id="signup-password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  value={form.password}
                  onChange={(e) => update("password", e.target.value)}
                  aria-invalid={Boolean(errors.password)}
                  required
                />
                {errors.password ? (
                  <small className="field-error">{errors.password}</small>
                ) : (
                  <small className="form-hint">
                    Use at least 8 characters. You will use this email and password to log in again.
                  </small>
                )}
              </div>
            </>
          )}

          {mode === "login" && (
            <>
              <div className="form-field full">
                <label htmlFor="student-email">Email</label>
                <input
                  id="student-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@college.edu.in"
                  value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                  aria-invalid={Boolean(errors.email)}
                  required
                />
                {errors.email && <small className="field-error">{errors.email}</small>}
              </div>

              <div className="form-field full">
                <label htmlFor="student-password">Password</label>
                <input
                  id="student-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Your account password"
                  value={form.password}
                  onChange={(e) => update("password", e.target.value)}
                  aria-invalid={Boolean(errors.password)}
                  required
                />
                {errors.password && <small className="field-error">{errors.password}</small>}
              </div>
            </>
          )}
        </div>

        {error && (
          <div className="form-error" role="alert">
            {error}
          </div>
        )}

        <div className="form-actions">
          <span className="foot-note">
            {mode === "signup"
              ? "One account keeps your details, events, QR passes and certificates together."
              : "Your details, events, QR passes and certificates are waiting in your profile."}
          </span>
          <button type="submit" className="btn btn-coral" disabled={submitting}>
            {submitting
              ? mode === "signup"
                ? "Creating account..."
                : "Logging in..."
              : mode === "signup"
                ? "Create student account"
                : "Log in"}
            {!submitting &&
              (mode === "signup" ? (
                <UserPlus size={16} strokeWidth={2.2} />
              ) : (
                <ArrowRight size={16} strokeWidth={2.4} />
              ))}
          </button>
        </div>
      </form>
    </div>
  );
}
