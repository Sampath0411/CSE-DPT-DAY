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
import {
  clientIp,
  createMemoryRateLimit,
  crossSiteBlocked,
  isCrossSiteRequest,
  readJsonBody,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const perIp = createMemoryRateLimit({ windowMs: 10 * 60 * 1000, max: 60 });
const perAccount = createMemoryRateLimit({ windowMs: 5 * 60 * 1000, max: 12 });

// Valid PBKDF2 hash that matches no real password. Unknown usernames still pay
// the full key derivation cost, so timing cannot reveal whether an account exists.
const DUMMY_HASH =
  "pbkdf2$100000$5rhq9HAahfppDXcw2SPsBg==$9/yMBpdtoqOXxW+X30xU94Cq6O22qz/+lDb94d/Eh80=";

export async function POST(req: NextRequest) {
  if (isCrossSiteRequest(req)) return crossSiteBlocked();

  const parsed = await readJsonBody(req, 8_000);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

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

  const ip = clientIp(req);
  const ipKey = `staff-ip:${ip}`;
  const accountKey = `staff-user:${ip}:${username}`;
  if (perIp.isLimited(ipKey) || perAccount.isLimited(accountKey)) {
    return NextResponse.json(
      { error: "Too many attempts. Wait five minutes and try again." },
      { status: 429 },
    );
  }

  try {
    await seedAdminIfNeeded(username, password);
    const row = await findStaffByUsername(username);
    const valid = await verifyPassword(password, row?.password_hash ?? DUMMY_HASH);
    if (!row || !valid) {
      perIp.record(ipKey);
      perAccount.record(accountKey);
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

    perAccount.reset(accountKey);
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
