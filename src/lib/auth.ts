import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { readEnv } from "@/lib/env";
import { getSupabase } from "@/lib/supabase";
import { randomToken, sha256Hex } from "@/lib/password";

export const SESSION_COOKIE = "cse_session";
export const SESSION_DAYS = 7;

export type StaffRole = "admin" | "organizer";

export interface Staff {
  id: string;
  username: string;
  name: string;
  role: StaffRole;
  active: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

interface StaffRow {
  id: string;
  username: string;
  name: string;
  role: StaffRole;
  active: boolean;
  last_login_at: string | null;
  created_at: string;
}

export function toStaff(row: StaffRow): Staff {
  return {
    id: row.id,
    username: row.username,
    name: row.name,
    role: row.role,
    active: row.active,
    lastLoginAt: row.last_login_at,
    createdAt: row.created_at,
  };
}

export function sessionSecret() {
  return `cse2k27-${readEnv("ADMIN_SECRET") || "local-session-pepper"}`;
}

export async function hashSessionToken(token: string) {
  return sha256Hex(`${sessionSecret()}:${token}`);
}

export function isStaff(value: unknown): value is Staff {
  if (!value || typeof value !== "object") return false;
  const staff = value as Partial<Staff>;
  return (
    typeof staff.id === "string" &&
    typeof staff.username === "string" &&
    (staff.role === "admin" || staff.role === "organizer")
  );
}

export function unauthorized() {
  return Response.json({ error: "Please log in to continue." }, { status: 401 });
}

export function forbidden() {
  return Response.json({ error: "You do not have permission to do that." }, { status: 403 });
}

/** Creates a DB-backed session and returns the raw token for the cookie. */
export async function createSession(staffId: string) {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");
  const token = randomToken(32);
  const tokenHash = await hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();

  // Housekeeping: drop expired sessions now and then.
  await supabase.from("sessions").delete().lt("expires_at", new Date().toISOString());

  const { error } = await supabase.from("sessions").insert({
    token_hash: tokenHash,
    staff_id: staffId,
    expires_at: expiresAt,
  });
  if (error) throw new Error(`Could not start session: ${error.message}`);
  return token;
}

export async function destroySession(token: string | undefined) {
  if (!token) return;
  const supabase = getSupabase();
  if (!supabase) return;
  await supabase.from("sessions").delete().eq("token_hash", await hashSessionToken(token));
}

/** Signs out every other device for this staff account, keeping the current session. */
export async function revokeOtherStaffSessions(
  staffId: string,
  currentToken: string | undefined,
) {
  const supabase = getSupabase();
  if (!supabase) return;
  let query = supabase.from("sessions").delete().eq("staff_id", staffId);
  if (currentToken) {
    query = query.neq("token_hash", await hashSessionToken(currentToken));
  }
  const { error } = await query;
  if (error) throw new Error(error.message);
}

async function staffForToken(token: string | undefined): Promise<Staff | null> {
  if (!token) return null;
  const supabase = getSupabase();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from("sessions")
      .select("staff_id, expires_at, staff:staff_id(id, username, name, role, active, last_login_at, created_at)")
      .eq("token_hash", await hashSessionToken(token))
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (error || !data) return null;
    const joined = (data as { staff: StaffRow | StaffRow[] | null }).staff;
    const row = Array.isArray(joined) ? joined[0] : joined;
    if (!row || !row.active) return null;
    return toStaff(row);
  } catch {
    return null;
  }
}

export async function getStaffFromRequest(req: NextRequest): Promise<Staff | null> {
  return staffForToken(req.cookies.get(SESSION_COOKIE)?.value);
}

/** For server components and route handlers outside a NextRequest. */
export async function getStaffFromCookies(): Promise<Staff | null> {
  const store = await cookies();
  return staffForToken(store.get(SESSION_COOKIE)?.value);
}

export function setSessionCookie(res: NextResponse, req: NextRequest, token: string) {
  const secure =
    req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export function clearSessionCookie(res: NextResponse, req: NextRequest) {
  const secure =
    req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
  res.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 0,
  });
}
