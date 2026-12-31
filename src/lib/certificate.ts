import type { SiteContent } from "@/data/site";
import type { Registration } from "@/lib/registrations";
import { fillTemplate } from "@/lib/template";

/** Fills the stored certificate body with this participant's details. */
export function certificateBodyText(content: SiteContent, registration: Registration) {
  const event = content.events.find((item) => item.slug === registration.eventSlug);
  return fillTemplate(content.certificate.body, {
    name: registration.fullName,
    event: event?.name ?? registration.eventSlug,
    eventDate: event?.date ?? "",
    eventDay: event?.day ?? "",
    venue: event?.venue ?? content.site.venue,
    fest: content.site.name,
    dates: content.site.dates,
    department: content.site.department,
    college: content.site.college,
    city: content.site.city,
    year: registration.year,
    regNumber: registration.regNumber,
    teamName: registration.teamName,
    passCode: registration.passCode,
  });
}
