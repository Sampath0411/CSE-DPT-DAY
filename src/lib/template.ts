import type { SiteContent } from "@/data/site";

export type CopyVars = Record<string, string | number>;

export function fillTemplate(template: string, vars: CopyVars) {
  return String(template ?? "").replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = vars[key];
    return value === undefined || value === null ? match : String(value);
  });
}

export function copyVars(content: SiteContent, extra: CopyVars = {}): CopyVars {
  const { site, events, arenas } = content;
  return {
    events: events.length,
    arenas: arenas.length,
    name: site.name,
    dates: site.dates,
    year: site.year,
    city: site.city,
    venue: site.venue,
    department: site.department,
    college: site.college,
    instagram: site.instagram,
    email: site.email,
    deadline: site.deadline,
    ...extra,
  };
}
