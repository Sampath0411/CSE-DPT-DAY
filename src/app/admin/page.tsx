"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ExternalLink,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import {
  categories,
  defaultEvents,
  defaultSite,
  defaultTeam,
  defaultWinners,
  slugify,
  type Accent,
  type CategoryId,
  type FestEvent,
  type SiteSettings,
  type TeamMember,
  type Winner,
} from "@/data/site";

interface SiteContent {
  site: SiteSettings;
  events: FestEvent[];
  winners: Winner[];
  team: TeamMember[];
}

type Tab = "site" | "events" | "winners" | "team";

interface EditingEvent {
  originalSlug: string | null;
  data: FestEvent;
  rulesText: string;
  judgingText: string;
}

interface EditingWinner {
  index: number | null;
  data: Winner;
}

interface EditingMember {
  index: number | null;
  data: TeamMember;
}

const accentOptions: { value: Accent; label: string }[] = [
  { value: "lime", label: "Lime" },
  { value: "coral", label: "Coral" },
  { value: "sky", label: "Sky" },
  { value: "cream", label: "Cream" },
];

const categoryOptions = categories.filter(
  (c): c is { id: CategoryId; label: string } => c.id !== "all",
);

const siteFields: {
  key: keyof SiteSettings;
  label: string;
  hint?: string;
  textarea?: boolean;
  full?: boolean;
}[] = [
  { key: "name", label: "Site name", hint: "Shown in the navbar, footer and page titles." },
  { key: "tagline", label: "Tagline", hint: "Browser title and brand subtitle." },
  { key: "heroLine1", label: "Hero title: first line", hint: "Big headline, top line. Longer lines shrink to fit." },
  { key: "heroConnector", label: "Hero title: connector", hint: "Small word between the two lines." },
  { key: "heroLine2", label: "Hero title: last line", hint: "Big headline, bottom line. Longer lines shrink to fit." },
  { key: "deadline", label: "Registration deadline", hint: "Keep it short, e.g. 08 Feb 2027. Used on the hero stamp, footer and events list." },
  { key: "dates", label: "Dates label", hint: "Example: 12-13 Feb 2027" },
  { key: "datesShort", label: "Short dates" },
  { key: "year", label: "Year" },
  { key: "startISO", label: "Countdown start (ISO)", hint: "Example: 2027-02-12T09:00:00+05:30" },
  { key: "venue", label: "Venue" },
  { key: "city", label: "City" },
  { key: "college", label: "College" },
  { key: "department", label: "Department" },
  { key: "email", label: "Email" },
  { key: "instagram", label: "Instagram handle" },
  { key: "hashtag", label: "Hashtag" },
  { key: "heroCopy", label: "Hero paragraph", textarea: true, full: true },
  { key: "description", label: "Meta description", textarea: true, full: true },
];

function blankEvent(site: SiteSettings): FestEvent {
  return {
    slug: "",
    name: "",
    category: "technical",
    accent: "lime",
    featured: false,
    tagline: "",
    description: "",
    date: site.dates,
    day: "Day 1",
    time: "",
    venue: "",
    teamSize: "",
    fee: "",
    prize: "",
    prizeValue: 0,
    deadline: site.deadline,
    rules: [],
    judging: [],
  };
}

function blankWinner(): Winner {
  return {
    edition: "2K26",
    title: "",
    winner: "",
    note: "",
    stat: "",
    accent: "lime",
  };
}

function blankMember(): TeamMember {
  return {
    name: "",
    role: "",
    year: "",
    focus: "",
    accent: "lime",
  };
}

function toLines(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export default function AdminPage() {
  const [loading, setLoading] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);
  const [usingDefaultPassword, setUsingDefaultPassword] = useState(false);

  const [tab, setTab] = useState<Tab>("site");
  const [site, setSite] = useState<SiteSettings | null>(null);
  const [events, setEvents] = useState<FestEvent[]>([]);
  const [winners, setWinners] = useState<Winner[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [editing, setEditing] = useState<EditingEvent | null>(null);
  const [editingWinner, setEditingWinner] = useState<EditingWinner | null>(null);
  const [editingMember, setEditingMember] = useState<EditingMember | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function loadContent() {
    try {
      const sessionRes = await fetch("/api/admin/session", { cache: "no-store" });
      const session = (await sessionRes.json()) as {
        authed: boolean;
        usingDefaultPassword?: boolean;
      };
      setUsingDefaultPassword(Boolean(session.usingDefaultPassword));
      if (!session.authed) {
        setAuthed(false);
        return;
      }
      const res = await fetch("/api/admin/content", { cache: "no-store" });
      if (res.status === 401) {
        setAuthed(false);
        return;
      }
      const data = (await res.json()) as SiteContent;
      setSite(data.site);
      setEvents(data.events);
      setWinners(data.winners ?? []);
      setTeam(data.team ?? []);
      setAuthed(true);
    } catch {
      setLoginError("Could not reach the server. Is the site running?");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadContent();
  }, []);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setLoginError(data.error ?? "Login failed.");
        return;
      }
      setPassword("");
      await loadContent();
    } catch {
      setLoginError("Could not reach the server. Is the site running?");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    setAuthed(false);
    setSite(null);
    setEvents([]);
    setWinners([]);
    setTeam([]);
    setEditing(null);
    setEditingWinner(null);
    setEditingMember(null);
    setStatus(null);
  }

  async function persist(next: SiteContent, message: string) {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (res.status === 401) {
        setAuthed(false);
        setStatus({ kind: "error", text: "Session expired. Log in again." });
        return false;
      }
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        content?: SiteContent;
      };
      if (!res.ok || !data.content) {
        setStatus({ kind: "error", text: data.error ?? "Could not save changes." });
        return false;
      }
      setSite(data.content.site);
      setEvents(data.content.events);
      setWinners(data.content.winners);
      setTeam(data.content.team);
      setStatus({ kind: "ok", text: message });
      return true;
    } catch {
      setStatus({ kind: "error", text: "Could not reach the server." });
      return false;
    } finally {
      setSaving(false);
    }
  }

  function updateSiteField(key: keyof SiteSettings, value: string) {
    setSite((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  async function handleResetDefaults() {
    const confirmed = window.confirm(
      "Reset everything to defaults? This restores the original site name, hero title, events, wall of fame and core team.",
    );
    if (!confirmed) return;
    setEditing(null);
    setEditingWinner(null);
    setEditingMember(null);
    await persist(
      {
        site: defaultSite,
        events: defaultEvents,
        winners: defaultWinners,
        team: defaultTeam,
      },
      "Everything restored to the original defaults.",
    );
  }

  function handleSaveSite() {
    if (!site) return;
    void persist(
      { site, events, winners, team },
      "Site settings saved. Refresh the public site to see them.",
    );
  }

  /* ---------- events ---------- */

  function startNewEvent() {
    if (!site) return;
    setEditing({
      originalSlug: null,
      data: blankEvent(site),
      rulesText: "",
      judgingText: "",
    });
    setSlugTouched(false);
    setStatus(null);
  }

  function startEditEvent(event: FestEvent) {
    setEditing({
      originalSlug: event.slug,
      data: { ...event, rules: [...event.rules], judging: [...event.judging] },
      rulesText: event.rules.join("\n"),
      judgingText: event.judging.join("\n"),
    });
    setSlugTouched(true);
    setStatus(null);
  }

  function updateEventField<K extends keyof FestEvent>(key: K, value: FestEvent[K]) {
    setEditing((prev) => (prev ? { ...prev, data: { ...prev.data, [key]: value } } : prev));
  }

  async function handleSaveEvent(e: FormEvent) {
    e.preventDefault();
    if (!editing || !site) return;

    const name = editing.data.name.trim();
    if (!name) {
      setStatus({ kind: "error", text: "Give the event a name before saving." });
      return;
    }
    const rawSlug = editing.data.slug.trim() || slugify(name);
    const slug = slugify(rawSlug);
    if (!slug) {
      setStatus({ kind: "error", text: "Add a URL slug using letters, numbers and hyphens." });
      return;
    }
    const duplicate = events.some(
      (item) => item.slug === slug && item.slug !== editing.originalSlug,
    );
    if (duplicate) {
      setStatus({ kind: "error", text: `Another event already uses the slug "${slug}".` });
      return;
    }

    const nextEvent: FestEvent = {
      ...editing.data,
      name,
      slug,
      tagline: editing.data.tagline.trim(),
      description: editing.data.description.trim(),
      prizeValue: Number.isFinite(Number(editing.data.prizeValue))
        ? Math.max(0, Number(editing.data.prizeValue))
        : 0,
      rules: toLines(editing.rulesText),
      judging: toLines(editing.judgingText),
    };

    const nextEvents = editing.originalSlug
      ? events.map((item) => (item.slug === editing.originalSlug ? nextEvent : item))
      : [...events, nextEvent];

    const ok = await persist(
      { site, events: nextEvents, winners, team },
      editing.originalSlug ? "Event updated." : "Event created.",
    );
    if (ok) setEditing(null);
  }

  async function handleDeleteEvent(event: FestEvent) {
    if (!site) return;
    const confirmed = window.confirm(
      `Delete "${event.name}"? Its page at /events/${event.slug} will stop working.`,
    );
    if (!confirmed) return;
    const nextEvents = events.filter((item) => item.slug !== event.slug);
    await persist({ site, events: nextEvents, winners, team }, `Deleted "${event.name}".`);
    if (editing?.originalSlug === event.slug) setEditing(null);
  }

  /* ---------- wall of fame winners ---------- */

  function startNewWinner() {
    setEditingWinner({ index: null, data: blankWinner() });
    setStatus(null);
  }

  function startEditWinner(winner: Winner, index: number) {
    setEditingWinner({ index, data: { ...winner } });
    setStatus(null);
  }

  function updateWinnerField<K extends keyof Winner>(key: K, value: Winner[K]) {
    setEditingWinner((prev) =>
      prev ? { ...prev, data: { ...prev.data, [key]: value } } : prev,
    );
  }

  async function handleSaveWinner(e: FormEvent) {
    e.preventDefault();
    if (!editingWinner || !site) return;
    const data: Winner = {
      ...editingWinner.data,
      edition: editingWinner.data.edition.trim() || "Previous",
      title: editingWinner.data.title.trim(),
      winner: editingWinner.data.winner.trim(),
      note: editingWinner.data.note.trim(),
      stat: editingWinner.data.stat.trim(),
    };
    if (!data.title || !data.winner) {
      setStatus({
        kind: "error",
        text: "A wall of fame entry needs an event title and a winner name.",
      });
      return;
    }
    const nextWinners =
      editingWinner.index === null
        ? [...winners, data]
        : winners.map((item, i) => (i === editingWinner.index ? data : item));
    const ok = await persist(
      { site, events, winners: nextWinners, team },
      editingWinner.index === null ? "Winner added." : "Winner updated.",
    );
    if (ok) setEditingWinner(null);
  }

  async function handleDeleteWinner(index: number) {
    if (!site) return;
    const target = winners[index];
    if (!target) return;
    if (!window.confirm(`Remove "${target.winner}" (${target.title}) from the wall of fame?`)) {
      return;
    }
    const nextWinners = winners.filter((_, i) => i !== index);
    await persist({ site, events, winners: nextWinners, team }, "Winner removed.");
    if (editingWinner?.index === index) setEditingWinner(null);
  }

  /* ---------- core team ---------- */

  function startNewMember() {
    setEditingMember({ index: null, data: blankMember() });
    setStatus(null);
  }

  function startEditMember(member: TeamMember, index: number) {
    setEditingMember({ index, data: { ...member } });
    setStatus(null);
  }

  function updateMemberField<K extends keyof TeamMember>(key: K, value: TeamMember[K]) {
    setEditingMember((prev) =>
      prev ? { ...prev, data: { ...prev.data, [key]: value } } : prev,
    );
  }

  async function handleSaveMember(e: FormEvent) {
    e.preventDefault();
    if (!editingMember || !site) return;
    const data: TeamMember = {
      ...editingMember.data,
      name: editingMember.data.name.trim(),
      role: editingMember.data.role.trim(),
      year: editingMember.data.year.trim(),
      focus: editingMember.data.focus.trim(),
    };
    if (!data.name || !data.role) {
      setStatus({ kind: "error", text: "A core team member needs a name and a role." });
      return;
    }
    const nextTeam =
      editingMember.index === null
        ? [...team, data]
        : team.map((item, i) => (i === editingMember.index ? data : item));
    const ok = await persist(
      { site, events, winners, team: nextTeam },
      editingMember.index === null ? "Team member added." : "Team member updated.",
    );
    if (ok) setEditingMember(null);
  }

  async function handleDeleteMember(index: number) {
    if (!site) return;
    const target = team[index];
    if (!target) return;
    if (!window.confirm(`Remove ${target.name} from the core team?`)) return;
    const nextTeam = team.filter((_, i) => i !== index);
    await persist({ site, events, winners, team: nextTeam }, "Team member removed.");
    if (editingMember?.index === index) setEditingMember(null);
  }

  /* ---------- login / loading screens ---------- */

  if (loading) {
    return (
      <div className="admin-shell">
        <div className="admin-wrap">
          <p className="admin-loading">Checking admin session...</p>
        </div>
      </div>
    );
  }

  if (!authed || !site) {
    return (
      <div className="admin-shell">
        <div className="admin-wrap">
          <form className="admin-login" onSubmit={handleLogin}>
            <span className="admin-kicker">CSE 2K27 / Admin</span>
            <h1>Admin login</h1>
            <p className="admin-login-copy">
              Enter the admin password to edit the hero title, events, wall of fame
              and core team.
            </p>
            <div className="admin-field">
              <label htmlFor="admin-password">Password</label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                autoFocus
              />
            </div>
            {loginError && (
              <div className="admin-alert error" role="alert">
                {loginError}
              </div>
            )}
            <button type="submit" className="btn btn-lime btn-sm" disabled={loggingIn}>
              {loggingIn ? "Checking..." : "Log in"}
            </button>
            {usingDefaultPassword && (
              <p className="admin-login-hint">
                Default password is <code>cse2k27</code>. Set <code>ADMIN_PASSWORD</code>{" "}
                in your environment to change it.
              </p>
            )}
            <Link href="/" className="admin-back-link">
              <ArrowLeft size={14} /> Back to the site
            </Link>
          </form>
        </div>
      </div>
    );
  }

  /* ---------- admin dashboard ---------- */

  return (
    <div className="admin-shell">
      <div className="admin-wrap">
        <header className="admin-top">
          <div className="admin-brand">
            <span className="mark" aria-hidden="true">
              27
            </span>
            <div>
              <strong>{site.name} Admin</strong>
              <span>Changes go live as soon as you save</span>
            </div>
          </div>
          <div className="admin-top-actions">
            <Link href="/" className="admin-link" target="_blank" rel="noreferrer">
              View site <ExternalLink size={13} />
            </Link>
            <button
              type="button"
              className="admin-link"
              onClick={handleResetDefaults}
              disabled={saving}
            >
              Reset to defaults <RotateCcw size={13} />
            </button>
            <button type="button" className="admin-link" onClick={handleLogout}>
              Log out <LogOut size={13} />
            </button>
          </div>
        </header>

        <div className="admin-tabs" role="tablist" aria-label="Admin sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "site"}
            className={tab === "site" ? "active" : ""}
            onClick={() => setTab("site")}
          >
            Site and hero title
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "events"}
            className={tab === "events" ? "active" : ""}
            onClick={() => {
              setTab("events");
              setEditing(null);
            }}
          >
            Events <span>{events.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "winners"}
            className={tab === "winners" ? "active" : ""}
            onClick={() => {
              setTab("winners");
              setEditingWinner(null);
            }}
          >
            Wall of fame <span>{winners.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "team"}
            className={tab === "team" ? "active" : ""}
            onClick={() => {
              setTab("team");
              setEditingMember(null);
            }}
          >
            Core team <span>{team.length}</span>
          </button>
        </div>

        {status && (
          <div className={`admin-alert ${status.kind}`} role="status">
            <span>{status.text}</span>
            <button type="button" onClick={() => setStatus(null)} aria-label="Dismiss">
              <X size={14} />
            </button>
          </div>
        )}

        {tab === "site" && (
          <section className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h1>Site and hero title</h1>
                <p>
                  Edit the big headline on the home page (&quot;{site.heroLine1}{" "}
                  {site.heroConnector} {site.heroLine2}&quot;), the brand name, dates
                  and contact details.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-lime btn-sm"
                onClick={handleSaveSite}
                disabled={saving}
              >
                <Save size={15} />
                {saving ? "Saving..." : "Save site settings"}
              </button>
            </div>

            <div className="admin-hero-preview" aria-label="Hero title preview">
              <span>{site.heroLine1 || "FIRST LINE"}</span>
              <em>{site.heroConnector || "of"}</em>
              <span>{site.heroLine2 || "LAST LINE"}</span>
            </div>

            <div className="admin-grid">
              {siteFields.map((field) => (
                <div
                  className={`admin-field ${field.full || field.textarea ? "full" : ""}`}
                  key={field.key}
                >
                  <label htmlFor={`site-${field.key}`}>{field.label}</label>
                  {field.textarea ? (
                    <textarea
                      id={`site-${field.key}`}
                      rows={field.key === "heroCopy" ? 4 : 3}
                      value={site[field.key]}
                      onChange={(e) => updateSiteField(field.key, e.target.value)}
                    />
                  ) : (
                    <input
                      id={`site-${field.key}`}
                      type="text"
                      value={site[field.key]}
                      onChange={(e) => updateSiteField(field.key, e.target.value)}
                    />
                  )}
                  {field.hint && <small>{field.hint}</small>}
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === "events" && !editing && (
          <section className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h1>Events</h1>
                <p>
                  Create a new event or edit an existing one. Saved events appear on
                  the home page, the events page, the register form and get their own
                  page at <code>/events/&lt;slug&gt;</code>.
                </p>
              </div>
              <button type="button" className="btn btn-lime btn-sm" onClick={startNewEvent}>
                <Plus size={15} />
                New event
              </button>
            </div>

            <div className="admin-event-list">
              {events.length === 0 && (
                <div className="admin-empty">
                  No events yet. Click <b>New event</b> to create the first one.
                </div>
              )}
              {events.map((event, index) => (
                <article className="admin-event-row" key={event.slug}>
                  <span className="admin-event-index">{String(index + 1).padStart(2, "0")}</span>
                  <div className="admin-event-main">
                    <div className="admin-event-title">
                      <h2>{event.name}</h2>
                      {event.featured && <span className="admin-pill">Featured</span>}
                      <span className="admin-pill muted">
                        {categories.find((c) => c.id === event.category)?.label ?? event.category}
                      </span>
                    </div>
                    <p className="admin-event-meta">
                      /events/{event.slug} / {event.date || "No date"} / {event.prize || "No prize"}
                    </p>
                  </div>
                  <div className="admin-event-actions">
                    <button
                      type="button"
                      className="admin-icon-btn"
                      onClick={() => startEditEvent(event)}
                    >
                      <Pencil size={14} /> Edit
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn danger"
                      onClick={() => handleDeleteEvent(event)}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {tab === "events" && editing && (
          <section className="admin-panel">
            <form onSubmit={handleSaveEvent}>
              <div className="admin-panel-head">
                <div>
                  <h1>{editing.originalSlug ? "Edit event" : "New event"}</h1>
                  <p>
                    {editing.originalSlug
                      ? "Update the details below and save. Changes go live immediately."
                      : "Fill in the event details. Only the name and slug are required."}
                  </p>
                </div>
                <div className="admin-editor-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setEditing(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-lime btn-sm" disabled={saving}>
                    <Save size={15} />
                    {saving ? "Saving..." : editing.originalSlug ? "Save event" : "Create event"}
                  </button>
                </div>
              </div>

              <div className="admin-grid">
                <div className="admin-field">
                  <label htmlFor="ev-name">Event name</label>
                  <input
                    id="ev-name"
                    type="text"
                    value={editing.data.name}
                    onChange={(e) => {
                      const value = e.target.value;
                      setEditing((prev) => {
                        if (!prev) return prev;
                        const nextSlug =
                          prev.originalSlug === null && !slugTouched ? slugify(value) : prev.data.slug;
                        return { ...prev, data: { ...prev.data, name: value, slug: nextSlug } };
                      });
                    }}
                    placeholder="e.g. Robotics Sprint"
                    required
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="ev-slug">URL slug</label>
                  <input
                    id="ev-slug"
                    type="text"
                    value={editing.data.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      updateEventField("slug", e.target.value);
                    }}
                    placeholder="robotics-sprint"
                  />
                  <small>
                    Page address: /events/{slugify(editing.data.slug || editing.data.name) || "slug"}
                  </small>
                </div>

                <div className="admin-field">
                  <label htmlFor="ev-category">Category</label>
                  <select
                    id="ev-category"
                    value={editing.data.category}
                    onChange={(e) => updateEventField("category", e.target.value as CategoryId)}
                  >
                    {categoryOptions.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-field">
                  <label htmlFor="ev-accent">Card accent</label>
                  <select
                    id="ev-accent"
                    value={editing.data.accent}
                    onChange={(e) => updateEventField("accent", e.target.value as Accent)}
                  >
                    {accentOptions.map((accent) => (
                      <option key={accent.value} value={accent.value}>
                        {accent.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-field">
                  <label htmlFor="ev-featured">Flagship event</label>
                  <label className="admin-check">
                    <input
                      id="ev-featured"
                      type="checkbox"
                      checked={Boolean(editing.data.featured)}
                      onChange={(e) => updateEventField("featured", e.target.checked)}
                    />
                    <span>Show the Flagship badge on this event</span>
                  </label>
                </div>

                <div className="admin-field full">
                  <label htmlFor="ev-tagline">Tagline</label>
                  <input
                    id="ev-tagline"
                    type="text"
                    value={editing.data.tagline}
                    onChange={(e) => updateEventField("tagline", e.target.value)}
                    placeholder="One line that sums up the event"
                  />
                </div>

                <div className="admin-field full">
                  <label htmlFor="ev-description">Description</label>
                  <textarea
                    id="ev-description"
                    rows={4}
                    value={editing.data.description}
                    onChange={(e) => updateEventField("description", e.target.value)}
                    placeholder="What happens in this event?"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="ev-date">Date</label>
                  <input
                    id="ev-date"
                    type="text"
                    value={editing.data.date}
                    onChange={(e) => updateEventField("date", e.target.value)}
                    placeholder="12 Feb 2027"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="ev-day">Day</label>
                  <input
                    id="ev-day"
                    type="text"
                    value={editing.data.day}
                    onChange={(e) => updateEventField("day", e.target.value)}
                    placeholder="Day 1"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="ev-time">Time</label>
                  <input
                    id="ev-time"
                    type="text"
                    value={editing.data.time}
                    onChange={(e) => updateEventField("time", e.target.value)}
                    placeholder="10:00 AM to 2:00 PM"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="ev-venue">Venue</label>
                  <input
                    id="ev-venue"
                    type="text"
                    value={editing.data.venue}
                    onChange={(e) => updateEventField("venue", e.target.value)}
                    placeholder="Main Auditorium"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="ev-team">Team size</label>
                  <input
                    id="ev-team"
                    type="text"
                    value={editing.data.teamSize}
                    onChange={(e) => updateEventField("teamSize", e.target.value)}
                    placeholder="Solo or 2-4 members"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="ev-fee">Entry fee</label>
                  <input
                    id="ev-fee"
                    type="text"
                    value={editing.data.fee}
                    onChange={(e) => updateEventField("fee", e.target.value)}
                    placeholder="Free or ₹99"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="ev-prize">Prize label</label>
                  <input
                    id="ev-prize"
                    type="text"
                    value={editing.data.prize}
                    onChange={(e) => updateEventField("prize", e.target.value)}
                    placeholder="₹10,000"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="ev-prize-value">Prize value (number, for totals)</label>
                  <input
                    id="ev-prize-value"
                    type="number"
                    min={0}
                    value={editing.data.prizeValue}
                    onChange={(e) => updateEventField("prizeValue", Number(e.target.value))}
                  />
                  <small>Used to calculate the total prize pool.</small>
                </div>

                <div className="admin-field">
                  <label htmlFor="ev-deadline">Registration deadline</label>
                  <input
                    id="ev-deadline"
                    type="text"
                    value={editing.data.deadline}
                    onChange={(e) => updateEventField("deadline", e.target.value)}
                    placeholder="10 Feb 2027, 11:59 PM"
                  />
                </div>

                <div className="admin-field full">
                  <label htmlFor="ev-rules">Rules (one per line)</label>
                  <textarea
                    id="ev-rules"
                    rows={6}
                    value={editing.rulesText}
                    onChange={(e) =>
                      setEditing((prev) => (prev ? { ...prev, rulesText: e.target.value } : prev))
                    }
                    placeholder={"Teams of 2 to 4 students.\nBring your own laptop."}
                  />
                </div>

                <div className="admin-field full">
                  <label htmlFor="ev-judging">Judging criteria (one per line)</label>
                  <textarea
                    id="ev-judging"
                    rows={4}
                    value={editing.judgingText}
                    onChange={(e) =>
                      setEditing((prev) => (prev ? { ...prev, judgingText: e.target.value } : prev))
                    }
                    placeholder={"Working demo: 40%\nOriginality: 30%"}
                  />
                </div>
              </div>

              <div className="admin-editor-foot">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setEditing(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-lime btn-sm" disabled={saving}>
                  <Save size={15} />
                  {saving ? "Saving..." : editing.originalSlug ? "Save event" : "Create event"}
                </button>
              </div>
            </form>
          </section>
        )}

        {tab === "winners" && !editingWinner && (
          <section className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h1>Wall of fame</h1>
                <p>
                  These are the winner tiles shown in the &quot;Winners from 2K26&quot;
                  section on the home page. Add, edit or remove entries.
                </p>
              </div>
              <button type="button" className="btn btn-lime btn-sm" onClick={startNewWinner}>
                <Plus size={15} />
                Add winner
              </button>
            </div>

            <div className="admin-event-list">
              {winners.length === 0 && (
                <div className="admin-empty">
                  No winners yet. Click <b>Add winner</b> to create the first tile.
                </div>
              )}
              {winners.map((winner, index) => (
                <article className="admin-event-row" key={`${winner.title}-${index}`}>
                  <span className="admin-event-index">{String(index + 1).padStart(2, "0")}</span>
                  <div className="admin-event-main">
                    <div className="admin-event-title">
                      <h2>{winner.title}</h2>
                      <span className="admin-pill muted">{winner.edition}</span>
                    </div>
                    <p className="admin-event-meta">
                      {winner.winner} / {winner.stat || "No stat"}
                    </p>
                  </div>
                  <div className="admin-event-actions">
                    <button
                      type="button"
                      className="admin-icon-btn"
                      onClick={() => startEditWinner(winner, index)}
                    >
                      <Pencil size={14} /> Edit
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn danger"
                      onClick={() => handleDeleteWinner(index)}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {tab === "winners" && editingWinner && (
          <section className="admin-panel">
            <form onSubmit={handleSaveWinner}>
              <div className="admin-panel-head">
                <div>
                  <h1>{editingWinner.index === null ? "Add winner" : "Edit winner"}</h1>
                  <p>
                    This fills one tile in the Wall of Fame section. Keep the note
                    short, one or two lines works best.
                  </p>
                </div>
                <div className="admin-editor-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setEditingWinner(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-lime btn-sm" disabled={saving}>
                    <Save size={15} />
                    {saving ? "Saving..." : editingWinner.index === null ? "Add winner" : "Save winner"}
                  </button>
                </div>
              </div>

              <div className="admin-grid">
                <div className="admin-field">
                  <label htmlFor="win-title">Event title</label>
                  <input
                    id="win-title"
                    type="text"
                    value={editingWinner.data.title}
                    onChange={(e) => updateWinnerField("title", e.target.value)}
                    placeholder="e.g. Hackathon"
                    required
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="win-winner">Winner name or team</label>
                  <input
                    id="win-winner"
                    type="text"
                    value={editingWinner.data.winner}
                    onChange={(e) => updateWinnerField("winner", e.target.value)}
                    placeholder="e.g. Team Null Pointer"
                    required
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="win-edition">Edition</label>
                  <input
                    id="win-edition"
                    type="text"
                    value={editingWinner.data.edition}
                    onChange={(e) => updateWinnerField("edition", e.target.value)}
                    placeholder="2K26"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="win-stat">Stat / badge</label>
                  <input
                    id="win-stat"
                    type="text"
                    value={editingWinner.data.stat}
                    onChange={(e) => updateWinnerField("stat", e.target.value)}
                    placeholder="e.g. 1st of 42 teams"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="win-accent">Tile colour</label>
                  <select
                    id="win-accent"
                    value={editingWinner.data.accent}
                    onChange={(e) => updateWinnerField("accent", e.target.value as Accent)}
                  >
                    {accentOptions.map((accent) => (
                      <option key={accent.value} value={accent.value}>
                        {accent.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-field full">
                  <label htmlFor="win-note">Short note</label>
                  <textarea
                    id="win-note"
                    rows={3}
                    value={editingWinner.data.note}
                    onChange={(e) => updateWinnerField("note", e.target.value)}
                    placeholder="One or two lines about what they won or built."
                  />
                </div>
              </div>

              <div className="admin-editor-foot">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setEditingWinner(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-lime btn-sm" disabled={saving}>
                  <Save size={15} />
                  {saving ? "Saving..." : editingWinner.index === null ? "Add winner" : "Save winner"}
                </button>
              </div>
            </form>
          </section>
        )}

        {tab === "team" && !editingMember && (
          <section className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h1>Core team</h1>
                <p>
                  These are the people shown in the &quot;Who is running the fest&quot;
                  section on the home page. Add, edit or remove members.
                </p>
              </div>
              <button type="button" className="btn btn-lime btn-sm" onClick={startNewMember}>
                <Plus size={15} />
                Add member
              </button>
            </div>

            <div className="admin-event-list">
              {team.length === 0 && (
                <div className="admin-empty">
                  No core team members yet. Click <b>Add member</b> to add the first
                  person.
                </div>
              )}
              {team.map((member, index) => (
                <article className="admin-event-row" key={`${member.name}-${index}`}>
                  <span className="admin-event-index">{String(index + 1).padStart(2, "0")}</span>
                  <div className="admin-event-main">
                    <div className="admin-event-title">
                      <h2>{member.name}</h2>
                      <span className="admin-pill muted">{member.role}</span>
                    </div>
                    <p className="admin-event-meta">
                      {member.year || "No year"} / {member.focus || "No note"}
                    </p>
                  </div>
                  <div className="admin-event-actions">
                    <button
                      type="button"
                      className="admin-icon-btn"
                      onClick={() => startEditMember(member, index)}
                    >
                      <Pencil size={14} /> Edit
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn danger"
                      onClick={() => handleDeleteMember(index)}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {tab === "team" && editingMember && (
          <section className="admin-panel">
            <form onSubmit={handleSaveMember}>
              <div className="admin-panel-head">
                <div>
                  <h1>{editingMember.index === null ? "Add team member" : "Edit team member"}</h1>
                  <p>
                    This fills one card in the Core Team section. Initials are
                    generated from the name automatically.
                  </p>
                </div>
                <div className="admin-editor-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setEditingMember(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-lime btn-sm" disabled={saving}>
                    <Save size={15} />
                    {saving
                      ? "Saving..."
                      : editingMember.index === null
                        ? "Add member"
                        : "Save member"}
                  </button>
                </div>
              </div>

              <div className="admin-grid">
                <div className="admin-field">
                  <label htmlFor="tm-name">Full name</label>
                  <input
                    id="tm-name"
                    type="text"
                    value={editingMember.data.name}
                    onChange={(e) => updateMemberField("name", e.target.value)}
                    placeholder="e.g. Aarav Reddy"
                    required
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="tm-role">Role</label>
                  <input
                    id="tm-role"
                    type="text"
                    value={editingMember.data.role}
                    onChange={(e) => updateMemberField("role", e.target.value)}
                    placeholder="e.g. Overall Coordinator"
                    required
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="tm-year">Year / branch</label>
                  <input
                    id="tm-year"
                    type="text"
                    value={editingMember.data.year}
                    onChange={(e) => updateMemberField("year", e.target.value)}
                    placeholder="e.g. Final year, CSE"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="tm-accent">Avatar colour</label>
                  <select
                    id="tm-accent"
                    value={editingMember.data.accent}
                    onChange={(e) => updateMemberField("accent", e.target.value as Accent)}
                  >
                    {accentOptions.map((accent) => (
                      <option key={accent.value} value={accent.value}>
                        {accent.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-field full">
                  <label htmlFor="tm-focus">What they handle</label>
                  <textarea
                    id="tm-focus"
                    rows={3}
                    value={editingMember.data.focus}
                    onChange={(e) => updateMemberField("focus", e.target.value)}
                    placeholder="One line about their work on the fest."
                  />
                </div>
              </div>

              <div className="admin-editor-foot">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setEditingMember(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-lime btn-sm" disabled={saving}>
                  <Save size={15} />
                  {saving
                    ? "Saving..."
                    : editingMember.index === null
                      ? "Add member"
                      : "Save member"}
                </button>
              </div>
            </form>
          </section>
        )}
      </div>
    </div>
  );
}
