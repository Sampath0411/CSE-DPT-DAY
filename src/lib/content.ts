import seedContent from "../../data/content.json";
import {
  defaultArenas,
  defaultCertificate,
  defaultControls,
  defaultCopy,
  defaultEvents,
  defaultFaqs,
  defaultSchedule,
  defaultSite,
  defaultSponsors,
  defaultTeam,
  defaultWinners,
  inferTeamMax,
  type Accent,
  type CategoryId,
  type CertificateSettings,
  type Faq,
  type FestEvent,
  type ScheduleDay,
  type ScheduleItem,
  type SectionCopy,
  type SiteContent,
  type SiteControls,
  type SiteSettings,
  type TeamMember,
  type Winner,
} from "@/data/site";
import { getSupabase } from "@/lib/supabase";

export type { SiteContent } from "@/data/site";

const CONTENT_KEY = "content";

const categoryIds: CategoryId[] = [
  "technical",
  "film",
  "digital",
  "esports",
  "sports",
  "cultural",
];
const accents: Accent[] = ["coral", "sky", "cream"];

function asString(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function asAccent(value: unknown, fallback: Accent = "coral"): Accent {
  return accents.includes(value as Accent) ? (value as Accent) : fallback;
}

function asStringList(value: unknown, fallback: string[], max = 200): string[] {
  if (!Array.isArray(value)) return [...fallback];
  return value
    .slice(0, max)
    .map((item) => String(item ?? "").trim())
    .filter(Boolean);
}

function clampInt(value: unknown, fallback: number, min: number, max: number) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

export function normalizeEvent(raw: Partial<FestEvent>): FestEvent {
  const category = categoryIds.includes(raw.category as CategoryId)
    ? (raw.category as CategoryId)
    : "technical";
  const prizeValue = Number(raw.prizeValue);
  const teamSize = asString(raw.teamSize);

  return {
    slug: asString(raw.slug),
    name: asString(raw.name),
    category,
    accent: asAccent(raw.accent),
    featured: Boolean(raw.featured),
    tagline: asString(raw.tagline),
    description: asString(raw.description),
    date: asString(raw.date),
    day: asString(raw.day),
    time: asString(raw.time),
    venue: asString(raw.venue),
    teamSize,
    fee: asString(raw.fee),
    prize: asString(raw.prize),
    prizeValue: Number.isFinite(prizeValue) ? Math.max(0, prizeValue) : 0,
    deadline: asString(raw.deadline),
    rules: Array.isArray(raw.rules) ? raw.rules.map((r) => String(r)) : [],
    judging: Array.isArray(raw.judging) ? raw.judging.map((r) => String(r)) : [],
    registrationOpen: raw.registrationOpen !== false,
    capacity: clampInt(raw.capacity, 0, 0, 100000),
    teamMax: clampInt(raw.teamMax, inferTeamMax(teamSize), 1, 50),
  };
}

export function normalizeWinner(raw: Partial<Winner>): Winner {
  return {
    edition: asString(raw.edition, "2K26"),
    title: asString(raw.title),
    winner: asString(raw.winner),
    note: asString(raw.note),
    stat: asString(raw.stat),
    accent: asAccent(raw.accent, "coral"),
  };
}

export function normalizeTeamMember(raw: Partial<TeamMember>): TeamMember {
  return {
    name: asString(raw.name),
    role: asString(raw.role),
    year: asString(raw.year),
    focus: asString(raw.focus),
    accent: asAccent(raw.accent, "coral"),
  };
}

function normalizeScheduleItem(raw: Partial<ScheduleItem>): ScheduleItem {
  const item: ScheduleItem = {
    time: asString(raw.time),
    title: asString(raw.title),
    venue: asString(raw.venue),
    tag: asString(raw.tag),
  };
  if (typeof raw.eventSlug === "string" && raw.eventSlug.trim()) {
    item.eventSlug = raw.eventSlug.trim();
  }
  if (raw.highlight) item.highlight = true;
  return item;
}

export function normalizeScheduleDay(raw: Partial<ScheduleDay>): ScheduleDay {
  return {
    id: asString(raw.id),
    label: asString(raw.label),
    date: asString(raw.date),
    theme: asString(raw.theme),
    items: Array.isArray(raw.items)
      ? raw.items.map((item) => normalizeScheduleItem((item ?? {}) as Partial<ScheduleItem>))
      : [],
  };
}

export function normalizeFaq(raw: Partial<Faq>): Faq {
  return { q: asString(raw.q), a: asString(raw.a) };
}

export function normalizeContent(raw: unknown): SiteContent {
  const source = (raw ?? {}) as Partial<Record<keyof SiteContent, unknown>>;

  const site: SiteSettings = { ...defaultSite };
  if (source.site && typeof source.site === "object" && !Array.isArray(source.site)) {
    for (const key of Object.keys(defaultSite) as (keyof SiteSettings)[]) {
      const value = (source.site as Record<string, unknown>)[key];
      if (typeof value === typeof defaultSite[key]) {
        // @ts-expect-error every key is validated against the default's type
        site[key] = value;
      }
    }
  }

  const rawCopy =
    source.copy && typeof source.copy === "object" && !Array.isArray(source.copy)
      ? (source.copy as Partial<SectionCopy>)
      : {};
  const copy: SectionCopy = {
    aboutTitle: asString(rawCopy.aboutTitle, defaultCopy.aboutTitle),
    aboutBody: Array.isArray(rawCopy.aboutBody)
      ? rawCopy.aboutBody.map((p) => String(p)).filter((p) => p.trim().length > 0)
      : [...defaultCopy.aboutBody],
    lineupTitle: asString(rawCopy.lineupTitle, defaultCopy.lineupTitle),
    lineupCopy: asString(rawCopy.lineupCopy, defaultCopy.lineupCopy),
    scheduleTitle: asString(rawCopy.scheduleTitle, defaultCopy.scheduleTitle),
    scheduleCopy: asString(rawCopy.scheduleCopy, defaultCopy.scheduleCopy),
    faqTitle: asString(rawCopy.faqTitle, defaultCopy.faqTitle),
    faqCopy: asString(rawCopy.faqCopy, defaultCopy.faqCopy),
  };

  const rawCertificate =
    source.certificate &&
    typeof source.certificate === "object" &&
    !Array.isArray(source.certificate)
      ? (source.certificate as Partial<CertificateSettings>)
      : {};
  const certificate: CertificateSettings = {
    title: asString(rawCertificate.title, defaultCertificate.title),
    subtitle: asString(rawCertificate.subtitle, defaultCertificate.subtitle),
    body: asString(rawCertificate.body, defaultCertificate.body),
    signatory1Name: asString(rawCertificate.signatory1Name, defaultCertificate.signatory1Name),
    signatory1Role: asString(rawCertificate.signatory1Role, defaultCertificate.signatory1Role),
    signatory2Name: asString(rawCertificate.signatory2Name, defaultCertificate.signatory2Name),
    signatory2Role: asString(rawCertificate.signatory2Role, defaultCertificate.signatory2Role),
    footerNote: asString(rawCertificate.footerNote, defaultCertificate.footerNote),
  };

  const rawControls =
    source.controls && typeof source.controls === "object" && !Array.isArray(source.controls)
      ? (source.controls as Partial<SiteControls>)
      : {};
  const controls: SiteControls = {
    maintenanceMode:
      typeof rawControls.maintenanceMode === "boolean"
        ? rawControls.maintenanceMode
        : defaultControls.maintenanceMode,
    registrationsPaused:
      typeof rawControls.registrationsPaused === "boolean"
        ? rawControls.registrationsPaused
        : defaultControls.registrationsPaused,
    showCounts:
      typeof rawControls.showCounts === "boolean"
        ? rawControls.showCounts
        : defaultControls.showCounts,
    certificatesReleased:
      typeof rawControls.certificatesReleased === "boolean"
        ? rawControls.certificatesReleased
        : defaultControls.certificatesReleased,
    liveNoticeEnabled:
      typeof rawControls.liveNoticeEnabled === "boolean"
        ? rawControls.liveNoticeEnabled
        : defaultControls.liveNoticeEnabled,
    liveNoticeText: asString(rawControls.liveNoticeText, defaultControls.liveNoticeText).slice(0, 500),
    liveNoticeUpdatedAt: asString(
      rawControls.liveNoticeUpdatedAt,
      defaultControls.liveNoticeUpdatedAt,
    ),
  };

  return {
    site,
    events: Array.isArray(source.events)
      ? source.events.map((item) => normalizeEvent((item ?? {}) as Partial<FestEvent>))
      : defaultEvents.map((item) => ({ ...item })),
    winners: Array.isArray(source.winners)
      ? source.winners.map((item) => normalizeWinner((item ?? {}) as Partial<Winner>))
      : defaultWinners.map((item) => ({ ...item })),
    team: Array.isArray(source.team)
      ? source.team.map((item) => normalizeTeamMember((item ?? {}) as Partial<TeamMember>))
      : defaultTeam.map((item) => ({ ...item })),
    schedule: Array.isArray(source.schedule)
      ? source.schedule.map((day) => normalizeScheduleDay((day ?? {}) as Partial<ScheduleDay>))
      : defaultSchedule.map((day) => ({ ...day, items: day.items.map((i) => ({ ...i })) })),
    faqs: Array.isArray(source.faqs)
      ? source.faqs.map((item) => normalizeFaq((item ?? {}) as Partial<Faq>))
      : defaultFaqs.map((item) => ({ ...item })),
    sponsors: asStringList(source.sponsors, defaultSponsors, 80),
    arenas: asStringList(source.arenas, defaultArenas, 40),
    copy,
    certificate,
    controls,
  };
}

/** Bundled defaults, used when Supabase is unreachable or not configured yet. */
export function defaultContent(): SiteContent {
  return normalizeContent({
    ...normalizeContent(seedContent),
    schedule: defaultSchedule,
    faqs: defaultFaqs,
    sponsors: defaultSponsors,
    arenas: defaultArenas,
    copy: defaultCopy,
    certificate: defaultCertificate,
    controls: defaultControls,
  });
}

/** Public read: falls back to bundled defaults if Supabase is unavailable. */
export async function getContent(): Promise<SiteContent> {
  const supabase = getSupabase();
  if (!supabase) return defaultContent();

  try {
    const { data, error } = await supabase
      .from("content")
      .select("data")
      .eq("key", CONTENT_KEY)
      .maybeSingle();
    if (error || !data || typeof data.data !== "object" || data.data === null) {
      if (error) console.error("content read failed:", error.message);
      return defaultContent();
    }
    return normalizeContent(data.data);
  } catch (error) {
    console.error("content read failed:", error);
    return defaultContent();
  }
}

/** Admin read: throws instead of silently serving defaults. */
export async function getContentStrict(): Promise<SiteContent> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured on this server.");
  const { data, error } = await supabase
    .from("content")
    .select("data")
    .eq("key", CONTENT_KEY)
    .maybeSingle();
  if (error) throw new Error(`Could not load content: ${error.message}`);
  if (!data) return defaultContent();
  return normalizeContent(data.data);
}

export async function saveContent(content: SiteContent): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured on this server.");
  const { error } = await supabase.from("content").upsert(
    { key: CONTENT_KEY, data: content, updated_at: new Date().toISOString() },
    { onConflict: "key" },
  );
  if (error) throw new Error(`Could not save content: ${error.message}`);
}
