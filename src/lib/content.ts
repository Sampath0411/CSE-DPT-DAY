import fs from "node:fs";
import path from "node:path";
import {
  defaultEvents,
  defaultSite,
  defaultTeam,
  defaultWinners,
  type Accent,
  type CategoryId,
  type FestEvent,
  type SiteSettings,
  type TeamMember,
  type Winner,
} from "@/data/site";

export interface SiteContent {
  site: SiteSettings;
  events: FestEvent[];
  winners: Winner[];
  team: TeamMember[];
}

const dataDir = path.join(process.cwd(), "data");
const dataFile = path.join(dataDir, "content.json");

const categoryIds: CategoryId[] = [
  "technical",
  "film",
  "digital",
  "esports",
  "sports",
  "cultural",
];
const accents: Accent[] = ["lime", "coral", "sky", "cream"];

function asString(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function asAccent(value: unknown, fallback: Accent = "lime"): Accent {
  return accents.includes(value as Accent) ? (value as Accent) : fallback;
}

export function normalizeEvent(raw: Partial<FestEvent>): FestEvent {
  const category = categoryIds.includes(raw.category as CategoryId)
    ? (raw.category as CategoryId)
    : "technical";
  const prizeValue = Number(raw.prizeValue);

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
    teamSize: asString(raw.teamSize),
    fee: asString(raw.fee),
    prize: asString(raw.prize),
    prizeValue: Number.isFinite(prizeValue) ? prizeValue : 0,
    deadline: asString(raw.deadline),
    rules: Array.isArray(raw.rules) ? raw.rules.map((r) => String(r)) : [],
    judging: Array.isArray(raw.judging) ? raw.judging.map((r) => String(r)) : [],
  };
}

export function normalizeWinner(raw: Partial<Winner>): Winner {
  return {
    edition: asString(raw.edition, "2K26"),
    title: asString(raw.title),
    winner: asString(raw.winner),
    note: asString(raw.note),
    stat: asString(raw.stat),
    accent: asAccent(raw.accent, "lime"),
  };
}

export function normalizeTeamMember(raw: Partial<TeamMember>): TeamMember {
  return {
    name: asString(raw.name),
    role: asString(raw.role),
    year: asString(raw.year),
    focus: asString(raw.focus),
    accent: asAccent(raw.accent, "lime"),
  };
}

export function normalizeContent(raw: unknown): SiteContent {
  const source = (raw ?? {}) as {
    site?: Partial<SiteSettings>;
    events?: unknown;
    winners?: unknown;
    team?: unknown;
  };
  const site: SiteSettings = { ...defaultSite };
  if (source.site && typeof source.site === "object") {
    for (const key of Object.keys(defaultSite) as (keyof SiteSettings)[]) {
      const value = source.site[key];
      if (typeof value === "string") site[key] = value;
    }
  }
  const events = Array.isArray(source.events)
    ? source.events.map((item) => normalizeEvent((item ?? {}) as Partial<FestEvent>))
    : defaultEvents;
  const winners = Array.isArray(source.winners)
    ? source.winners.map((item) => normalizeWinner((item ?? {}) as Partial<Winner>))
    : defaultWinners;
  const team = Array.isArray(source.team)
    ? source.team.map((item) => normalizeTeamMember((item ?? {}) as Partial<TeamMember>))
    : defaultTeam;
  return { site, events, winners, team };
}

function defaultContent(): SiteContent {
  return {
    site: { ...defaultSite },
    events: defaultEvents,
    winners: defaultWinners,
    team: defaultTeam,
  };
}

export function getContent(): SiteContent {
  if (!fs.existsSync(dataFile)) {
    const fallback = defaultContent();
    try {
      saveContent(fallback);
    } catch {
      // read-only filesystem: fall back to the in-memory defaults
    }
    return fallback;
  }

  try {
    const raw = fs.readFileSync(dataFile, "utf8").replace(/^\uFEFF/, "");
    return normalizeContent(JSON.parse(raw));
  } catch {
    // File exists but is unreadable or invalid JSON. Serve defaults without
    // overwriting it, so a typo or BOM can be fixed by hand instead of losing data.
    return defaultContent();
  }
}

export function saveContent(content: SiteContent) {
  fs.mkdirSync(dataDir, { recursive: true });
  const tmp = `${dataFile}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(content, null, 2), "utf8");
  fs.renameSync(tmp, dataFile);
}
