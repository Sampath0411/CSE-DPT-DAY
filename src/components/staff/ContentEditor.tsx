"use client";

import { useState, type FormEvent } from "react";
import {
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import {
  categories,
  slugify,
  type Accent,
  type CategoryId,
  type CertificateSettings,
  type Faq,
  type FestEvent,
  type ScheduleDay,
  type SectionCopy,
  type SiteContent,
  type SiteSettings,
  type TeamMember,
  type Winner,
} from "@/data/site";

export type ContentTab =
  | "site"
  | "events"
  | "schedule"
  | "winners"
  | "team"
  | "faq"
  | "extras"
  | "certificate";

interface TabProps {
  content: SiteContent;
  saving: boolean;
  onSave: (next: SiteContent, message: string) => Promise<boolean>;
  onError: (text: string) => void;
}

const accentOptions: { value: Accent; label: string }[] = [
  { value: "coral", label: "Coral" },
  { value: "sky", label: "Sky" },
  { value: "cream", label: "Cream" },
];

const categoryOptions = categories.filter(
  (c): c is { id: CategoryId; label: string } => c.id !== "all",
);

function toLines(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/* ------------------------------------------------------------------ */
/* Site and banner                                                     */
/* ------------------------------------------------------------------ */

const siteFields: {
  key: keyof SiteSettings;
  label: string;
  hint?: string;
  textarea?: boolean;
  full?: boolean;
}[] = [
  { key: "name", label: "Site name", hint: "Shown in the navbar, footer, passes and page titles." },
  { key: "shortName", label: "Short name", hint: "Used in tight spaces such as pass images." },
  { key: "tagline", label: "Tagline", hint: "Browser title and brand subtitle." },
  { key: "heroLine1", label: "Hero title: first line", hint: "Big headline, top line. Longer lines shrink to fit." },
  { key: "heroConnector", label: "Hero title: connector", hint: "Small word between the two lines." },
  { key: "heroLine2", label: "Hero title: last line", hint: "Big headline, bottom line. Longer lines shrink to fit." },
  { key: "deadline", label: "Registration deadline", hint: "Keep it short, e.g. 08 Feb 2027. Used on the hero stamp, footer and events list." },
  { key: "dates", label: "Dates label", hint: "Example: 12-13 Feb 2027" },
  { key: "datesShort", label: "Short dates", hint: "Example: 12-13.02.27" },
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

function SiteTab({ content, saving, onSave, onError }: TabProps) {
  const [site, setSite] = useState<SiteSettings>({ ...content.site });

  function update<K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) {
    setSite((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    onError("");
    if (!site.name.trim()) return onError("Site name cannot be empty.");
    if (!site.heroLine1.trim() || !site.heroLine2.trim()) {
      return onError("Hero title line 1 and line 2 cannot be empty.");
    }
    if (site.announcementEnabled && !site.announcementText.trim()) {
      return onError("Write the announcement text before turning the banner on.");
    }
    const href = site.announcementHref.trim();
    if (href && !href.startsWith("/") && !/^https?:\/\//i.test(href)) {
      return onError("Announcement link must start with / or https://.");
    }
    await onSave(
      { ...content, site: { ...site, announcementHref: href } },
      "Site settings saved. Refresh the public site to see them.",
    );
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h1>Site and banner</h1>
          <p>
            Edit the big headline on the home page (&quot;{site.heroLine1}{" "}
            {site.heroConnector} {site.heroLine2}&quot;), the brand name, dates, contact
            details and the announcement banner shown at the top of every public page.
          </p>
        </div>
        <button type="button" className="btn btn-coral btn-sm" onClick={() => void handleSave()} disabled={saving}>
          <Save size={15} />
          {saving ? "Saving..." : "Save site settings"}
        </button>
      </div>

      <div className="admin-hero-preview" aria-label="Hero title preview">
        <span>{site.heroLine1 || "FIRST LINE"}</span>
        <em>{site.heroConnector || "of"}</em>
        <span>{site.heroLine2 || "LAST LINE"}</span>
      </div>

      <div className="staff-subhead">
        <h2>Announcement banner</h2>
        <p>
          Shown as a coral strip above the navigation on the public site. Turn it off and
          the strip disappears.
        </p>
      </div>
      <div className="admin-grid staff-block-gap">
        <div className="admin-field">
          <label>Banner state</label>
          <label className="admin-check">
            <input
              type="checkbox"
              checked={site.announcementEnabled}
              onChange={(e) => update("announcementEnabled", e.target.checked)}
            />
            <span>Show the announcement banner on the public site</span>
          </label>
        </div>
        <div className="admin-field">
          <label htmlFor="site-announcementHref">Banner link (optional)</label>
          <input
            id="site-announcementHref"
            type="text"
            value={site.announcementHref}
            onChange={(e) => update("announcementHref", e.target.value)}
            placeholder="/register or https://instagram.com/..."
          />
          <small>Internal links start with /. External links open in a new tab.</small>
        </div>
        <div className="admin-field full">
          <label htmlFor="site-announcementText">Banner text</label>
          <input
            id="site-announcementText"
            type="text"
            value={site.announcementText}
            onChange={(e) => update("announcementText", e.target.value)}
            placeholder="e.g. Hackathon seats are filling fast. Register before 8 Feb."
          />
          {site.announcementEnabled && site.announcementText.trim() && (
            <div className="announcement-preview" aria-label="Banner preview">
              <span>{site.announcementText}</span>
            </div>
          )}
        </div>
      </div>

      <div className="staff-subhead">
        <h2>Site details and hero</h2>
        <p>These fields feed the navbar, hero, footer, pass pages and browser metadata.</p>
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
                value={site[field.key] as string}
                onChange={(e) => update(field.key, e.target.value as never)}
              />
            ) : (
              <input
                id={`site-${field.key}`}
                type="text"
                value={site[field.key] as string}
                onChange={(e) => update(field.key, e.target.value as never)}
              />
            )}
            {field.hint && <small>{field.hint}</small>}
          </div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Events                                                              */
/* ------------------------------------------------------------------ */

interface EditingEvent {
  originalSlug: string | null;
  data: FestEvent;
  rulesText: string;
  judgingText: string;
}

function blankEvent(site: SiteSettings): FestEvent {
  return {
    slug: "",
    name: "",
    category: "technical",
    accent: "coral",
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
    registrationOpen: true,
    capacity: 0,
    teamMax: 1,
  };
}

function EventsTab({ content, saving, onSave, onError }: TabProps) {
  const [editing, setEditing] = useState<EditingEvent | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const events = content.events;

  function startNew() {
    setEditing({
      originalSlug: null,
      data: blankEvent(content.site),
      rulesText: "",
      judgingText: "",
    });
    setSlugTouched(false);
    onError("");
  }

  function startEdit(event: FestEvent) {
    setEditing({
      originalSlug: event.slug,
      data: { ...event, rules: [...event.rules], judging: [...event.judging] },
      rulesText: event.rules.join("\n"),
      judgingText: event.judging.join("\n"),
    });
    setSlugTouched(true);
    onError("");
  }

  function updateField<K extends keyof FestEvent>(key: K, value: FestEvent[K]) {
    setEditing((prev) => (prev ? { ...prev, data: { ...prev.data, [key]: value } } : prev));
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    onError("");

    const name = editing.data.name.trim();
    if (!name) return onError("Give the event a name before saving.");
    const slug = slugify(editing.data.slug.trim() || slugify(name));
    if (!slug) return onError("Add a URL slug using letters, numbers and hyphens.");
    if (events.some((item) => item.slug === slug && item.slug !== editing.originalSlug)) {
      return onError(`Another event already uses the slug "${slug}".`);
    }

    const capacity = Math.max(0, Math.floor(Number(editing.data.capacity) || 0));
    const teamMax = Math.min(50, Math.max(1, Math.floor(Number(editing.data.teamMax) || 1)));

    const nextEvent: FestEvent = {
      ...editing.data,
      name,
      slug,
      tagline: editing.data.tagline.trim(),
      description: editing.data.description.trim(),
      prizeValue: Number.isFinite(Number(editing.data.prizeValue))
        ? Math.max(0, Math.floor(Number(editing.data.prizeValue)))
        : 0,
      teamMax,
      capacity,
      rules: toLines(editing.rulesText),
      judging: toLines(editing.judgingText),
    };

    const nextEvents = editing.originalSlug
      ? events.map((item) => (item.slug === editing.originalSlug ? nextEvent : item))
      : [...events, nextEvent];

    const ok = await onSave(
      { ...content, events: nextEvents },
      editing.originalSlug ? "Event updated." : "Event created.",
    );
    if (ok) setEditing(null);
  }

  async function handleDelete(event: FestEvent) {
    const confirmed = window.confirm(
      `Delete "${event.name}"? Its page at /events/${event.slug} will stop working. Existing registrations for it stay in the registrations desk.`,
    );
    if (!confirmed) return;
    onError("");
    const nextEvents = events.filter((item) => item.slug !== event.slug);
    await onSave({ ...content, events: nextEvents }, `Deleted "${event.name}".`);
    if (editing?.originalSlug === event.slug) setEditing(null);
  }

  if (editing) {
    return (
      <section className="admin-panel">
        <form onSubmit={handleSave}>
          <div className="admin-panel-head">
            <div>
              <h1>{editing.originalSlug ? "Edit event" : "New event"}</h1>
              <p>
                {editing.originalSlug
                  ? "Update the details below and save. Changes go live immediately."
                  : "Fill in the event details. Only the name is required; the slug is generated from it."}
              </p>
            </div>
            <div className="admin-editor-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-coral btn-sm" disabled={saving}>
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
                  updateField("slug", e.target.value);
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
                onChange={(e) => updateField("category", e.target.value as CategoryId)}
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
                onChange={(e) => updateField("accent", e.target.value as Accent)}
              >
                {accentOptions.map((accent) => (
                  <option key={accent.value} value={accent.value}>
                    {accent.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="admin-field">
              <label>Registration state</label>
              <label className="admin-check">
                <input
                  id="ev-open"
                  type="checkbox"
                  checked={editing.data.registrationOpen}
                  onChange={(e) => updateField("registrationOpen", e.target.checked)}
                />
                <span>Accepting new registrations for this event</span>
              </label>
            </div>

            <div className="admin-field">
              <label htmlFor="ev-capacity">Seat capacity</label>
              <input
                id="ev-capacity"
                type="number"
                min={0}
                max={100000}
                value={editing.data.capacity}
                onChange={(e) => updateField("capacity", Number(e.target.value))}
              />
              <small>0 means unlimited seats. Otherwise the event shows seats left and closes automatically when full.</small>
            </div>

            <div className="admin-field">
              <label htmlFor="ev-team-max">Maximum team size</label>
              <input
                id="ev-team-max"
                type="number"
                min={1}
                max={50}
                value={editing.data.teamMax}
                onChange={(e) => updateField("teamMax", Number(e.target.value))}
              />
              <small>1 means an individual event. Above 1, students must give a team name and can add up to {Math.max(0, (Number(editing.data.teamMax) || 1) - 1)} teammate{Math.max(0, (Number(editing.data.teamMax) || 1) - 1) === 1 ? "" : "s"}.</small>
            </div>

            <div className="admin-field">
              <label>Card badge</label>
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={Boolean(editing.data.featured)}
                  onChange={(e) => updateField("featured", e.target.checked)}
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
                onChange={(e) => updateField("tagline", e.target.value)}
                placeholder="One line that sums up the event"
              />
            </div>

            <div className="admin-field full">
              <label htmlFor="ev-description">Description</label>
              <textarea
                id="ev-description"
                rows={4}
                value={editing.data.description}
                onChange={(e) => updateField("description", e.target.value)}
                placeholder="What happens in this event?"
              />
            </div>

            <div className="admin-field">
              <label htmlFor="ev-date">Date</label>
              <input
                id="ev-date"
                type="text"
                value={editing.data.date}
                onChange={(e) => updateField("date", e.target.value)}
                placeholder="12 Feb 2027"
              />
            </div>

            <div className="admin-field">
              <label htmlFor="ev-day">Day</label>
              <input
                id="ev-day"
                type="text"
                value={editing.data.day}
                onChange={(e) => updateField("day", e.target.value)}
                placeholder="Day 1"
              />
            </div>

            <div className="admin-field">
              <label htmlFor="ev-time">Time</label>
              <input
                id="ev-time"
                type="text"
                value={editing.data.time}
                onChange={(e) => updateField("time", e.target.value)}
                placeholder="10:00 AM to 2:00 PM"
              />
            </div>

            <div className="admin-field">
              <label htmlFor="ev-venue">Venue</label>
              <input
                id="ev-venue"
                type="text"
                value={editing.data.venue}
                onChange={(e) => updateField("venue", e.target.value)}
                placeholder="Main Auditorium"
              />
            </div>

            <div className="admin-field">
              <label htmlFor="ev-team">Team size label</label>
              <input
                id="ev-team"
                type="text"
                value={editing.data.teamSize}
                onChange={(e) => updateField("teamSize", e.target.value)}
                placeholder="Solo or 2-4 members"
              />
              <small>Shown on cards and event pages, e.g. &quot;2-4 members&quot; or &quot;Solo&quot;.</small>
            </div>

            <div className="admin-field">
              <label htmlFor="ev-fee">Entry fee</label>
              <input
                id="ev-fee"
                type="text"
                value={editing.data.fee}
                onChange={(e) => updateField("fee", e.target.value)}
                placeholder="Free or ₹99"
              />
            </div>

            <div className="admin-field">
              <label htmlFor="ev-prize">Prize label</label>
              <input
                id="ev-prize"
                type="text"
                value={editing.data.prize}
                onChange={(e) => updateField("prize", e.target.value)}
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
                onChange={(e) => updateField("prizeValue", Number(e.target.value))}
              />
              <small>Used to calculate the total prize pool.</small>
            </div>

            <div className="admin-field">
              <label htmlFor="ev-deadline">Registration deadline</label>
              <input
                id="ev-deadline"
                type="text"
                value={editing.data.deadline}
                onChange={(e) => updateField("deadline", e.target.value)}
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
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-coral btn-sm" disabled={saving}>
              <Save size={15} />
              {saving ? "Saving..." : editing.originalSlug ? "Save event" : "Create event"}
            </button>
          </div>
        </form>
      </section>
    );
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h1>Events</h1>
          <p>
            Create a new event or edit an existing one. Saved events appear on the home
            page, the events page, the register picker and get their own page at{" "}
            <code>/events/&lt;slug&gt;</code>. Open or close each event, cap seats and set
            the maximum team size here.
          </p>
        </div>
        <button type="button" className="btn btn-coral btn-sm" onClick={startNew}>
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
                <span className={`admin-pill ${event.registrationOpen ? "" : "muted"}`}>
                  {event.registrationOpen ? "Registrations open" : "Registrations closed"}
                </span>
                <span className="admin-pill muted">
                  {categories.find((c) => c.id === event.category)?.label ?? event.category}
                </span>
              </div>
              <p className="admin-event-meta">
                /events/{event.slug} / {event.date || "No date"} / {event.teamMax > 1 ? `Team up to ${event.teamMax}` : "Individual"} /{" "}
                {event.capacity > 0 ? `${event.capacity} seats` : "Unlimited seats"}
              </p>
            </div>
            <div className="admin-event-actions">
              <button type="button" className="admin-icon-btn" onClick={() => startEdit(event)}>
                <Pencil size={14} /> Edit
              </button>
              <button
                type="button"
                className="admin-icon-btn danger"
                onClick={() => void handleDelete(event)}
              >
                <Trash2 size={14} /> Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Schedule                                                            */
/* ------------------------------------------------------------------ */

function ScheduleTab({ content, saving, onSave, onError }: TabProps) {
  const [days, setDays] = useState<ScheduleDay[]>(() =>
    content.schedule.map((day) => ({ ...day, items: day.items.map((item) => ({ ...item })) })),
  );

  function updateDay(index: number, patch: Partial<ScheduleDay>) {
    setDays((prev) => prev.map((day, i) => (i === index ? { ...day, ...patch } : day)));
  }

  function updateItem(dayIndex: number, itemIndex: number, patch: Partial<ScheduleDay["items"][number]>) {
    setDays((prev) =>
      prev.map((day, i) =>
        i === dayIndex
          ? {
              ...day,
              items: day.items.map((item, j) => (j === itemIndex ? { ...item, ...patch } : item)),
            }
          : day,
      ),
    );
  }

  function addItem(dayIndex: number) {
    setDays((prev) =>
      prev.map((day, i) =>
        i === dayIndex
          ? {
              ...day,
              items: [
                ...day.items,
                { time: "", title: "", venue: "", tag: "Event" },
              ],
            }
          : day,
      ),
    );
  }

  function removeItem(dayIndex: number, itemIndex: number) {
    setDays((prev) =>
      prev.map((day, i) =>
        i === dayIndex ? { ...day, items: day.items.filter((_, j) => j !== itemIndex) } : day,
      ),
    );
  }

  function moveItem(dayIndex: number, itemIndex: number, direction: -1 | 1) {
    setDays((prev) =>
      prev.map((day, i) => {
        if (i !== dayIndex) return day;
        const target = itemIndex + direction;
        if (target < 0 || target >= day.items.length) return day;
        const items = [...day.items];
        [items[itemIndex], items[target]] = [items[target], items[itemIndex]];
        return { ...day, items };
      }),
    );
  }

  function addDay() {
    setDays((prev) => {
      let n = prev.length + 1;
      while (prev.some((day) => day.id === `day-${n}`)) n += 1;
      return [
        ...prev,
        { id: `day-${n}`, label: `Day ${prev.length + 1}`, date: "", theme: "", items: [] },
      ];
    });
  }

  function removeDay(index: number) {
    const day = days[index];
    if (!day) return;
    if (!window.confirm(`Remove ${day.label || "this day"} and all its schedule items?`)) return;
    setDays((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSave() {
    onError("");
    const ids = new Set<string>();
    for (const day of days) {
      if (!day.label.trim()) return onError("Every schedule day needs a label.");
      if (!/^[a-z0-9-]+$/.test(day.id.trim())) {
        return onError(`Schedule day "${day.label}" needs an id using lowercase letters, numbers or hyphens.`);
      }
      if (ids.has(day.id.trim())) return onError(`Two schedule days share the id "${day.id}".`);
      ids.add(day.id.trim());
      for (const item of day.items) {
        if (!item.time.trim() || !item.title.trim()) {
          return onError(`Every schedule item on "${day.label}" needs a time and a title.`);
        }
      }
    }
    const cleaned = days.map((day) => ({
      ...day,
      id: day.id.trim(),
      label: day.label.trim(),
      items: day.items.map((item) => {
        const next: ScheduleDay["items"][number] = {
          time: item.time.trim(),
          title: item.title.trim(),
          venue: item.venue.trim(),
          tag: item.tag.trim(),
        };
        if (item.eventSlug?.trim()) next.eventSlug = item.eventSlug.trim();
        if (item.highlight) next.highlight = true;
        return next;
      }),
    }));
    await onSave({ ...content, schedule: cleaned }, "Schedule saved.");
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h1>Schedule</h1>
          <p>
            The tabs in the Schedule section on the home page come from these days. Add
            items hour by hour, link an item to an event page, and mark highlights such as
            the opening ceremony.
          </p>
        </div>
        <div className="admin-editor-actions">
          <button type="button" className="admin-icon-btn" onClick={addDay}>
            <Plus size={14} /> Add day
          </button>
          <button type="button" className="btn btn-coral btn-sm" onClick={() => void handleSave()} disabled={saving}>
            <Save size={15} />
            {saving ? "Saving..." : "Save schedule"}
          </button>
        </div>
      </div>

      {days.length === 0 && (
        <div className="admin-empty">
          No schedule days yet. Click <b>Add day</b> to start building the timetable.
        </div>
      )}

      <div className="staff-day-list">
        {days.map((day, dayIndex) => (
          <section className="staff-day" key={`${day.id}-${dayIndex}`}>
            <div className="staff-day-head">
              <div className="admin-grid staff-day-fields">
                <div className="admin-field">
                  <label htmlFor={`day-id-${dayIndex}`}>Day id</label>
                  <input
                    id={`day-id-${dayIndex}`}
                    type="text"
                    value={day.id}
                    onChange={(e) => updateDay(dayIndex, { id: e.target.value })}
                    placeholder="day-1"
                  />
                </div>
                <div className="admin-field">
                  <label htmlFor={`day-label-${dayIndex}`}>Tab label</label>
                  <input
                    id={`day-label-${dayIndex}`}
                    type="text"
                    value={day.label}
                    onChange={(e) => updateDay(dayIndex, { label: e.target.value })}
                    placeholder="Day 1"
                  />
                </div>
                <div className="admin-field">
                  <label htmlFor={`day-date-${dayIndex}`}>Date</label>
                  <input
                    id={`day-date-${dayIndex}`}
                    type="text"
                    value={day.date}
                    onChange={(e) => updateDay(dayIndex, { date: e.target.value })}
                    placeholder="12 Feb 2027"
                  />
                </div>
                <div className="admin-field">
                  <label htmlFor={`day-theme-${dayIndex}`}>Day theme line</label>
                  <input
                    id={`day-theme-${dayIndex}`}
                    type="text"
                    value={day.theme}
                    onChange={(e) => updateDay(dayIndex, { theme: e.target.value })}
                    placeholder="Inauguration, hackathon kickoff and prelims"
                  />
                </div>
              </div>
              <button
                type="button"
                className="admin-icon-btn danger"
                onClick={() => removeDay(dayIndex)}
              >
                <Trash2 size={14} /> Remove day
              </button>
            </div>

            <div className="staff-schedule-items">
              {day.items.map((item, itemIndex) => (
                <div className="staff-schedule-item" key={itemIndex}>
                  <div className="staff-item-move">
                    <button
                      type="button"
                      className="admin-icon-btn"
                      onClick={() => moveItem(dayIndex, itemIndex, -1)}
                      disabled={itemIndex === 0}
                      aria-label={`Move ${item.title || "item"} up`}
                    >
                      <ChevronUp size={14} />
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn"
                      onClick={() => moveItem(dayIndex, itemIndex, 1)}
                      disabled={itemIndex === day.items.length - 1}
                      aria-label={`Move ${item.title || "item"} down`}
                    >
                      <ChevronDown size={14} />
                    </button>
                  </div>
                  <div className="admin-grid staff-item-grid">
                    <div className="admin-field">
                      <label>Time</label>
                      <input
                        type="text"
                        value={item.time}
                        onChange={(e) => updateItem(dayIndex, itemIndex, { time: e.target.value })}
                        placeholder="09:00 AM"
                      />
                    </div>
                    <div className="admin-field">
                      <label>Title</label>
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => updateItem(dayIndex, itemIndex, { title: e.target.value })}
                        placeholder="Opening ceremony"
                      />
                    </div>
                    <div className="admin-field">
                      <label>Venue</label>
                      <input
                        type="text"
                        value={item.venue}
                        onChange={(e) => updateItem(dayIndex, itemIndex, { venue: e.target.value })}
                        placeholder="Main Auditorium"
                      />
                    </div>
                    <div className="admin-field">
                      <label>Tag</label>
                      <input
                        type="text"
                        value={item.tag}
                        onChange={(e) => updateItem(dayIndex, itemIndex, { tag: e.target.value })}
                        placeholder="Ceremony / Event / Break"
                      />
                    </div>
                    <div className="admin-field">
                      <label>Link to event (optional)</label>
                      <select
                        value={item.eventSlug ?? ""}
                        onChange={(e) =>
                          updateItem(dayIndex, itemIndex, {
                            eventSlug: e.target.value || undefined,
                          })
                        }
                      >
                        <option value="">No event link</option>
                        {content.events.map((event) => (
                          <option key={event.slug} value={event.slug}>
                            {event.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="admin-field">
                      <label>Highlight</label>
                      <label className="admin-check">
                        <input
                          type="checkbox"
                          checked={Boolean(item.highlight)}
                          onChange={(e) =>
                            updateItem(dayIndex, itemIndex, {
                              highlight: e.target.checked ? true : undefined,
                            })
                          }
                        />
                        <span>Highlight this item</span>
                      </label>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="admin-icon-btn danger staff-item-remove"
                    onClick={() => removeItem(dayIndex, itemIndex)}
                  >
                    <Trash2 size={14} /> Remove
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="admin-icon-btn"
                onClick={() => addItem(dayIndex)}
              >
                <Plus size={14} /> Add item to {day.label || "day"}
              </button>
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Wall of Fame                                                        */
/* ------------------------------------------------------------------ */

function blankWinner(): Winner {
  return { edition: "2K26", title: "", winner: "", note: "", stat: "", accent: "coral" };
}

function WinnersTab({ content, saving, onSave, onError }: TabProps) {
  const [editing, setEditing] = useState<{ index: number | null; data: Winner } | null>(null);
  const winners = content.winners;

  function update<K extends keyof Winner>(key: K, value: Winner[K]) {
    setEditing((prev) => (prev ? { ...prev, data: { ...prev.data, [key]: value } } : prev));
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    onError("");
    const data: Winner = {
      ...editing.data,
      edition: editing.data.edition.trim() || "Previous",
      title: editing.data.title.trim(),
      winner: editing.data.winner.trim(),
      note: editing.data.note.trim(),
      stat: editing.data.stat.trim(),
    };
    if (!data.title || !data.winner) {
      return onError("A wall of fame entry needs an event title and a winner name.");
    }
    const nextWinners =
      editing.index === null
        ? [...winners, data]
        : winners.map((item, i) => (i === editing.index ? data : item));
    const ok = await onSave(
      { ...content, winners: nextWinners },
      editing.index === null ? "Winner added." : "Winner updated.",
    );
    if (ok) setEditing(null);
  }

  async function handleDelete(index: number) {
    const target = winners[index];
    if (!target) return;
    if (!window.confirm(`Remove "${target.winner}" (${target.title}) from the wall of fame?`)) return;
    onError("");
    await onSave(
      { ...content, winners: winners.filter((_, i) => i !== index) },
      "Winner removed.",
    );
    if (editing?.index === index) setEditing(null);
  }

  if (editing) {
    return (
      <section className="admin-panel">
        <form onSubmit={handleSave}>
          <div className="admin-panel-head">
            <div>
              <h1>{editing.index === null ? "Add winner" : "Edit winner"}</h1>
              <p>
                This fills one tile in the Wall of Fame section. Keep the note short, one
                or two lines works best.
              </p>
            </div>
            <div className="admin-editor-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-coral btn-sm" disabled={saving}>
                <Save size={15} />
                {saving ? "Saving..." : editing.index === null ? "Add winner" : "Save winner"}
              </button>
            </div>
          </div>

          <div className="admin-grid">
            <div className="admin-field">
              <label htmlFor="win-title">Event title</label>
              <input
                id="win-title"
                type="text"
                value={editing.data.title}
                onChange={(e) => update("title", e.target.value)}
                placeholder="e.g. Hackathon"
                required
              />
            </div>
            <div className="admin-field">
              <label htmlFor="win-winner">Winner name or team</label>
              <input
                id="win-winner"
                type="text"
                value={editing.data.winner}
                onChange={(e) => update("winner", e.target.value)}
                placeholder="e.g. Team Null Pointer"
                required
              />
            </div>
            <div className="admin-field">
              <label htmlFor="win-edition">Edition</label>
              <input
                id="win-edition"
                type="text"
                value={editing.data.edition}
                onChange={(e) => update("edition", e.target.value)}
                placeholder="2K26"
              />
            </div>
            <div className="admin-field">
              <label htmlFor="win-stat">Stat / badge</label>
              <input
                id="win-stat"
                type="text"
                value={editing.data.stat}
                onChange={(e) => update("stat", e.target.value)}
                placeholder="e.g. 1st of 42 teams"
              />
            </div>
            <div className="admin-field">
              <label htmlFor="win-accent">Tile colour</label>
              <select
                id="win-accent"
                value={editing.data.accent}
                onChange={(e) => update("accent", e.target.value as Accent)}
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
                value={editing.data.note}
                onChange={(e) => update("note", e.target.value)}
                placeholder="One or two lines about what they won or built."
              />
            </div>
          </div>

          <div className="admin-editor-foot">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-coral btn-sm" disabled={saving}>
              <Save size={15} />
              {saving ? "Saving..." : editing.index === null ? "Add winner" : "Save winner"}
            </button>
          </div>
        </form>
      </section>
    );
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h1>Wall of fame</h1>
          <p>
            These are the winner tiles shown in the Wall of Fame section on the home page.
            Add, edit or remove entries.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-coral btn-sm"
          onClick={() => {
            setEditing({ index: null, data: blankWinner() });
            onError("");
          }}
        >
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
                onClick={() => {
                  setEditing({ index, data: { ...winner } });
                  onError("");
                }}
              >
                <Pencil size={14} /> Edit
              </button>
              <button
                type="button"
                className="admin-icon-btn danger"
                onClick={() => void handleDelete(index)}
              >
                <Trash2 size={14} /> Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Core team                                                           */
/* ------------------------------------------------------------------ */

function blankMember(): TeamMember {
  return { name: "", role: "", year: "", focus: "", accent: "coral" };
}

function TeamTab({ content, saving, onSave, onError }: TabProps) {
  const [editing, setEditing] = useState<{ index: number | null; data: TeamMember } | null>(null);
  const team = content.team;

  function update<K extends keyof TeamMember>(key: K, value: TeamMember[K]) {
    setEditing((prev) => (prev ? { ...prev, data: { ...prev.data, [key]: value } } : prev));
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    onError("");
    const data: TeamMember = {
      ...editing.data,
      name: editing.data.name.trim(),
      role: editing.data.role.trim(),
      year: editing.data.year.trim(),
      focus: editing.data.focus.trim(),
    };
    if (!data.name || !data.role) {
      return onError("A core team member needs a name and a role.");
    }
    const nextTeam =
      editing.index === null
        ? [...team, data]
        : team.map((item, i) => (i === editing.index ? data : item));
    const ok = await onSave(
      { ...content, team: nextTeam },
      editing.index === null ? "Team member added." : "Team member updated.",
    );
    if (ok) setEditing(null);
  }

  async function handleDelete(index: number) {
    const target = team[index];
    if (!target) return;
    if (!window.confirm(`Remove ${target.name} from the core team?`)) return;
    onError("");
    await onSave(
      { ...content, team: team.filter((_, i) => i !== index) },
      "Team member removed.",
    );
    if (editing?.index === index) setEditing(null);
  }

  if (editing) {
    return (
      <section className="admin-panel">
        <form onSubmit={handleSave}>
          <div className="admin-panel-head">
            <div>
              <h1>{editing.index === null ? "Add team member" : "Edit team member"}</h1>
              <p>
                This fills one card in the Core Team section. Initials are generated from
                the name automatically.
              </p>
            </div>
            <div className="admin-editor-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-coral btn-sm" disabled={saving}>
                <Save size={15} />
                {saving ? "Saving..." : editing.index === null ? "Add member" : "Save member"}
              </button>
            </div>
          </div>

          <div className="admin-grid">
            <div className="admin-field">
              <label htmlFor="tm-name">Name</label>
              <input
                id="tm-name"
                type="text"
                value={editing.data.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="e.g. Aarav Reddy"
                required
              />
            </div>
            <div className="admin-field">
              <label htmlFor="tm-role">Role</label>
              <input
                id="tm-role"
                type="text"
                value={editing.data.role}
                onChange={(e) => update("role", e.target.value)}
                placeholder="e.g. Overall Coordinator"
                required
              />
            </div>
            <div className="admin-field">
              <label htmlFor="tm-year">Year / branch</label>
              <input
                id="tm-year"
                type="text"
                value={editing.data.year}
                onChange={(e) => update("year", e.target.value)}
                placeholder="e.g. Final year, CSE"
              />
            </div>
            <div className="admin-field">
              <label htmlFor="tm-accent">Card colour</label>
              <select
                id="tm-accent"
                value={editing.data.accent}
                onChange={(e) => update("accent", e.target.value as Accent)}
              >
                {accentOptions.map((accent) => (
                  <option key={accent.value} value={accent.value}>
                    {accent.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="admin-field full">
              <label htmlFor="tm-focus">Short note</label>
              <textarea
                id="tm-focus"
                rows={3}
                value={editing.data.focus}
                onChange={(e) => update("focus", e.target.value)}
                placeholder="What this person looks after."
              />
            </div>
          </div>

          <div className="admin-editor-foot">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-coral btn-sm" disabled={saving}>
              <Save size={15} />
              {saving ? "Saving..." : editing.index === null ? "Add member" : "Save member"}
            </button>
          </div>
        </form>
      </section>
    );
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h1>Core team</h1>
          <p>
            These are the people shown in the Core Team section on the home page. Add,
            edit or remove members.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-coral btn-sm"
          onClick={() => {
            setEditing({ index: null, data: blankMember() });
            onError("");
          }}
        >
          <Plus size={15} />
          Add member
        </button>
      </div>

      <div className="admin-event-list">
        {team.length === 0 && (
          <div className="admin-empty">
            No core team members yet. Click <b>Add member</b> to add the first person.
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
                onClick={() => {
                  setEditing({ index, data: { ...member } });
                  onError("");
                }}
              >
                <Pencil size={14} /> Edit
              </button>
              <button
                type="button"
                className="admin-icon-btn danger"
                onClick={() => void handleDelete(index)}
              >
                <Trash2 size={14} /> Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* FAQ                                                                 */
/* ------------------------------------------------------------------ */

function FaqTab({ content, saving, onSave, onError }: TabProps) {
  const [faqs, setFaqs] = useState<Faq[]>(() => content.faqs.map((item) => ({ ...item })));

  function update(index: number, patch: Partial<Faq>) {
    setFaqs((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function add() {
    setFaqs((prev) => [...prev, { q: "", a: "" }]);
  }

  function remove(index: number) {
    if (!window.confirm("Remove this question from the FAQ?")) return;
    setFaqs((prev) => prev.filter((_, i) => i !== index));
  }

  function move(index: number, direction: -1 | 1) {
    setFaqs((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function handleSave() {
    onError("");
    const cleaned = faqs.map((item) => ({ q: item.q.trim(), a: item.a.trim() }));
    if (cleaned.some((item) => !item.q || !item.a)) {
      return onError("Every FAQ entry needs a question and an answer.");
    }
    await onSave({ ...content, faqs: cleaned }, "FAQ saved.");
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h1>FAQ</h1>
          <p>
            Questions and answers shown in the FAQ section on the home page. The heading
            and intro paragraph are edited in Sponsors &amp; copy.
          </p>
        </div>
        <div className="admin-editor-actions">
          <button type="button" className="admin-icon-btn" onClick={add}>
            <Plus size={14} /> Add question
          </button>
          <button type="button" className="btn btn-coral btn-sm" onClick={() => void handleSave()} disabled={saving}>
            <Save size={15} />
            {saving ? "Saving..." : "Save FAQ"}
          </button>
        </div>
      </div>

      {faqs.length === 0 && (
        <div className="admin-empty">No FAQ entries yet. Click Add question to write the first one.</div>
      )}

      <div className="staff-faq-list">
        {faqs.map((item, index) => (
          <div className="staff-faq-row" key={index}>
            <div className="staff-faq-head">
              <span className="admin-event-index">Q{String(index + 1).padStart(2, "0")}</span>
              <div className="staff-item-move">
                <button
                  type="button"
                  className="admin-icon-btn"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  aria-label="Move question up"
                >
                  <ChevronUp size={14} />
                </button>
                <button
                  type="button"
                  className="admin-icon-btn"
                  onClick={() => move(index, 1)}
                  disabled={index === faqs.length - 1}
                  aria-label="Move question down"
                >
                  <ChevronDown size={14} />
                </button>
                <button type="button" className="admin-icon-btn danger" onClick={() => remove(index)}>
                  <Trash2 size={14} /> Remove
                </button>
              </div>
            </div>
            <div className="admin-grid">
              <div className="admin-field full">
                <label htmlFor={`faq-q-${index}`}>Question</label>
                <input
                  id={`faq-q-${index}`}
                  type="text"
                  value={item.q}
                  onChange={(e) => update(index, { q: e.target.value })}
                  placeholder="e.g. Can I register for more than one event?"
                />
              </div>
              <div className="admin-field full">
                <label htmlFor={`faq-a-${index}`}>Answer</label>
                <textarea
                  id={`faq-a-${index}`}
                  rows={3}
                  value={item.a}
                  onChange={(e) => update(index, { a: e.target.value })}
                  placeholder="Keep it clear and short."
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Sponsors, arenas and section copy                                   */
/* ------------------------------------------------------------------ */

function ExtrasTab({ content, saving, onSave, onError }: TabProps) {
  const [sponsorsText, setSponsorsText] = useState(content.sponsors.join("\n"));
  const [arenasText, setArenasText] = useState(content.arenas.join("\n"));
  const [copy, setCopy] = useState<SectionCopy>({
    ...content.copy,
    aboutBody: [...content.copy.aboutBody],
  });

  function updateCopy<K extends keyof SectionCopy>(key: K, value: SectionCopy[K]) {
    setCopy((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    onError("");
    if (!copy.aboutTitle.trim()) return onError("The About heading cannot be empty.");
    if (!copy.faqTitle.trim()) return onError("The FAQ heading cannot be empty.");
    const aboutBody = toLines(copy.aboutBody.join("\n"));
    if (aboutBody.length === 0) return onError("Add at least one paragraph to the About section.");
    const sponsors = toLines(sponsorsText);
    const arenas = toLines(arenasText);
    if (sponsors.length > 80) return onError("Keep sponsors to 80 or fewer.");
    if (arenas.length > 40) return onError("Keep arenas to 40 or fewer.");

    await onSave(
      {
        ...content,
        sponsors,
        arenas,
        copy: {
          ...copy,
          aboutTitle: copy.aboutTitle.trim(),
          aboutBody,
          lineupTitle: copy.lineupTitle.trim(),
          lineupCopy: copy.lineupCopy.trim(),
          scheduleTitle: copy.scheduleTitle.trim(),
          scheduleCopy: copy.scheduleCopy.trim(),
          faqTitle: copy.faqTitle.trim(),
          faqCopy: copy.faqCopy.trim(),
        },
      },
      "Sponsors, arenas and section copy saved.",
    );
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h1>Sponsors, arenas and section copy</h1>
          <p>
            Edit the scrolling sponsor strip, the arena names, the numbered marquee and
            the headings and paragraphs for About, Lineup, Schedule and FAQ. Placeholders
            like{" "}
            <code>{"{events}"}</code>, <code>{"{arenas}"}</code>,{" "}
            <code>{"{department}"}</code>, <code>{"{dates}"}</code>,{" "}
            <code>{"{year}"}</code>, <code>{"{city}"}</code>, <code>{"{deadline}"}</code>{" "}
            and <code>{"{name}"}</code> are filled in automatically.
          </p>
        </div>
        <button type="button" className="btn btn-coral btn-sm" onClick={() => void handleSave()} disabled={saving}>
          <Save size={15} />
          {saving ? "Saving..." : "Save copy"}
        </button>
      </div>

      <div className="staff-subhead">
        <h2>Sponsors and arenas</h2>
        <p>One name per line. Sponsors appear in the partner strip; arenas appear in the marquee, About chips and stats.</p>
      </div>
      <div className="admin-grid staff-block-gap">
        <div className="admin-field">
          <label htmlFor="ex-sponsors">Sponsors (one per line)</label>
          <textarea
            id="ex-sponsors"
            rows={7}
            value={sponsorsText}
            onChange={(e) => setSponsorsText(e.target.value)}
            placeholder={"Sponsor name\nAnother sponsor"}
          />
        </div>
        <div className="admin-field">
          <label htmlFor="ex-arenas">Arenas (one per line)</label>
          <textarea
            id="ex-arenas"
            rows={7}
            value={arenasText}
            onChange={(e) => setArenasText(e.target.value)}
            placeholder={"Main Auditorium\nInnovation Lab"}
          />
        </div>
      </div>

      <div className="staff-subhead">
        <h2>About section</h2>
        <p>Heading and paragraphs shown in the About the fest section.</p>
      </div>
      <div className="admin-grid staff-block-gap">
        <div className="admin-field full">
          <label htmlFor="copy-aboutTitle">About heading</label>
          <input
            id="copy-aboutTitle"
            type="text"
            value={copy.aboutTitle}
            onChange={(e) => updateCopy("aboutTitle", e.target.value)}
          />
        </div>
        <div className="admin-field full">
          <label htmlFor="copy-aboutBody">About paragraphs (one per line)</label>
          <textarea
            id="copy-aboutBody"
            rows={6}
            value={copy.aboutBody.join("\n")}
            onChange={(e) =>
              setCopy((prev) => ({ ...prev, aboutBody: e.target.value.split(/\r?\n/) }))
            }
          />
        </div>
      </div>

      <div className="staff-subhead">
        <h2>Lineup section</h2>
        <p>The heading supports line breaks. Shown above the event cards on the home page.</p>
      </div>
      <div className="admin-grid staff-block-gap">
        <div className="admin-field">
          <label htmlFor="copy-lineupTitle">Lineup heading</label>
          <textarea
            id="copy-lineupTitle"
            rows={2}
            value={copy.lineupTitle}
            onChange={(e) => updateCopy("lineupTitle", e.target.value)}
          />
        </div>
        <div className="admin-field">
          <label htmlFor="copy-lineupCopy">Lineup intro</label>
          <textarea
            id="copy-lineupCopy"
            rows={4}
            value={copy.lineupCopy}
            onChange={(e) => updateCopy("lineupCopy", e.target.value)}
          />
        </div>
      </div>

      <div className="staff-subhead">
        <h2>Schedule section</h2>
        <p>The heading and the Good to know note beside the timetable.</p>
      </div>
      <div className="admin-grid staff-block-gap">
        <div className="admin-field">
          <label htmlFor="copy-scheduleTitle">Schedule heading</label>
          <input
            id="copy-scheduleTitle"
            type="text"
            value={copy.scheduleTitle}
            onChange={(e) => updateCopy("scheduleTitle", e.target.value)}
          />
        </div>
        <div className="admin-field">
          <label htmlFor="copy-scheduleCopy">Schedule note</label>
          <textarea
            id="copy-scheduleCopy"
            rows={3}
            value={copy.scheduleCopy}
            onChange={(e) => updateCopy("scheduleCopy", e.target.value)}
          />
        </div>
      </div>

      <div className="staff-subhead">
        <h2>FAQ section</h2>
        <p>The heading and intro paragraph beside the FAQ list.</p>
      </div>
      <div className="admin-grid">
        <div className="admin-field">
          <label htmlFor="copy-faqTitle">FAQ heading</label>
          <input
            id="copy-faqTitle"
            type="text"
            value={copy.faqTitle}
            onChange={(e) => updateCopy("faqTitle", e.target.value)}
          />
        </div>
        <div className="admin-field">
          <label htmlFor="copy-faqCopy">FAQ intro</label>
          <textarea
            id="copy-faqCopy"
            rows={3}
            value={copy.faqCopy}
            onChange={(e) => updateCopy("faqCopy", e.target.value)}
          />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Certificate text                                                    */
/* ------------------------------------------------------------------ */

function CertificateTab({ content, saving, onSave, onError }: TabProps) {
  const [cert, setCert] = useState<CertificateSettings>({ ...content.certificate });

  function update<K extends keyof CertificateSettings>(key: K, value: CertificateSettings[K]) {
    setCert((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    onError("");
    if (!cert.title.trim()) return onError("The certificate title cannot be empty.");
    if (!cert.body.trim()) return onError("The certificate body text cannot be empty.");
    await onSave(
      {
        ...content,
        certificate: {
          ...cert,
          title: cert.title.trim(),
          subtitle: cert.subtitle.trim(),
          body: cert.body.trim(),
          signatory1Name: cert.signatory1Name.trim(),
          signatory1Role: cert.signatory1Role.trim(),
          signatory2Name: cert.signatory2Name.trim(),
          signatory2Role: cert.signatory2Role.trim(),
          footerNote: cert.footerNote.trim(),
        },
      },
      "Certificate text saved.",
    );
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h1>Certificate text</h1>
          <p>
            This text is printed on every participation certificate, both on the student
            download page and on the staff bulk print sheet. The body can use placeholders:{" "}
            <code>{"{name}"}</code>, <code>{"{event}"}</code>,{" "}
            <code>{"{eventDate}"}</code>, <code>{"{fest}"}</code>,{" "}
            <code>{"{dates}"}</code>, <code>{"{venue}"}</code>, <code>{"{year}"}</code>,{" "}
            <code>{"{regNumber}"}</code>, <code>{"{teamName}"}</code>,{" "}
            <code>{"{passCode}"}</code>, <code>{"{department}"}</code>,{" "}
            <code>{"{college}"}</code> and <code>{"{city}"}</code>.
          </p>
        </div>
        <button type="button" className="btn btn-coral btn-sm" onClick={() => void handleSave()} disabled={saving}>
          <Save size={15} />
          {saving ? "Saving..." : "Save certificate text"}
        </button>
      </div>

      <div className="staff-panel-note" style={{ marginBottom: 18 }}>
        Student downloads are currently{" "}
        <b>
          {content.controls.certificatesReleased
            ? "released on the pass page"
            : "switched off"}
        </b>
        . {content.controls.certificatesReleased ? "Students can download now. " : "Only staff can print certificates right now. "}
        The release switch is admin-only and lives in Settings.
      </div>

      <div className="admin-grid">
        <div className="admin-field">
          <label htmlFor="cert-title">Certificate title</label>
          <input
            id="cert-title"
            type="text"
            value={cert.title}
            onChange={(e) => update("title", e.target.value)}
          />
        </div>
        <div className="admin-field">
          <label htmlFor="cert-subtitle">Line above the name</label>
          <input
            id="cert-subtitle"
            type="text"
            value={cert.subtitle}
            onChange={(e) => update("subtitle", e.target.value)}
          />
        </div>
        <div className="admin-field full">
          <label htmlFor="cert-body">Body text</label>
          <textarea
            id="cert-body"
            rows={4}
            value={cert.body}
            onChange={(e) => update("body", e.target.value)}
          />
        </div>
        <div className="admin-field">
          <label htmlFor="cert-sig1-name">First signatory name</label>
          <input
            id="cert-sig1-name"
            type="text"
            value={cert.signatory1Name}
            onChange={(e) => update("signatory1Name", e.target.value)}
          />
        </div>
        <div className="admin-field">
          <label htmlFor="cert-sig1-role">First signatory role</label>
          <input
            id="cert-sig1-role"
            type="text"
            value={cert.signatory1Role}
            onChange={(e) => update("signatory1Role", e.target.value)}
          />
        </div>
        <div className="admin-field">
          <label htmlFor="cert-sig2-name">Second signatory name</label>
          <input
            id="cert-sig2-name"
            type="text"
            value={cert.signatory2Name}
            onChange={(e) => update("signatory2Name", e.target.value)}
          />
        </div>
        <div className="admin-field">
          <label htmlFor="cert-sig2-role">Second signatory role</label>
          <input
            id="cert-sig2-role"
            type="text"
            value={cert.signatory2Role}
            onChange={(e) => update("signatory2Role", e.target.value)}
          />
        </div>
        <div className="admin-field full">
          <label htmlFor="cert-footer">Footer note</label>
          <input
            id="cert-footer"
            type="text"
            value={cert.footerNote}
            onChange={(e) => update("footerNote", e.target.value)}
          />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

export default function ContentEditor({
  tab,
  content,
  saving,
  onSave,
  onError,
}: {
  tab: ContentTab | null;
  content: SiteContent;
  saving: boolean;
  onSave: (next: SiteContent, message: string) => Promise<boolean>;
  onError: (text: string) => void;
}) {
  const props: TabProps = { content, saving, onSave, onError };
  switch (tab) {
    case "site":
      return <SiteTab {...props} />;
    case "events":
      return <EventsTab {...props} />;
    case "schedule":
      return <ScheduleTab {...props} />;
    case "winners":
      return <WinnersTab {...props} />;
    case "team":
      return <TeamTab {...props} />;
    case "faq":
      return <FaqTab {...props} />;
    case "extras":
      return <ExtrasTab {...props} />;
    case "certificate":
      return <CertificateTab {...props} />;
    default:
      return null;
  }
}
