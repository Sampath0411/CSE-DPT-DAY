import crypto from "node:crypto";
import type { NextRequest } from "next/server";

export const ADMIN_COOKIE = "cse_admin_session";

export function adminPassword() {
  return process.env.ADMIN_PASSWORD || "cse2k27";
}

function sessionToken() {
  const secret = process.env.ADMIN_SECRET || `cse2k27-admin-${adminPassword()}`;
  return crypto
    .createHmac("sha256", secret)
    .update("cse2k27-admin-session")
    .digest("hex");
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

export function verifyPassword(input: string) {
  return safeEqual(input ?? "", adminPassword());
}

export function createSessionToken() {
  return sessionToken();
}

export function isAdmin(req: NextRequest) {
  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  if (!token) return false;
  return safeEqual(token, sessionToken());
}
