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

  return { ok: true, content };
}
