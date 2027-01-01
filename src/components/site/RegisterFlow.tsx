"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  Check,
  Copy,
  Plus,
  RotateCcw,
  Share2,
  Trash2,
} from "lucide-react";
import PassQr from "@/components/site/PassQr";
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

interface RegisterFlowProps {
  events: FestEvent[];
  counts: Record<string, number>;
  paused: boolean;
  showCounts: boolean;
  siteName: string;
  dates: string;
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
  const [inviteUrl, setInviteUrl] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    setUrl(passUrl(registration.passCode));
    setInviteUrl(`${window.location.origin}/join/${registration.passCode}`);
  }, [registration.passCode]);
  const qrData = useQrDataUrl(url, 720);
  const firstName = registration.fullName.split(" ")[0];
  const eventName = event?.name ?? registration.eventSlug;
  const teamEvent = Boolean(event && (Number(event.teamMax) || 1) > 1);
  const inviteText = `Join our team ${registration.teamName} for ${eventName} at ${siteName}: ${inviteUrl}`;

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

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
        Your pass is ready. Show this QR at the registration desk when you arrive. The
        fest team will also send your QR pass on WhatsApp to your registered number.
      </p>

      {teamEvent && registration.teamName ? (
        <div className="team-invite-box">
          <div>
            <span className="team-invite-label">Team invite link</span>
            <p>
              Share this link so teammates can add themselves to {registration.teamName}{" "}
              without creating an account.
            </p>
          </div>
          <div className="team-invite-row">
            <code>{inviteUrl || `/join/${registration.passCode}`}</code>
            <button
              type="button"
              className="admin-icon-btn"
              onClick={() => void copyInvite()}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Copied" : "Copy link"}
            </button>
            <a
              className="admin-icon-btn"
              href={`https://wa.me/?text=${encodeURIComponent(inviteText)}`}
              target="_blank"
              rel="noreferrer"
            >
              <Share2 size={14} /> WhatsApp
            </a>
          </div>
        </div>
      ) : null}

      <div className="register-success-actions">
        <Link
          href={`/pass/${registration.passCode}`}
          className="btn btn-coral btn-sm"
        >
          Open my pass
          <ArrowUpRight size={15} />
        </Link>
        <Link href="/pass" className="btn btn-ghost btn-sm">
          Find my pass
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
}: RegisterFlowProps) {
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
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [ticket, setTicket] = useState<Registration | null>(null);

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

  const updateField = (
    field: "fullName" | "regNumber" | "phone" | "email" | "year" | "teamName",
    value: string,
  ) => {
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

  const availability = event ? availabilityBySlug[event.slug] : undefined;

  return (
    <form className="register-form-card" onSubmit={handleSubmit} noValidate>
      <div className="form-head">
        <div>
          <h2>Register for an event</h2>
          <p>
            Fill your details and pick an event. No account needed. Your QR pass will be
            sent on WhatsApp and is also shown right after you register.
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
            placeholder="Your full name"
            value={form.fullName}
            onChange={(e) => updateField("fullName", e.target.value)}
            aria-invalid={Boolean(errors.fullName)}
            required
          />
          {errors.fullName ? <small className="field-error">{errors.fullName}</small> : null}
        </div>

        <div className="form-field">
          <label htmlFor="reg-number">Registration number</label>
          <input
            id="reg-number"
            name="regNumber"
            type="text"
            autoCapitalize="characters"
            placeholder="College registration number"
            value={form.regNumber}
            onChange={(e) => updateField("regNumber", e.target.value)}
            aria-invalid={Boolean(errors.regNumber)}
            required
          />
          {errors.regNumber ? <small className="field-error">{errors.regNumber}</small> : null}
        </div>

        <div className="form-field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => updateField("email", e.target.value)}
            aria-invalid={Boolean(errors.email)}
            required
          />
          {errors.email ? <small className="field-error">{errors.email}</small> : null}
        </div>

        <div className="form-field">
          <label htmlFor="phone">Phone / WhatsApp number</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="10-digit mobile number"
            value={form.phone}
            onChange={(e) => updateField("phone", e.target.value)}
            aria-invalid={Boolean(errors.phone)}
            required
          />
          {errors.phone ? <small className="field-error">{errors.phone}</small> : null}
        </div>

        <div className="form-field">
          <label htmlFor="year">Year of study</label>
          <select
            id="year"
            name="year"
            value={form.year}
            onChange={(e) => updateField("year", e.target.value)}
            aria-invalid={Boolean(errors.year)}
            required
          >
            <option value="">Select year</option>
            {YEAR_OPTIONS.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
          {errors.year ? <small className="field-error">{errors.year}</small> : null}
        </div>

        <div className="form-field full">
          <small className="form-hint">
            One registration per student per event. Your QR pass will be sent on WhatsApp
            to this number, and you can also open it from{" "}
            <Link href="/pass">Find your pass</Link>.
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
                onChange={(e) => updateField("teamName", e.target.value)}
                aria-invalid={Boolean(errors.teamName)}
                required
              />
              {errors.teamName ? (
                <small className="field-error">{errors.teamName}</small>
              ) : (
                <small className="form-hint">
                  {event.teamSize}. You can add up to {maxTeammates} teammate
                  {maxTeammates === 1 ? "" : "s"} now, or share your team invite link
                  after registering so they can join themselves.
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
                  Solo sign-up for now is fine. You can also invite teammates with a link
                  after registering.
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
        Need to reopen your pass later? <Link href="/pass">Find your pass</Link>. Fest
        dates: {dates}.
      </p>
    </form>
  );
}
