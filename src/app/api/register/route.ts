import { NextResponse, type NextRequest } from "next/server";
import { getStaffFromRequest } from "@/lib/auth";
import { getStudentFromRequest } from "@/lib/students";
import { validateRegistrationInput } from "@/lib/registration-rules";
import { createRegistration } from "@/lib/registrations";
import { getContentStrict } from "@/lib/content";
import { clientIp, createMemoryRateLimit, isCrossSiteRequest } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 64_000;
const limiter = createMemoryRateLimit({ windowMs: 10 * 60 * 1000, max: 150 });

export async function POST(req: NextRequest) {
  if (isCrossSiteRequest(req)) {
    return NextResponse.json({ error: "Request blocked." }, { status: 403 });
  }

  const student = await getStudentFromRequest(req);
  const staff = student ? null : await getStaffFromRequest(req);
  if (!student && !staff) {
    return NextResponse.json(
      {
        error: "Create a student account or log in to register for events.",
        authRequired: true,
      },
      { status: 401 },
    );
  }

  const rateKey = student ? `reg:student:${student.id}` : `reg:ip:${clientIp(req)}`;
  if (limiter.isLimited(rateKey)) {
    return NextResponse.json(
      { error: "Too many registration attempts. Wait a few minutes and try again." },
      { status: 429 },
    );
  }
  limiter.record(rateKey);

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

  // Public student self-service pauses while the site is under maintenance.
  // Staff walk-in registrations at the desk keep working.
  if (student && content.controls.maintenanceMode) {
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

  // Students can only register once the main admin marks their fee as paid.
  // Staff walk-in registrations at the desk are handled separately.
  if (student && !student.feePaid) {
    return NextResponse.json(
      {
        error: `Please pay the fee amount (${event.fee}) at the registration desk before registering for ${event.name}.`,
        feeRequired: true,
        fee: event.fee,
        event: event.name,
      },
      { status: 403 },
    );
  }

  const validated = validateRegistrationInput(
    {
      eventSlug,
      // Student registrations always use the details saved on the account.
      // Staff walk-in registrations still accept the submitted details.
      fullName: student ? student.fullName : String(body.fullName ?? body.name ?? ""),
      regNumber: student ? student.regNumber : String(body.regNumber ?? ""),
      phone: student ? student.phone : String(body.phone ?? ""),
      email: student ? student.email : String(body.email ?? ""),
      year: student ? student.year : String(body.year ?? ""),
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

  const result = await createRegistration({
    ...validated.value,
    studentId: student?.id ?? null,
  });
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, field: result.field },
      { status: result.status },
    );
  }

  return NextResponse.json({ ok: true, registration: result.registration }, { status: 201 });
}
