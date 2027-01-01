import { NextResponse, type NextRequest } from "next/server";
import {
  STUDENT_SESSION_COOKIE,
  clearStudentSessionCookie,
  destroyStudentSession,
} from "@/lib/students";
import { crossSiteBlocked, isCrossSiteRequest } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (isCrossSiteRequest(req)) return crossSiteBlocked();
  const token = req.cookies.get(STUDENT_SESSION_COOKIE)?.value;
  try {
    await destroyStudentSession(token);
  } catch (error) {
    console.error("student logout failed:", error);
  }
  const res = NextResponse.json({ ok: true });
  clearStudentSessionCookie(res, req);
  return res;
}
