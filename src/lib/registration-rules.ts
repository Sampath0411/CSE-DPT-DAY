import type { FestEvent, SiteContent, SiteControls } from "@/data/site";

export const YEAR_OPTIONS = ["1st year", "2nd year", "3rd year", "4th year", "PG / other"] as const;

export interface Teammate {
  name: string;
  email: string;
}

export interface RegistrationInput {
  eventSlug: string;
  fullName: string;
  regNumber: string;
  phone: string;
  email: string;
  year: string;
  teamName?: string;
  teammates?: { name?: string; email?: string }[];
}

export interface CleanRegistration {
  eventSlug: string;
  fullName: string;
  regNumber: string;
  phone: string;
  email: string;
  year: string;
  teamName: string;
  teammates: Teammate[];
}

export type ValidationResult =
  | { ok: true; value: CleanRegistration }
  | { ok: false; errors: Record<string, string> };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;

export function normalizePhone(raw: string) {
  let digits = String(raw ?? "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

export function formatPhone(phone: string) {
  const digits = normalizePhone(phone);
  if (digits.length !== 10) return phone;
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

export function normalizeEmail(raw: string) {
  return String(raw ?? "").trim().toLowerCase();
}

export function normalizeRegNumber(raw: string) {
  return String(raw ?? "").trim().toUpperCase().replace(/\s+/g, "");
}

export function validateRegistrationInput(
  input: RegistrationInput,
  event: FestEvent | undefined,
): ValidationResult {
  const errors: Record<string, string> = {};

  if (!event) {
    return { ok: false, errors: { event: "Choose an event to register for." } };
  }

  const fullName = String(input.fullName ?? "").trim().replace(/\s+/g, " ");
  if (fullName.length < 2) {
    errors.fullName = "Enter your full name.";
  } else if (fullName.length > 80) {
    errors.fullName = "Keep your name under 80 characters.";
  } else if (!/^[\p{L}][\p{L} .'-]*$/u.test(fullName)) {
    errors.fullName = "Use letters, spaces, dots, apostrophes or hyphens only.";
  }

  const regNumber = normalizeRegNumber(String(input.regNumber ?? ""));
  if (regNumber.length < 3) {
    errors.regNumber = "Enter your college registration number.";
  } else if (!/^[A-Z0-9][A-Z0-9/_.-]{2,29}$/.test(regNumber)) {
    errors.regNumber = "Use 3 to 30 letters, numbers or / . _ - characters.";
  }

  const phone = normalizePhone(String(input.phone ?? ""));
  if (!/^[6-9]\d{9}$/.test(phone)) {
    errors.phone = "Enter a 10-digit Indian mobile number.";
  }

  const email = normalizeEmail(String(input.email ?? ""));
  if (!EMAIL_RE.test(email) || email.length > 254) {
    errors.email = "Enter a valid email address.";
  }

  const year = String(input.year ?? "").trim();
  if (!(YEAR_OPTIONS as readonly string[]).includes(year)) {
    errors.year = "Choose your year of study.";
  }

  const teamMax = Math.max(1, Number(event.teamMax) || 1);
  let teamName = "";
  let teammates: Teammate[] = [];

  if (teamMax > 1) {
    teamName = String(input.teamName ?? "").trim().replace(/\s+/g, " ");
    if (teamName.length < 2) {
      errors.teamName = "Enter a team name for this event.";
    } else if (teamName.length > 60) {
      errors.teamName = "Keep the team name under 60 characters.";
    }

    const rows = Array.isArray(input.teammates) ? input.teammates : [];
    const seen = new Set<string>();
    for (const row of rows) {
      const name = String(row?.name ?? "").trim().replace(/\s+/g, " ");
      const mateEmail = normalizeEmail(String(row?.email ?? ""));
      if (!name && !mateEmail) continue;
      if (!name) {
        errors.teammates = "Every teammate row needs a name.";
        break;
      }
      if (!EMAIL_RE.test(mateEmail)) {
        errors.teammates = `Enter a valid email for teammate ${name}.`;
        break;
      }
      if (mateEmail === email) {
        errors.teammates = "A teammate email cannot be the same as your email.";
        break;
      }
      if (seen.has(mateEmail)) {
        errors.teammates = "Each teammate needs a different email.";
        break;
      }
      seen.add(mateEmail);
      teammates.push({ name, email: mateEmail });
    }
    if (teammates.length > teamMax - 1) {
      errors.teammates = `This event allows up to ${teamMax} members including you, so add at most ${teamMax - 1} teammate${teamMax - 1 === 1 ? "" : "s"}.`;
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      eventSlug: event.slug,
      fullName,
      regNumber,
      phone,
      email,
      year,
      teamName,
      teammates: teammates.slice(0, 49),
    },
  };
}

export type EventState = "open" | "closed" | "full" | "paused";

export interface EventAvailability {
  state: EventState;
  registered: number;
  capacity: number;
  seatsLeft: number | null;
  isOpen: boolean;
}

export function getEventAvailability(
  event: Pick<FestEvent, "slug" | "capacity" | "registrationOpen">,
  counts: Record<string, number>,
  controls?: Pick<SiteControls, "registrationsPaused">,
): EventAvailability {
  const registered = Math.max(0, Number(counts[event.slug] ?? 0));
  const capacity = Math.max(0, Number(event.capacity) || 0);
  const seatsLeft = capacity > 0 ? Math.max(0, capacity - registered) : null;

  let state: EventState = "open";
  if (controls?.registrationsPaused) state = "paused";
  else if (!event.registrationOpen) state = "closed";
  else if (capacity > 0 && registered >= capacity) state = "full";

  return { state, registered, capacity, seatsLeft, isOpen: state === "open" };
}

export function eventStateLabel(availability: EventAvailability) {
  switch (availability.state) {
    case "paused":
      return "Registrations paused";
    case "closed":
      return "Registrations closed";
    case "full":
      return "Event full";
    default:
      return "";
  }
}

/** Short public count line, e.g. "38 / 60 filled" or "38 registered". */
export function countLine(availability: EventAvailability) {
  if (availability.capacity > 0) {
    return `${availability.registered} / ${availability.capacity} filled`;
  }
  return `${availability.registered} registered`;
}

/** Seats-left line for open events with a capacity; empty for unlimited. */
export function seatsLine(availability: EventAvailability) {
  if (availability.capacity <= 0) return "";
  if (availability.seatsLeft === 0) return "No seats left";
  return `${availability.seatsLeft} seat${availability.seatsLeft === 1 ? "" : "s"} left`;
}

export function publicCounts(
  content: SiteContent,
  counts: Record<string, number>,
): Record<string, number> | null {
  return content.controls.showCounts ? counts : null;
}
