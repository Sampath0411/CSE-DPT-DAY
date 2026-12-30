import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, createSessionToken, verifyPassword } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let body: { password?: string } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  if (!verifyPassword(String(body.password ?? ""))) {
    return NextResponse.json(
      { error: "Wrong password. Try again." },
      { status: 401 },
    );
  }

  const res = NextResponse.json({ ok: true });
  const secure =
    req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
  res.cookies.set(ADMIN_COOKIE, createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
