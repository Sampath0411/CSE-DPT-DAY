import { NextResponse, type NextRequest } from "next/server";
import {
  createStudent,
  createStudentSession,
  setStudentSessionCookie,
  validateStudentSignup,
} from "@/lib/students";
import { clientIp, createMemoryRateLimit, isCrossSiteRequest } from "@/lib/rate-limit";
import { getContentStrict } from "@/lib/content";
import { getSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16_000;
const limiter = createMemoryRateLimit({ windowMs: 10 * 60 * 1000, max: 20 });

export async function POST(req: NextRequest) {
  if (isCrossSiteRequest(req)) {
    return NextResponse.json({ error: "Request blocked." }, { status: 403 });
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

  if (!getSupabase()) {
    return NextResponse.json(
      { error: "Student accounts are temporarily unavailable. Please try again shortly." },
      { status: 503 },
    );
  }

  try {
    const content = await getContentStrict();
    if (content.controls.maintenanceMode) {
      return NextResponse.json(
        { error: "The website is under maintenance. Please try again soon.", maintenance: true },
        { status: 503 },
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Student accounts are temporarily unavailable. Please try again shortly." },
      { status: 503 },
    );
  }

  const ipKey = `signup:${clientIp(req)}`;
  if (limiter.isLimited(ipKey)) {
    return NextResponse.json(
      { error: "Too many sign-up attempts. Wait a few minutes and try again." },
      { status: 429 },
    );
  }

  const validated = validateStudentSignup({
    fullName: body.fullName,
    regNumber: body.regNumber,
    phone: body.phone,
    email: body.email,
    year: body.year,
    password: body.password,
  });
  if (!validated.ok) {
    const first = Object.values(validated.errors)[0] ?? "Check the form and try again.";
    return NextResponse.json({ error: first, errors: validated.errors }, { status: 400 });
  }

  const created = await createStudent(validated.value);
  if (!created.ok) {
    limiter.record(ipKey);
    return NextResponse.json(
      { error: created.error, field: created.field },
      { status: created.status },
    );
  }

  limiter.record(ipKey);

  try {
    const token = await createStudentSession(created.student.id);
    const res = NextResponse.json({ ok: true, student: created.student }, { status: 201 });
    setStudentSessionCookie(res, req, token);
    return res;
  } catch (error) {
    console.error("student session start failed:", error);
    return NextResponse.json(
      { error: "Your account was created. Log in to continue." },
      { status: 500 },
    );
  }
}
