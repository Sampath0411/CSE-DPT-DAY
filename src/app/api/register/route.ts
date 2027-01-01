import { NextResponse, type NextRequest } from "next/server";
import { getStaffFromRequest } from "@/lib/auth";
import { validateRegistrationInput } from "@/lib/registration-rules";
import { createRegistration } from "@/lib/registrations";
import { getContentStrict } from "@/lib/content";
import { logActivity } from "@/lib/activity";
import { clientIp, isCrossSiteRequest } from "@/lib/rate-limit";
import { allowRate } from "@/lib/durable-limit";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 64_000;

export async function POST(req: NextRequest) {
  if (isCrossSiteRequest(req)) {
    return NextResponse.json({ error: "Request blocked." }, { status: 403 });
  }

  // Staff can use the same endpoint for walk-in registrations at the desk.
  const staff = await getStaffFromRequest(req);

  const ip = clientIp(req);
  const ipAllowed = await allowRate(`register:ip:${ip}`, 10 * 60 * 1000, 60);
  if (!ipAllowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Wait a few minutes and try again." },
      { status: 429 },
    );
  }

  let raw: string;
  try {
    raw = await req.text();
  } catch {
    return NextResponse.json({ error: "Could not read the request body." }, { status: 400 });
  }
  if (raw.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Payload is too large." }, { status: 413 });
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  let content;
  try {
    content = await getContentStrict();
  } catch {
    return NextResponse.json(
      { error: "Registrations are temporarily unavailable. Please try again shortly." },
      { status: 503 },
    );
  }

  // Public self-registration pauses during maintenance; staff desk walk-ins keep working.
  if (!staff && content.controls.maintenanceMode) {
    return NextResponse.json(
      { error: "The website is under maintenance. Please try again soon.", maintenance: true },
      { status: 503 },
    );
  }

  const eventSlug = String(body.eventSlug ?? body.event ?? "").trim();
  const event = content.events.find((item) => item.slug === eventSlug);
  if (!event) {
    return NextResponse.json({ error: "Choose an event to register for." }, { status: 404 });
  }

  const validated = validateRegistrationInput(
    {
      eventSlug,
      fullName: String(body.fullName ?? body.name ?? ""),
      regNumber: String(body.regNumber ?? ""),
      phone: String(body.phone ?? ""),
      email: String(body.email ?? ""),
      year: String(body.year ?? ""),
      teamName: String(body.teamName ?? body.team ?? ""),
      teammates: Array.isArray(body.teammates)
        ? (body.teammates as { name?: string; email?: string }[])
        : [],
    },
    event,
  );

  if (!validated.ok) {
    const first = Object.values(validated.errors)[0] ?? "Check the form and try again.";
    return NextResponse.json({ error: first, errors: validated.errors }, { status: 400 });
  }

  if (!staff) {
    const [emailAllowed, regnoAllowed] = await Promise.all([
      allowRate(`register:email:${validated.value.email}`, 60 * 60 * 1000, 5),
      allowRate(`register:regno:${validated.value.regNumber}`, 60 * 60 * 1000, 5),
    ]);
    if (!emailAllowed || !regnoAllowed) {
      return NextResponse.json(
        { error: "Too many registrations for these details. Try again later." },
        { status: 429 },
      );
    }
  }

  const result = await createRegistration(validated.value);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, field: result.field },
      { status: result.status },
    );
  }

  await logActivity(
    staff
      ? { name: staff.name, username: staff.username, role: staff.role }
      : {
          name: validated.value.fullName,
          username: validated.value.email,
          role: "public",
        },
    staff ? "Walk-in registration" : "New registration",
    `${event.name} / ${validated.value.fullName}`,
    `Pass ${result.registration.passCode}`,
  );

  return NextResponse.json({ ok: true, registration: result.registration }, { status: 201 });
}
