import { NextResponse, type NextRequest } from "next/server";
import {
  createSession,
  setSessionCookie,
  type StaffRole,
} from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { getSupabase } from "@/lib/supabase";
import {
  findStaffByUsername,
  normalizeUsername,
  seedAdminIfNeeded,
  updateLastLogin,
} from "@/lib/staff";

export const dynamic = "force-dynamic";

const WINDOW_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const attempts = new Map<string, { count: number; resetAt: number }>();

function throttleKey(req: NextRequest, username: string) {
  const ip =
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local";
  return `${ip}:${username}`;
}

function isThrottled(key: string) {
  const entry = attempts.get(key);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) {
    attempts.delete(key);
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

function recordFailure(key: string) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now > entry.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
  if (attempts.size > 2000) {
    for (const [k, v] of attempts) if (now > v.resetAt) attempts.delete(k);
  }
}

export async function POST(req: NextRequest) {
  let body: { username?: unknown; password?: unknown; portal?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const username = normalizeUsername(String(body.username ?? ""));
  const password = String(body.password ?? "");
  const portal: StaffRole = body.portal === "organizer" ? "organizer" : "admin";

  if (!username || !password) {
    return NextResponse.json({ error: "Enter your username and password." }, { status: 400 });
  }
  if (!getSupabase()) {
    return NextResponse.json(
      { error: "Login is temporarily unavailable. Supabase is not configured on the server." },
      { status: 503 },
    );
  }

  const key = throttleKey(req, username);
  if (isThrottled(key)) {
    return NextResponse.json(
      { error: "Too many attempts. Wait five minutes and try again." },
      { status: 429 },
    );
  }

  try {
    await seedAdminIfNeeded(username, password);
    const row = await findStaffByUsername(username);
    if (!row) {
      recordFailure(key);
      return NextResponse.json({ error: "Wrong username or password." }, { status: 401 });
    }

    const valid = await verifyPassword(password, row.password_hash);
    if (!valid) {
      recordFailure(key);
      return NextResponse.json({ error: "Wrong username or password." }, { status: 401 });
    }
    if (!row.active) {
      return NextResponse.json(
        { error: "This account has been disabled. Contact the main admin." },
        { status: 403 },
      );
    }
    if (portal === "admin" && row.role !== "admin") {
      return NextResponse.json(
        { error: "This is an organizer account. Use the organizer login instead." },
        { status: 403 },
      );
    }
    if (portal === "organizer" && row.role !== "organizer") {
      return NextResponse.json(
        { error: "This is the main admin account. Use the admin login instead." },
        { status: 403 },
      );
    }

    attempts.delete(key);
    const token = await createSession(row.id);
    await updateLastLogin(row.id);

    const res = NextResponse.json({
      ok: true,
      staff: {
        id: row.id,
        username: row.username,
        name: row.name,
        role: row.role,
        active: row.active,
        lastLoginAt: row.last_login_at,
        createdAt: row.created_at,
      },
    });
    setSessionCookie(res, req, token);
    return res;
  } catch (error) {
    console.error("login failed:", error);
    return NextResponse.json(
      { error: "Could not log in right now. Please try again." },
      { status: 500 },
    );
  }
}
