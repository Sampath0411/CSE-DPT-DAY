import { NextResponse, type NextRequest } from "next/server";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  // Lets the login screen show the default-password hint only when no
  // ADMIN_PASSWORD has been configured (for example on a local machine).
  const usingDefaultPassword = !process.env.ADMIN_PASSWORD;
  return NextResponse.json({ authed: isAdmin(req), usingDefaultPassword });
}
