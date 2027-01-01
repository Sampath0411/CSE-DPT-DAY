import { NextResponse, type NextRequest } from "next/server";
import { verifyPassword } from "@/lib/password";
import { getSupabase } from "@/lib/supabase";
import {
  createStudentSession,
  findStudentByEmail,
  setStudentSessionCookie,
  toStudent,
} from "@/lib/students";
import { clientIp, createMemoryRateLimit, isCrossSiteRequest } from "@/lib/rate-limit";
import { getContentStrict } from "@/lib/content";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 8_000;
const perIp = createMemoryRateLimit({ windowMs: 10 * 60 * 1000, max: 60 });
const perEmail = createMemoryRateLimit({ windowMs: 5 * 60 * 1000, max: 12 });

// A valid PBKDF2 hash that never matches; keeps unknown-email logins as slow
// as wrong-password logins.
const DUMMY_HASH =
  "pbkdf2$100000$5rhq9HAahfppDXcw2SPsBg==$9/yMBpdtoqOXxW+X30xU94Cq6O22qz/+lDb94d/Eh80=";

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

  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  if (!email || !password) {
    return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });
  }
  if (!getSupabase()) {
    return NextResponse.json(
      { error: "Student login is temporarily unavailable. Please try again shortly." },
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
      { error: "Student login is temporarily unavailable. Please try again shortly." },
      { status: 503 },
    );
  }

  const ip = clientIp(req);
  const ipKey = `student-ip:${ip}`;
  const emailKey = `student-login:${ip}:${email}`;
  if (perIp.isLimited(ipKey) || perEmail.isLimited(emailKey)) {
    return NextResponse.json(
      { error: "Too many attempts. Wait five minutes and try again." },
      { status: 429 },
    );
  }

  try {
    const row = await findStudentByEmail(email);
    const valid = await verifyPassword(password, row?.password_hash ?? DUMMY_HASH);
    if (!row || !valid) {
      perIp.record(ipKey);
      perEmail.record(emailKey);
      return NextResponse.json({ error: "Wrong email or password." }, { status: 401 });
    }

    perEmail.reset(emailKey);
    const token = await createStudentSession(row.id);
    const res = NextResponse.json({ ok: true, student: toStudent(row) });
    setStudentSessionCookie(res, req, token);
    return res;
  } catch (error) {
    console.error("student login failed:", error);
    return NextResponse.json(
      { error: "Could not log in right now. Please try again." },
      { status: 500 },
    );
  }
}
