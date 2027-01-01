import type { FestEvent, SiteContent } from "@/data/site";
import { getSupabase } from "@/lib/supabase";
import { getContentStrict } from "@/lib/content";
import { getEventAvailability } from "@/lib/registration-rules";

export interface Registration {
  id: string;
  studentId: string | null;
  eventSlug: string;
  passCode: string;
  fullName: string;
  regNumber: string;
  phone: string;
  email: string;
  year: string;
  teamName: string;
  teammates: { name: string; email: string }[];
  checkedInAt: string | null;
  qrSentAt: string | null;
  qrSentVia: string | null;
  createdAt: string;
}

interface RegistrationRow {
  id: string;
  student_id?: string | null;
  event_slug: string;
  pass_code: string;
  full_name: string;
  reg_number: string;
  phone: string;
  email: string;
  year: string;
  team_name: string | null;
  teammates: unknown;
  checked_in_at: string | null;
  qr_sent_at: string | null;
  qr_sent_via: string | null;
  created_at: string;
}

function mapRegistration(row: RegistrationRow): Registration {
  const mates = Array.isArray(row.teammates)
    ? (row.teammates as { name?: unknown; email?: unknown }[]).map((mate) => ({
        name: String(mate?.name ?? ""),
        email: String(mate?.email ?? ""),
      }))
    : [];
  return {
    id: row.id,
    studentId: row.student_id ?? null,
    eventSlug: row.event_slug,
    passCode: row.pass_code,
    fullName: row.full_name,
    regNumber: row.reg_number,
    phone: row.phone,
    email: row.email,
    year: row.year,
    teamName: row.team_name ?? "",
    teammates: mates,
    checkedInAt: row.checked_in_at,
    qrSentAt: row.qr_sent_at,
    qrSentVia: row.qr_sent_via,
    createdAt: row.created_at,
  };
}

const PASS_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generatePassCode() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = "";
  for (const byte of bytes) suffix += PASS_ALPHABET[byte % PASS_ALPHABET.length];
  return `CSE27-${suffix}`;
}

export function normalizePassCode(raw: string) {
  return String(raw ?? "").trim().toUpperCase();
}

export async function getRegistrationCounts(): Promise<Record<string, number>> {
  const supabase = getSupabase();
  if (!supabase) return {};
  const counts: Record<string, number> = {};
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("registrations")
      .select("event_slug")
      .order("created_at", { ascending: true })
      .range(from, from + pageSize - 1);
    if (error || !data) {
      if (error) console.error("registration counts failed:", error.message);
      break;
    }
    for (const row of data as { event_slug: string }[]) {
      counts[row.event_slug] = (counts[row.event_slug] ?? 0) + 1;
    }
    if (data.length < pageSize) break;
  }
  return counts;
}

export async function listRegistrations(): Promise<Registration[]> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured on this server.");
  const rows: RegistrationRow[] = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("registrations")
      .select("*")
      .order("created_at", { ascending: false })
      .range(from, from + pageSize - 1);
    if (error) throw new Error(`Could not load registrations: ${error.message}`);
    rows.push(...((data ?? []) as RegistrationRow[]));
    if (!data || data.length < pageSize) break;
  }
  return rows.map(mapRegistration);
}

export async function listRegistrationsByStudent(studentId: string): Promise<Registration[]> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured on this server.");
  const { data, error } = await supabase
    .from("registrations")
    .select("*")
    .eq("student_id", studentId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Could not load your registrations: ${error.message}`);
  return ((data ?? []) as RegistrationRow[]).map(mapRegistration);
}

export async function getRegistrationByCode(code: string): Promise<Registration | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const normalized = normalizePassCode(code);
  if (!/^CSE27-[A-Z0-9]{4,10}$/.test(normalized)) return null;
  try {
    const { data, error } = await supabase
      .from("registrations")
      .select("*")
      .eq("pass_code", normalized)
      .maybeSingle();
    if (error || !data) return null;
    return mapRegistration(data as RegistrationRow);
  } catch {
    return null;
  }
}

export type CreateResult =
  | { ok: true; registration: Registration }
  | { ok: false; status: number; error: string; field?: string };

interface InsertValues {
  eventSlug: string;
  fullName: string;
  regNumber: string;
  phone: string;
  email: string;
  year: string;
  teamName: string;
  teammates: { name: string; email: string }[];
  studentId?: string | null;
}

/**
 * Server-side gate + insert. Re-checks content and counts right before writing
 * so closed, paused or full events are rejected even if the page was stale.
 */
export async function createRegistration(values: InsertValues): Promise<CreateResult> {
  const supabase = getSupabase();
  if (!supabase) {
    return { ok: false, status: 503, error: "Registrations are temporarily unavailable. Please try again shortly." };
  }

  let content: SiteContent;
  try {
    content = await getContentStrict();
  } catch {
    return { ok: false, status: 503, error: "Registrations are temporarily unavailable. Please try again shortly." };
  }

  const event = content.events.find((item: FestEvent) => item.slug === values.eventSlug);
  if (!event) return { ok: false, status: 404, error: "That event no longer exists." };

  const counts = await getRegistrationCounts();
  const availability = getEventAvailability(event, counts, content.controls);
  if (availability.state === "paused") {
    return { ok: false, status: 409, error: "Registrations are paused right now. Please check back soon." };
  }
  if (availability.state === "closed") {
    return { ok: false, status: 409, error: `Registrations for ${event.name} are closed.` };
  }
  if (availability.state === "full") {
    return { ok: false, status: 409, error: `${event.name} is full. No seats are left.` };
  }

  const now = new Date().toISOString();

  for (let attempt = 0; attempt < 6; attempt++) {
    const passCode = generatePassCode();
    const { data, error } = await supabase
      .from("registrations")
      .insert({
        event_slug: values.eventSlug,
        pass_code: passCode,
        full_name: values.fullName,
        reg_number: values.regNumber,
        phone: values.phone,
        email: values.email,
        year: values.year,
        team_name: values.teamName || null,
        teammates: values.teammates,
        student_id: values.studentId ?? null,
        created_at: now,
      })
      .select("*")
      .single();

    if (!error && data) {
      return { ok: true, registration: mapRegistration(data as RegistrationRow) };
    }

    const code = (error as { code?: string } | null)?.code;
    const message = error?.message ?? "";
    // Raised by the registrations_event_rules trigger while holding an
    // advisory lock on the event, so concurrent requests cannot overbook.
    if (/FEE_NOT_PAID/.test(message)) {
      return {
        ok: false,
        status: 403,
        error: "Please pay the fee amount at the registration desk before registering.",
        field: "fee",
      };
    }
    if (/EVENT_FULL/.test(message)) {
      return { ok: false, status: 409, error: `${event.name} is full. No seats are left.` };
    }
    if (/REGISTRATIONS_PAUSED/.test(message)) {
      return {
        ok: false,
        status: 409,
        error: "Registrations are paused right now. Please check back soon.",
      };
    }
    if (code === "23505" || /duplicate key/i.test(message)) {
      if (/pass_code/i.test(message)) continue;
      if (/student_id|registrations_event_student/i.test(message)) {
        return { ok: false, status: 409, error: `You are already registered for ${event.name}.` };
      }
      if (/email/i.test(message)) {
        return {
          ok: false,
          status: 409,
          error: `This email is already registered for ${event.name}.`,
          field: "email",
        };
      }
      if (/regno|reg_number/i.test(message)) {
        return {
          ok: false,
          status: 409,
          error: `This registration number is already registered for ${event.name}.`,
          field: "regNumber",
        };
      }
      return { ok: false, status: 409, error: `You are already registered for ${event.name}.` };
    }

    console.error("registration insert failed:", message);
    return { ok: false, status: 500, error: "Could not save your registration. Please try again." };
  }

  return { ok: false, status: 500, error: "Could not generate a pass code. Please try again." };
}

export async function setCheckedIn(id: string, checkedIn: boolean): Promise<Registration | null> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured on this server.");
  const { data, error } = await supabase
    .from("registrations")
    .update({ checked_in_at: checkedIn ? new Date().toISOString() : null })
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapRegistration(data as RegistrationRow) : null;
}

export async function markQrSent(ids: string[], via: string): Promise<number> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured on this server.");
  const clean = ids.filter((id) => typeof id === "string" && id.length > 0).slice(0, 200);
  if (clean.length === 0) return 0;
  const { data, error } = await supabase
    .from("registrations")
    .update({ qr_sent_at: new Date().toISOString(), qr_sent_via: via.slice(0, 40) || "whatsapp" })
    .in("id", clean)
    .select("id");
  if (error) throw new Error(error.message);
  return data?.length ?? 0;
}

export async function deleteRegistration(id: string): Promise<Registration | null> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured on this server.");
  const { data, error } = await supabase
    .from("registrations")
    .delete()
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapRegistration(data as RegistrationRow) : null;
}
