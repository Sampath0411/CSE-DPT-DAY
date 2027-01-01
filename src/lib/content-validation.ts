import {
  normalizeContent,
  type SiteContent,
} from "@/lib/content";

export const MAX_CONTENT_BYTES = 1_000_000;
const MAX_EVENTS = 200;
const MAX_WINNERS = 100;
const MAX_TEAM = 100;
const MAX_DAYS = 20;
const MAX_ITEMS_PER_DAY = 100;
const MAX_FAQS = 100;
const MAX_SPONSORS = 80;
const MAX_ARENAS = 40;

export type ContentValidation =
  | { ok: true; content: SiteContent }
  | { ok: false; error: string };

const MAX_RULES_PER_EVENT = 50;
const MAX_JUDGING_PER_EVENT = 50;
const MAX_ABOUT_PARAGRAPHS = 30;

function tooLong(value: string, max: number, label: string): string | null {
  return value.length > max ? `${label} is too long (maximum ${max} characters).` : null;
}

function firstTooLong(checks: [string, number, string][]): string | null {
  for (const [value, max, label] of checks) {
    const error = tooLong(value, max, label);
    if (error) return error;
  }
  return null;
}

/** Per-field length caps so a compromised staff session cannot store huge blobs. */
function checkTextLimits(content: SiteContent): string | null {
  const siteError = firstTooLong([
    [content.site.name, 80, "Site name"],
    [content.site.shortName, 80, "Short name"],
    [content.site.department, 120, "Department"],
    [content.site.college, 160, "College"],
    [content.site.city, 80, "City"],
    [content.site.tagline, 200, "Tagline"],
    [content.site.heroLine1, 200, "Hero line 1"],
    [content.site.heroConnector, 80, "Hero connector"],
    [content.site.heroLine2, 200, "Hero line 2"],
    [content.site.heroCopy, 2000, "Hero copy"],
    [content.site.dates, 120, "Dates"],
    [content.site.datesShort, 80, "Short dates"],
    [content.site.year, 16, "Year"],
    [content.site.venue, 200, "Venue"],
    [content.site.email, 254, "Email"],
    [content.site.instagram, 100, "Instagram"],
    [content.site.hashtag, 80, "Hashtag"],
    [content.site.startISO, 64, "Start date/time"],
    [content.site.deadline, 80, "Deadline"],
    [content.site.description, 1000, "Meta description"],
    [content.site.announcementText, 500, "Announcement text"],
    [content.site.announcementHref, 500, "Announcement link"],
  ]);
  if (siteError) return siteError;

  for (const event of content.events) {
    if (event.rules.length > MAX_RULES_PER_EVENT) {
      return `Event "${event.name}" has too many rules (maximum ${MAX_RULES_PER_EVENT}).`;
    }
    if (event.judging.length > MAX_JUDGING_PER_EVENT) {
      return `Event "${event.name}" has too many judging criteria (maximum ${MAX_JUDGING_PER_EVENT}).`;
    }
    const eventError = firstTooLong([
      [event.name, 120, `Event name`],
      [event.tagline, 300, `"${event.name}" tagline`],
      [event.description, 4000, `"${event.name}" description`],
      [event.date, 120, `"${event.name}" date`],
      [event.day, 80, `"${event.name}" day`],
      [event.time, 160, `"${event.name}" time`],
      [event.venue, 200, `"${event.name}" venue`],
      [event.teamSize, 80, `"${event.name}" team size`],
      [event.fee, 80, `"${event.name}" fee`],
      [event.prize, 80, `"${event.name}" prize`],
      [event.deadline, 120, `"${event.name}" deadline`],
    ]);
    if (eventError) return eventError;
    for (const rule of event.rules) {
      if (rule.length > 1000) return `A rule in "${event.name}" is too long (maximum 1000 characters).`;
    }
    for (const criterion of event.judging) {
      if (criterion.length > 500) {
        return `A judging criterion in "${event.name}" is too long (maximum 500 characters).`;
      }
    }
  }

  for (const winner of content.winners) {
    const winnerError = firstTooLong([
      [winner.edition, 40, "Wall of Fame edition"],
      [winner.title, 160, "Wall of Fame title"],
      [winner.winner, 160, "Wall of Fame winner"],
      [winner.note, 1000, "Wall of Fame note"],
      [winner.stat, 120, "Wall of Fame stat"],
    ]);
    if (winnerError) return winnerError;
  }

  for (const member of content.team) {
    const memberError = firstTooLong([
      [member.name, 120, "Team member name"],
      [member.role, 120, "Team member role"],
      [member.year, 120, "Team member year"],
      [member.focus, 1000, "Team member focus"],
    ]);
    if (memberError) return memberError;
  }

  for (const day of content.schedule) {
    const dayError = firstTooLong([
      [day.label, 120, "Schedule day label"],
      [day.date, 120, "Schedule day date"],
      [day.theme, 500, "Schedule day theme"],
    ]);
    if (dayError) return dayError;
    for (const item of day.items) {
      const itemError = firstTooLong([
        [item.time, 60, "Schedule item time"],
        [item.title, 200, "Schedule item title"],
        [item.venue, 200, "Schedule item venue"],
        [item.tag, 80, "Schedule item tag"],
        [item.eventSlug ?? "", 80, "Schedule item event slug"],
      ]);
      if (itemError) return itemError;
    }
  }

  for (const faq of content.faqs) {
    if (faq.q.length > 500) return "An FAQ question is too long (maximum 500 characters).";
    if (faq.a.length > 5000) return "An FAQ answer is too long (maximum 5000 characters).";
  }

  for (const sponsor of content.sponsors) {
    if (sponsor.length > 120) return "A sponsor name is too long (maximum 120 characters).";
  }
  for (const arena of content.arenas) {
    if (arena.length > 120) return "An arena name is too long (maximum 120 characters).";
  }

  if (content.copy.aboutBody.length > MAX_ABOUT_PARAGRAPHS) {
    return `Keep the About section to ${MAX_ABOUT_PARAGRAPHS} paragraphs or fewer.`;
  }
  const copyError = firstTooLong([
    [content.copy.aboutTitle, 200, "About heading"],
    [content.copy.lineupTitle, 300, "Lineup heading"],
    [content.copy.lineupCopy, 2000, "Lineup copy"],
    [content.copy.scheduleTitle, 300, "Schedule heading"],
    [content.copy.scheduleCopy, 2000, "Schedule copy"],
    [content.copy.faqTitle, 300, "FAQ heading"],
    [content.copy.faqCopy, 2000, "FAQ copy"],
  ]);
  if (copyError) return copyError;
  for (const paragraph of content.copy.aboutBody) {
    if (paragraph.length > 5000) {
      return "An About paragraph is too long (maximum 5000 characters).";
    }
  }

  const certError = firstTooLong([
    [content.certificate.title, 200, "Certificate title"],
    [content.certificate.subtitle, 300, "Certificate subtitle"],
    [content.certificate.body, 3000, "Certificate body"],
    [content.certificate.signatory1Name, 160, "First signatory name"],
    [content.certificate.signatory1Role, 200, "First signatory role"],
    [content.certificate.signatory2Name, 160, "Second signatory name"],
    [content.certificate.signatory2Role, 200, "Second signatory role"],
    [content.certificate.footerNote, 300, "Certificate footer note"],
  ]);
  if (certError) return certError;

  return null;
}

/** Validates a content payload from the admin panel and returns normalized content. */
export function validateContentPayload(body: unknown): ContentValidation {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Invalid content payload." };
  }
  const payload = body as Record<string, unknown>;
  if (
    !payload.site ||
    typeof payload.site !== "object" ||
    Array.isArray(payload.site) ||
    !Array.isArray(payload.events) ||
    !Array.isArray(payload.winners) ||
    !Array.isArray(payload.team)
  ) {
    return { ok: false, error: "Payload must include site, events, winners and team." };
  }
  if (
    payload.events.length > MAX_EVENTS ||
    payload.winners.length > MAX_WINNERS ||
    payload.team.length > MAX_TEAM
  ) {
    return { ok: false, error: "Too many entries in one section." };
  }

  const content = normalizeContent(body);

  if (!content.site.name.trim()) {
    return { ok: false, error: "Site name cannot be empty." };
  }
  if (!content.site.heroLine1.trim() || !content.site.heroLine2.trim()) {
    return { ok: false, error: "Hero title line 1 and line 2 cannot be empty." };
  }
  if (content.site.announcementEnabled && !content.site.announcementText.trim()) {
    return { ok: false, error: "Write the announcement text before turning the banner on." };
  }

  const seen = new Set<string>();
  for (const event of content.events) {
    if (!event.name.trim()) {
      return { ok: false, error: "Every event needs a name." };
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(event.slug)) {
      return {
        ok: false,
        error: `Event "${event.name}" has an invalid slug. Use lowercase letters, numbers and hyphens only.`,
      };
    }
    if (seen.has(event.slug)) {
      return { ok: false, error: `Two events share the slug "${event.slug}". Make slugs unique.` };
    }
    seen.add(event.slug);
    if (event.capacity < 0 || event.capacity > 100_000) {
      return { ok: false, error: `Capacity for "${event.name}" must be between 0 and 100000.` };
    }
    if (event.teamMax < 1 || event.teamMax > 50) {
      return { ok: false, error: `Team size for "${event.name}" must be between 1 and 50.` };
    }
  }

  for (const winner of content.winners) {
    if (!winner.title.trim() || !winner.winner.trim()) {
      return {
        ok: false,
        error: "Every wall of fame entry needs an event title and a winner name.",
      };
    }
  }

  for (const member of content.team) {
    if (!member.name.trim() || !member.role.trim()) {
      return { ok: false, error: "Every core team member needs a name and a role." };
    }
  }

  if (content.schedule.length > MAX_DAYS) {
    return { ok: false, error: `Keep the schedule to ${MAX_DAYS} days or fewer.` };
  }
  const dayIds = new Set<string>();
  for (const day of content.schedule) {
    if (!day.label.trim()) return { ok: false, error: "Every schedule day needs a label." };
    if (!/^[a-z0-9-]+$/.test(day.id)) {
      return { ok: false, error: `Schedule day "${day.label}" needs an id using lowercase letters, numbers or hyphens.` };
    }
    if (dayIds.has(day.id)) {
      return { ok: false, error: `Two schedule days share the id "${day.id}".` };
    }
    dayIds.add(day.id);
    if (day.items.length > MAX_ITEMS_PER_DAY) {
      return { ok: false, error: `Schedule day "${day.label}" has too many items.` };
    }
    for (const item of day.items) {
      if (!item.time.trim() || !item.title.trim()) {
        return { ok: false, error: `Every schedule item on "${day.label}" needs a time and a title.` };
      }
    }
  }

  if (content.faqs.length > MAX_FAQS) {
    return { ok: false, error: `Keep the FAQ to ${MAX_FAQS} questions or fewer.` };
  }
  for (const faq of content.faqs) {
    if (!faq.q.trim() || !faq.a.trim()) {
      return { ok: false, error: "Every FAQ entry needs a question and an answer." };
    }
  }

  if (content.sponsors.length > MAX_SPONSORS) {
    return { ok: false, error: `Keep sponsors to ${MAX_SPONSORS} or fewer.` };
  }
  if (content.arenas.length > MAX_ARENAS) {
    return { ok: false, error: `Keep arenas to ${MAX_ARENAS} or fewer.` };
  }
  if (!content.copy.aboutTitle.trim()) {
    return { ok: false, error: "The About heading cannot be empty." };
  }
  if (content.copy.aboutBody.length === 0) {
    return { ok: false, error: "Add at least one paragraph to the About section." };
  }
  if (!content.copy.faqTitle.trim()) {
    return { ok: false, error: "The FAQ heading cannot be empty." };
  }
  if (!content.certificate.title.trim()) {
    return { ok: false, error: "The certificate title cannot be empty." };
  }
  if (!content.certificate.body.trim()) {
    return { ok: false, error: "The certificate body text cannot be empty." };
  }

  const maxLenError = checkTextLimits(content);
  if (maxLenError) return { ok: false, error: maxLenError };

  const href = content.site.announcementHref.trim();
  if (
    href &&
    !(
      (href.startsWith("/") && !href.startsWith("//")) ||
      href.startsWith("https://") ||
      href.startsWith("http://") ||
      href.startsWith("mailto:") ||
      href.startsWith("#")
    )
  ) {
    return {
      ok: false,
      error: "Banner link must start with /, https://, http://, mailto: or #.",
    };
  }

  return { ok: true, content };
}
