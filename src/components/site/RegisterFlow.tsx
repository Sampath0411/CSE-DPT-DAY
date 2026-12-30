"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, RotateCcw } from "lucide-react";
import type { FestEvent } from "@/data/site";

interface TicketData {
  code: string;
  slug: string;
  name: string;
  college: string;
  team: string;
}

const initialForm = {
  name: "",
  email: "",
  college: "",
  year: "3rd year",
  phone: "",
  team: "",
  notes: "",
};

function makeCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `CSE27-${suffix}`;
}

export default function RegisterFlow({ events }: { events: FestEvent[] }) {
  const searchParams = useSearchParams();
  const requested = searchParams.get("event") ?? "";
  const findEvent = (slug: string) => events.find((item) => item.slug === slug);
  const [slug, setSlug] = useState(
    findEvent(requested) ? requested : (events[0]?.slug ?? ""),
  );
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState<string | null>(null);
  const [ticket, setTicket] = useState<TicketData | null>(null);

  const event = useMemo(
    () => findEvent(slug) ?? events[0],
    [slug, events],
  );

  // Keep the select in sync if the ?event= query changes during client-side navigation.
  useEffect(() => {
    const nextRequested = searchParams.get("event") ?? "";
    if (nextRequested && events.some((item) => item.slug === nextRequested)) {
      setSlug(nextRequested);
    }
  }, [searchParams, events]);

  const update = (field: keyof typeof initialForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (form.name.trim().length < 2) {
      setError("Please tell us your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("That email doesn't look right. Check it once more.");
      return;
    }
    if (form.college.trim().length < 2) {
      setError("Add your college or department.");
      return;
    }

    setTicket({
      code: makeCode(),
      slug: event.slug,
      name: form.name.trim(),
      college: form.college.trim(),
      team: form.team.trim(),
    });
  };

  if (!event) {
    return (
      <div className="register-form-card">
        <div className="form-head">
          <div>
            <h2>No events open yet</h2>
            <p>Add an event from the admin panel to open registrations.</p>
          </div>
        </div>
      </div>
    );
  }

  if (ticket) {
    const booked = findEvent(ticket.slug) ?? event;
    const firstName = ticket.name.split(" ")[0];

    return (
      <div className="register-form-card register-success">
        <div className="success-ticket">
          <div className="kicker">
            <span>CSE 2K27 / Pass confirmed</span>
            <span>{booked.day}</span>
          </div>
          <h3>You&apos;re in, {firstName}.</h3>
          <div className="rows">
            <div className="row">
              <span>Event</span>
              <b>{booked.name}</b>
            </div>
            <div className="row">
              <span>Date</span>
              <b>
                {booked.date}, {booked.day}
              </b>
            </div>
            <div className="row">
              <span>Venue</span>
              <b>{booked.venue}</b>
            </div>
            <div className="row">
              <span>Participant</span>
              <b>{ticket.name}</b>
            </div>
            <div className="row">
              <span>College</span>
              <b>{ticket.college}</b>
            </div>
            {ticket.team && (
              <div className="row">
                <span>Team</span>
                <b>{ticket.team}</b>
              </div>
            )}
            <div className="row">
              <span>Entry</span>
              <b>{booked.fee}</b>
            </div>
          </div>
          <div className="barcode-row">
            <span className="code">{ticket.code}</span>
            <span className="barcode" aria-hidden="true" />
          </div>
        </div>

        <p style={{ fontSize: "0.86rem", lineHeight: 1.65, color: "var(--muted-light)" }}>
          This is a <strong>mock confirmation</strong> for the concept preview. No
          payment was collected and nothing was sent to a server. In the real fest
          you would show this pass at the registration desk.
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <Link href={`/events/${booked.slug}`} className="btn btn-outline-ink btn-sm">
            View event details
            <ArrowUpRight size={15} />
          </Link>
          <button
            type="button"
            className="btn btn-ink btn-sm"
            onClick={() => {
              setTicket(null);
              setForm((prev) => ({
                ...prev,
                name: "",
                email: "",
                phone: "",
                team: "",
                notes: "",
              }));
            }}
          >
            <RotateCcw size={14} />
            Register someone else
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="register-form-card" onSubmit={handleSubmit} noValidate>
      <div className="form-head">
        <div>
          <h2>Your details</h2>
          <p>Takes under a minute. This is a mock pass, no payment needed.</p>
        </div>
        <span className="form-step-pill">Mock pass</span>
      </div>

      <div className="form-grid">
        <div className="form-field full">
          <label htmlFor="event">Choose your event</label>
          <select
            id="event"
            name="event"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
          >
            {events.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name} / {item.fee} / {item.date}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="name">Full name</label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="e.g. Ananya Sree"
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="email">College email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@college.edu.in"
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="college">College / department</label>
          <input
            id="college"
            name="college"
            type="text"
            placeholder="AUCE, CS&SE"
            value={form.college}
            onChange={(e) => update("college", e.target.value)}
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="year">Year of study</label>
          <select
            id="year"
            name="year"
            value={form.year}
            onChange={(e) => update("year", e.target.value)}
          >
            <option>1st year</option>
            <option>2nd year</option>
            <option>3rd year</option>
            <option>4th year</option>
            <option>PG / other</option>
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="phone">Phone / WhatsApp (optional)</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="+91 90000 00000"
            value={form.phone}
            onChange={(e) => update("phone", e.target.value)}
          />
        </div>

        <div className="form-field">
          <label htmlFor="team">Team / squad name (optional)</label>
          <input
            id="team"
            name="team"
            type="text"
            placeholder="e.g. Null Pointers"
            value={form.team}
            onChange={(e) => update("team", e.target.value)}
          />
        </div>

        <div className="form-field full">
          <label htmlFor="notes">Anything we should know? (optional)</label>
          <textarea
            id="notes"
            name="notes"
            placeholder="Accessibility needs, dietary notes, teammate names..."
            value={form.notes}
            onChange={(e) => update("notes", e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="form-error" role="alert">
          {error}
        </div>
      )}

      <div className="form-actions">
        <span className="foot-note">
          Selected: {event.name} / {event.prize} prize pool
          <br />
          Mock only. Nothing is sent or stored.
        </span>
        <button type="submit" className="btn btn-ink">
          Confirm registration
          <ArrowUpRight size={16} strokeWidth={2.4} />
        </button>
      </div>
    </form>
  );
}
