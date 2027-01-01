import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { hashSessionToken } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";
import { hashPassword } from "@/lib/password";
import {
  YEAR_OPTIONS,
  normalizeEmail,
  normalizePhone,
  normalizeRegNumber,
} from "@/lib/registration-rules";

export const STUDENT_SESSION_COOKIE = "cse_student_session";
export const STUDENT_SESSION_DAYS = 30;

export interface Student {
  id: string;
  fullName: string;
  regNumber: string;
  phone: string;
  email: string;
  year: string;
  feePaid: boolean;
  feePaidAt: string | null;
  createdAt: string;
}

interface StudentRow {
  id: string;
  full_name: string;
  reg_number: string;
  phone: string;
  email: string;
  year: string;
  fee_paid?: boolean;
  fee_paid_at?: string | null;
  created_at: string;
  password_hash?: string;
}

export function toStudent(row: StudentRow): Student {
  return {
    id: row.id,
    fullName: row.full_name,
    regNumber: row.reg_number,
    phone: row.phone,
    email: row.email,
    year: row.year,
    feePaid: Boolean(row.fee_paid),
    feePaidAt: row.fee_paid_at ?? null,
    createdAt: row.created_at,
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;

export interface CleanStudentSignup {
  fullName: string;
  regNumber: string;
  phone: string;
  email: string;
  year: string;
  password: string;
}

export type StudentSignupValidation =
  | { ok: true; value: CleanStudentSignup }
  | { ok: false; errors: Record<string, string> };

export function validateStudentSignup(input: {
  fullName?: unknown;
  regNumber?: unknown;
  phone?: unknown;
  email?: unknown;
  year?: unknown;
  password?: unknown;
}): StudentSignupValidation {
  const errors: Record<string, string> = {};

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

  const password = typeof input.password === "string" ? input.password : "";
  if (password.length < 8) {
    errors.password = "Password must be at least 8 characters.";
  } else if (password.length > 200) {
    errors.password = "Password is too long.";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: { fullName, regNumber, phone, email, year, password },
  };
}

export type CreateStudentResult =
  | { ok: true; student: Student }
  | { ok: false; status: number; error: string; field?: string };

export async function createStudent(values: CleanStudentSignup): Promise<CreateStudentResult> {
  const supabase = getSupabase();
  if (!supabase) {
    return { ok: false, status: 503, error: "Student accounts are temporarily unavailable. Please try again shortly." };
  }

  const { data: emailMatch, error: emailLookupError } = await supabase
    .from("students")
    .select("id")
    .eq("email", values.email)
    .maybeSingle();
  if (emailLookupError) {
    console.error("student email lookup failed:", emailLookupError.message);
    return { ok: false, status: 500, error: "Could not create your account right now. Please try again." };
  }
  if (emailMatch) {
    return {
      ok: false,
      status: 409,
      error: "A student account already exists with this email. Log in instead.",
      field: "email",
    };
  }

  const { data: regMatch, error: regLookupError } = await supabase
    .from("students")
    .select("id")
    .eq("reg_number", values.regNumber)
    .maybeSingle();
  if (regLookupError) {
    console.error("student reg lookup failed:", regLookupError.message);
    return { ok: false, status: 500, error: "Could not create your account right now. Please try again." };
  }
  if (regMatch) {
    return {
      ok: false,
      status: 409,
      error: "A student account already exists with this registration number. Log in instead.",
      field: "regNumber",
    };
  }

  const passwordHash = await hashPassword(values.password);
  const { data, error } = await supabase
    .from("students")
    .insert({
      full_name: values.fullName,
      reg_number: values.regNumber,
      phone: values.phone,
      email: values.email,
      year: values.year,
      password_hash: passwordHash,
    })
    .select("id, full_name, reg_number, phone, email, year, fee_paid, fee_paid_at, created_at")
    .single();

  if (error) {
    if (error.code === "23505") {
      if (/email/i.test(error.message)) {
        return {
          ok: false,
          status: 409,
          error: "A student account already exists with this email. Log in instead.",
          field: "email",
        };
      }
      if (/reg_number/i.test(error.message)) {
        return {
          ok: false,
          status: 409,
          error: "A student account already exists with this registration number. Log in instead.",
          field: "regNumber",
        };
      }
    }
    console.error("student create failed:", error.message);
    return { ok: false, status: 500, error: "Could not create your account right now. Please try again." };
  }

  return { ok: true, student: toStudent(data as StudentRow) };
}

export async function findStudentByEmail(
  email: string,
): Promise<(StudentRow & { password_hash: string }) | null> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await supabase
    .from("students")
    .select("id, full_name, reg_number, phone, email, year, fee_paid, fee_paid_at, created_at, password_hash")
    .eq("email", normalizeEmail(email))
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as (StudentRow & { password_hash: string }) | null) ?? null;
}

/** Creates a DB-backed student session and returns the raw token for the cookie. */
export async function createStudentSession(studentId: string) {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");
  const token = randomStudentToken(32);
  const tokenHash = await hashSessionToken(token);
  const expiresAt = new Date(
    Date.now() + STUDENT_SESSION_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString();

  await supabase.from("student_sessions").delete().lt("expires_at", new Date().toISOString());

  const { error } = await supabase.from("student_sessions").insert({
    token_hash: tokenHash,
    student_id: studentId,
    expires_at: expiresAt,
  });
  if (error) throw new Error(`Could not start student session: ${error.message}`);
  return token;
}

function randomStudentToken(byteLength: number) {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export async function destroyStudentSession(token: string | undefined) {
  if (!token) return;
  const supabase = getSupabase();
  if (!supabase) return;
  await supabase.from("student_sessions").delete().eq("token_hash", await hashSessionToken(token));
}

async function studentForToken(token: string | undefined): Promise<Student | null> {
  if (!token) return null;
  const supabase = getSupabase();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from("student_sessions")
      .select(
        "student_id, expires_at, student:student_id(id, full_name, reg_number, phone, email, year, fee_paid, fee_paid_at, created_at)",
      )
      .eq("token_hash", await hashSessionToken(token))
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (error || !data) return null;
    const joined = (data as { student: StudentRow | StudentRow[] | null }).student;
    const row = Array.isArray(joined) ? joined[0] : joined;
    if (!row) return null;
    return toStudent(row);
  } catch {
    return null;
  }
}

export async function getStudentFromRequest(req: NextRequest): Promise<Student | null> {
  return studentForToken(req.cookies.get(STUDENT_SESSION_COOKIE)?.value);
}

/** For server components and route handlers outside a NextRequest. */
export async function getStudentFromCookies(): Promise<Student | null> {
  const store = await cookies();
  return studentForToken(store.get(STUDENT_SESSION_COOKIE)?.value);
}

export function setStudentSessionCookie(res: NextResponse, req: NextRequest, token: string) {
  const secure =
    req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
  res.cookies.set(STUDENT_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: STUDENT_SESSION_DAYS * 24 * 60 * 60,
  });
}

export function clearStudentSessionCookie(res: NextResponse, req: NextRequest) {
  const secure =
    req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
  res.cookies.set(STUDENT_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 0,
  });
}

/** All student accounts for the admin-only Students panel. */
export async function listStudents(): Promise<Student[]> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");
  const students: Student[] = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("students")
      .select("id, full_name, reg_number, phone, email, year, fee_paid, fee_paid_at, created_at")
      .order("created_at", { ascending: false })
      .range(from, from + pageSize - 1);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as StudentRow[];
    for (const row of rows) students.push(toStudent(row));
    if (rows.length < pageSize) break;
  }
  return students;
}

/** Marks a student's fee as paid or unpaid. Called by admin-only routes. */
export async function setStudentFeePaid(
  id: string,
  feePaid: boolean,
): Promise<Student | null> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await supabase
    .from("students")
    .update({
      fee_paid: feePaid,
      fee_paid_at: feePaid ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("id, full_name, reg_number, phone, email, year, fee_paid, fee_paid_at, created_at")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toStudent(data as StudentRow) : null;
}
