"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, Plus, RotateCcw, Trash2 } from "lucide-react";
import PassQr from "@/components/site/PassQr";
import StudentAuthPanel from "@/components/site/StudentAuthPanel";
import { downloadDataUrl, passUrl, useQrDataUrl } from "@/components/site/useQr";
import type { FestEvent } from "@/data/site";
import {
  YEAR_OPTIONS,
  countLine,
  eventStateLabel,
  getEventAvailability,
  seatsLine,
  validateRegistrationInput,
  type RegistrationInput,
} from "@/lib/registration-rules";
import type { Registration } from "@/lib/registrations";
import type { Student } from "@/lib/students";

interface RegisterFlowProps {
  events: FestEvent[];
  counts: Record<string, number>;
  paused: boolean;
  showCounts: boolean;
  siteName: string;
  dates: string;
  student: Student | null;
}

interface FormState {
  fullName: string;
  regNumber: string;
  phone: string;
  email: string;
  year: string;
  teamName: string;
  teammates: { name: string; email: string }[];
}

const emptyForm: FormState = {
  fullName: "",
  regNumber: "",
  phone: "",
  email: "",
  year: "",
  teamName: "",
  teammates: [],
};

function SuccessPass({
  registration,
  event,
  siteName,
  hasAnother,
  onAnother,
}: {
  registration: Registration;
  event: FestEvent | undefined;
  siteName: string;
  hasAnother: boolean;
  onAnother: () => void;
}) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    setUrl(passUrl(registration.passCode));
  }, [registration.passCode]);
  const qrData = useQrDataUrl(url, 720);
  const firstName = registration.fullName.split(" ")[0];
  const eventName = event?.name ?? registration.eventSlug;

  return (
    <div className="register-form-card register-success">
      <div className="success-ticket">
        <div className="kicker">
          <span>{siteName} / Pass confirmed</span>
          <span>{event?.day || "Dept Day"}</span>
        </div>
        <div className="success-pass-grid">
          <div>
            <h3>You&apos;re in, {firstName}.</h3>
            <div className="rows">
              <div className="row">
                <span>Event</span>
                <b>{eventName}</b>
              </div>
              {event && (
                <div className="row">
                  <span>Date</span>
                  <b>
                    {event.date}, {event.day}
                  </b>
                </div>
              )}
              {event && (
                <div className="row">
                  <span>Venue</span>
                  <b>{event.venue}</b>
                </div>
              )}
              <div className="row">
                <span>Participant</span>
                <b>{registration.fullName}</b>
              </div>
              <div className="row">
                <span>Reg. number</span>
                <b>{registration.regNumber}</b>
              </div>
              {registration.teamName && (
                <div className="row">
                  <span>Team</span>
                  <b>{registration.teamName}</b>
                </div>
              )}
              {registration.teammates.length > 0 && (
                <div className="row">
                  <span>Teammates</span>
                  <b>{registration.teammates.map((mate) => mate.name).join(", ")}</b>
                </div>
              )}
              <div className="row">
                <span>Entry</span>
                <b>{event?.fee || "Free"}</b>
              </div>
            </div>
          </div>

          <div className="success-qr-col">
            <PassQr value={url} code={registration.passCode} size={200} />
            <span className="success-pass-code">{registration.passCode}</span>
            <span className="success-scan-note">Scan at entry</span>
          </div>
        </div>
        <div className="barcode-row">
          <span className="code">{registration.passCode}</span>
          <span className="barcode" aria-hidden="true" />
        </div>
      </div>

      <p className="register-saved-note">
        Your pass is saved to your student profile. Show the QR at the registration
        desk when you arrive. You can open or reprint it anytime from your profile or
        the pass page.
      </p>

      <div className="register-success-actions">
        <Link
          href={`/pass/${registration.passCode}`}
          className="btn btn-coral btn-sm"
        >
          Open my pass
          <ArrowUpRight size={15} />
        </Link>
        <Link href="/profile" className="btn btn-ghost btn-sm">
          View in my profile
          <ArrowUpRight size={15} />
        </Link>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={!qrData}
          onClick={() =>
            downloadDataUrl(qrData, `${registration.passCode}-${registration.eventSlug}.png`)
          }
        >
          Download QR PNG
        </button>
        {hasAnother && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onAnother}>
            <RotateCcw size={14} />
            Register for another event
          </button>
        )}
      </div>
    </div>
  );
}

export default function RegisterFlow({
  events,
  counts,
  paused,
  showCounts,
  siteName,
  dates,
  student,
}: RegisterFlowProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requested = searchParams.get("event") ?? "";
  const controls = { registrationsPaused: paused };

  const availabilityBySlug = useMemo(() => {
    const map: Record<string, ReturnType<typeof getEventAvailability>> = {};
    for (const event of events) {
      map[event.slug] = getEventAvailability(event, counts, controls);
    }
    return map;
  }, [events, counts, paused]);

  const openEvents = useMemo(
    () => events.filter((event) => availabilityBySlug[event.slug]?.isOpen),
    [events, availabilityBySlug],
  );

  const findEvent = (slug: string) => events.find((item) => item.slug === slug);
  const initialSlug =
    openEvents.find((item) => item.slug === requested)?.slug ?? openEvents[0]?.slug ?? "";

  const [slug, setSlug] = useState(initialSlug);
  const [form, setForm] = useState<FormState>(() =>
    student
      ? {
          fullName: student.fullName,
          regNumber: student.regNumber,
          phone: student.phone,
          email: student.email,
          year: student.year,
          teamName: "",
          teammates: [],
        }
      : emptyForm,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [ticket, setTicket] = useState<Registration | null>(null);

  const studentId = student?.id ?? "";
  const studentFullName = student?.fullName ?? "";
  const studentRegNumber = student?.regNumber ?? "";
  const studentPhone = student?.phone ?? "";
  const studentEmail = student?.email ?? "";
  const studentYear = student?.year ?? "";

  useEffect(() => {
    if (!studentId) return;
    setForm((prev) => ({
      ...prev,
      fullName: studentFullName,
      regNumber: studentRegNumber,
      phone: studentPhone,
      email: studentEmail,
      year: studentYear,
    }));
  }, [studentId, studentFullName, studentRegNumber, studentPhone, studentEmail, studentYear]);

  const event = openEvents.find((item) => item.slug === slug) ?? openEvents[0];

  // Keep the select in sync if the ?event= query or available events change.
  useEffect(() => {
    const nextRequested = searchParams.get("event") ?? "";
    if (openEvents.some((item) => item.slug === nextRequested)) {
      setSlug(nextRequested);
    } else if (!openEvents.some((item) => item.slug === slug)) {
      setSlug(openEvents[0]?.slug ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, openEvents]);

  const requestedEvent = requested ? findEvent(requested) : undefined;
  const requestedAvailability = requestedEvent ? availabilityBySlug[requestedEvent.slug] : undefined;
  const requestedClosed =
    requestedEvent && !paused && requestedAvailability && !requestedAvailability.isOpen;

  const teamMax = event ? Math.max(1, Number(event.teamMax) || 1) : 1;
  const isTeamEvent = teamMax > 1;
  const maxTeammates = Math.max(0, teamMax - 1);

  const update = (field: "teamName", value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const changeEvent = (nextSlug: string) => {
    setSlug(nextSlug);
    setErrors({});
    setError(null);
    setForm((prev) => ({ ...prev, teamName: "", teammates: [] }));
  };

  const updateTeammate = (index: number, field: "name" | "email", value: string) => {
    setForm((prev) => ({
      ...prev,
      teammates: prev.teammates.map((mate, i) =>
        i === index ? { ...mate, [field]: value } : mate,
      ),
    }));
    if (errors.teammates) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.teammates;
        return next;
      });
    }
  };

  const addTeammate = () => {
    if (form.teammates.length >= maxTeammates) return;
    setForm((prev) => ({ ...prev, teammates: [...prev.teammates, { name: "", email: "" }] }));
  };

  const removeTeammate = (index: number) => {
    setForm((prev) => ({
      ...prev,
      teammates: prev.teammates.filter((_, i) => i !== index),
    }));
  };

  const resetForAnother = () => {
    const registeredSlug = ticket?.eventSlug;
    const nextEvent =
      openEvents.find((item) => item.slug !== registeredSlug) ?? openEvents[0];
    setTicket(null);
    setErrors({});
    setError(null);
    setSlug(nextEvent?.slug ?? "");
    setForm((prev) => ({
      ...prev,
      teamName: "",
      teammates: [],
    }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!event) {
      setError("No events are open for registration right now.");
      return;
    }

    const input: RegistrationInput = {
      eventSlug: event.slug,
      fullName: form.fullName,
      regNumber: form.regNumber,
      phone: form.phone,
      email: form.email,
      year: form.year,
      teamName: form.teamName,
      teammates: form.teammates,
    };

    const validated = validateRegistrationInput(input, event);
    if (!validated.ok) {
      setErrors(validated.errors);
      setError(Object.values(validated.errors)[0] ?? "Check the form and try again.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated.value),
      });
      const data = (await res.json().catch(() => ({}))) as {
        registration?: Registration;
        error?: string;
        errors?: Record<string, string>;
        field?: string;
      };
      if (!res.ok || !data.registration) {
        const nextErrors = data.errors ?? (data.field ? { [data.field]: data.error ?? "" } : {});
        setErrors(nextErrors);
        setError(data.error ?? "Could not complete your registration. Please try again.");
        return;
      }
      setErrors({});
      setTicket(data.registration);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (ticket) {
    const bookedEvent = findEvent(ticket.eventSlug);
    return (
      <SuccessPass
        registration={ticket}
        event={bookedEvent}
        siteName={siteName}
        hasAnother={openEvents.some((item) => item.slug !== ticket.eventSlug)}
        onAnother={resetForAnother}
      />
    );
  }

  if (openEvents.length === 0) {
    return (
      <div className="register-form-card">
        <div className="form-head">
          <div>
            <h2>{paused ? "Registrations are paused" : "No events open right now"}</h2>
            <p>
              {paused
                ? "The fest team has paused new sign-ups for a moment. Please check back shortly, or ask at the registration desk."
                : "Every event is either closed or full. If you already registered, you can open your pass anytime."}
            </p>
          </div>
        </div>
        <div className="register-success-actions">
          <Link href="/pass" className="btn btn-coral btn-sm">
            Find my pass
            <ArrowUpRight size={15} />
          </Link>
          <Link href="/events" className="btn btn-ghost btn-sm">
            Browse events
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <StudentAuthPanel
        initialMode="signup"
        intro="Create your student account or log in to register. Your account keeps your details, events, QR passes and certificates in one profile."
        onSuccess={() => router.refresh()}
      />
    );
  }

  if (!student.feePaid) {
    const feeEvent =
      requestedEvent && availabilityBySlug[requestedEvent.slug]?.isOpen
        ? requestedEvent
        : null;
    return (
      <div className="register-form-card fee-gate-card">
        <div className="form-head">
          <div>
            <span className="fee-gate-kicker">Fee pending</span>
            <h2>Please pay the fee amount</h2>
            <p>
              Your account is not marked as fee paid yet. Pay at the registration desk
              {feeEvent ? ` (${feeEvent.name} fee: ${feeEvent.fee})` : ""} and ask the
              admin to mark your fee as paid. Registration opens here as soon as your fee
              is marked.
            </p>
          </div>
        </div>

        <div className="fee-gate-events">
          <span className="fee-gate-title">Event fee amounts</span>
          <div className="fee-gate-list">
            {openEvents.map((item) => (
              <div
                key={item.slug}
                className={feeEvent && feeEvent.slug === item.slug ? "active" : ""}
              >
                <span>{item.name}</span>
                <b>{item.fee}</b>
              </div>
            ))}
          </div>
        </div>

        <div className="register-success-actions">
          <Link href="/profile" className="btn btn-coral btn-sm">
            Open my profile
            <ArrowUpRight size={15} />
          </Link>
          <Link href="/events" className="btn btn-ghost btn-sm">
            Browse events
          </Link>
        </div>
      </div>
    );
  }

  const availability = event ? availabilityBySlug[event.slug] : undefined;

  return (
    <form className="register-form-card" onSubmit={handleSubmit} noValidate>
      <div className="form-head">
        <div>
          <h2>Register for an event</h2>
          <p>
            Signed in as <b>{student.fullName}</b>. These details come from your student
            account and are saved on every pass you book.
          </p>
        </div>
      </div>

      {requestedClosed && requestedEvent && requestedAvailability && (
        <div className="form-error" role="status">
          {requestedEvent.name}: {eventStateLabel(requestedAvailability)}. Pick another open
          event below.
        </div>
      )}

      <div className="form-grid">
        <div className="form-field full">
          <label htmlFor="event">Choose your event</label>
          <select
            id="event"
            name="event"
            value={event?.slug ?? ""}
            onChange={(e) => changeEvent(e.target.value)}
          >
            {openEvents.map((item) => {
              const av = availabilityBySlug[item.slug];
              const extra =
                showCounts && av
                  ? ` / ${countLine(av)}${av.seatsLeft !== null ? ` / ${seatsLine(av)}` : ""}`
                  : "";
              return (
                <option key={item.slug} value={item.slug}>
                  {item.name} / {item.fee} / {item.date}
                  {extra}
                </option>
              );
            })}
          </select>
          {event && availability && (
            <small className="form-hint">
              {event.teamSize}
              {showCounts
                ? ` / ${countLine(availability)}${availability.seatsLeft !== null ? ` / ${seatsLine(availability)}` : ""}`
                : ""}
            </small>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="full-name">Full name</label>
          <input
            id="full-name"
            name="fullName"
            type="text"
            autoComplete="name"
            value={form.fullName}
            readOnly
            aria-readonly="true"
          />
        </div>

        <div className="form-field">
          <label htmlFor="reg-number">Registration number</label>
          <input
            id="reg-number"
            name="regNumber"
            type="text"
            autoCapitalize="characters"
            value={form.regNumber}
            readOnly
            aria-readonly="true"
          />
        </div>

        <div className="form-field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={form.email}
            readOnly
            aria-readonly="true"
          />
        </div>

        <div className="form-field">
          <label htmlFor="phone">Phone / WhatsApp number</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            value={form.phone}
            readOnly
            aria-readonly="true"
          />
        </div>

        <div className="form-field">
          <label htmlFor="year">Year of study</label>
          <select id="year" name="year" value={form.year} disabled aria-readonly="true">
            {YEAR_OPTIONS.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field full">
          <small className="form-hint">
            Using your student account details.{" "}
            <Link href="/profile">Open my profile</Link> to see your events, QR passes
            and certificates.
          </small>
        </div>

        {isTeamEvent && event && (
          <>
            <div className="form-field full">
              <label htmlFor="team-name">Team / squad name</label>
              <input
                id="team-name"
                name="teamName"
                type="text"
                placeholder="e.g. Null Pointers"
                value={form.teamName}
                onChange={(e) => update("teamName", e.target.value)}
                aria-invalid={Boolean(errors.teamName)}
                required
              />
              {errors.teamName ? (
                <small className="field-error">{errors.teamName}</small>
              ) : (
                <small className="form-hint">
                  {event.teamSize}. You can add up to {maxTeammates} teammate
                  {maxTeammates === 1 ? "" : "s"} now, or share their names at the desk.
                </small>
              )}
            </div>

            <div className="form-field full teammate-box">
              <div className="teammate-head">
                <div>
                  <span className="teammate-label">Teammates (optional)</span>
                  <small className="form-hint">
                    Add name and email for each teammate you want on the pass now.
                  </small>
                </div>
                {form.teammates.length < maxTeammates && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={addTeammate}>
                    <Plus size={14} />
                    Add teammate
                  </button>
                )}
              </div>

              {form.teammates.map((mate, index) => (
                <div className="teammate-row" key={index}>
                  <input
                    type="text"
                    aria-label={`Teammate ${index + 1} name`}
                    placeholder={`Teammate ${index + 1} name`}
                    value={mate.name}
                    onChange={(e) => updateTeammate(index, "name", e.target.value)}
                  />
                  <input
                    type="email"
                    aria-label={`Teammate ${index + 1} email`}
                    placeholder="Teammate email"
                    value={mate.email}
                    onChange={(e) => updateTeammate(index, "email", e.target.value)}
                  />
                  <button
                    type="button"
                    className="teammate-remove"
                    aria-label={`Remove teammate ${index + 1}`}
                    onClick={() => removeTeammate(index)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
              {errors.teammates && <small className="field-error">{errors.teammates}</small>}
              {form.teammates.length === 0 && (
                <small className="form-hint">
                  Solo sign-up for now is fine if you do not have the full team yet.
                </small>
              )}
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
          Selected: {event?.name} / {event?.prize} prize pool
          <br />
          One registration per student per event. You can sign up for more events after this.
        </span>
        <button type="submit" className="btn btn-coral" disabled={submitting}>
          {submitting ? "Reserving your seat..." : "Confirm registration"}
          {!submitting && <ArrowUpRight size={16} strokeWidth={2.4} />}
        </button>
      </div>
      <p className="register-form-foot">
        Signed in as {student.email}. <Link href="/profile">My profile</Link> /{" "}
        <Link href="/pass">Find your pass</Link>. Fest dates: {dates}.
      </p>
    </form>
  );
}
