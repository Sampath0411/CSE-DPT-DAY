import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, clearSessionCookie, destroySession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  try {
    await destroySession(token);
  } catch (error) {
    console.error("logout failed:", error);
  }
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res, req);
  return res;
}
