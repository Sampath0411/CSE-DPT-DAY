import { NextResponse, type NextRequest } from "next/server";
import { forbidden, getStaffFromRequest, unauthorized } from "@/lib/auth";
import { updateAdminAccount } from "@/lib/staff";

export const dynamic = "force-dynamic";

/** Change the main admin's name, username or password. Admin role only. */
export async function PUT(req: NextRequest) {
  const staff = await getStaffFromRequest(req);
  if (!staff) return unauthorized();
  if (staff.role !== "admin") return forbidden();

  let body: {
    username?: unknown;
    name?: unknown;
    currentPassword?: unknown;
    newPassword?: unknown;
  } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const result = await updateAdminAccount(staff.id, {
    username: typeof body.username === "string" ? body.username : undefined,
    name: typeof body.name === "string" ? body.name : undefined,
    currentPassword: String(body.currentPassword ?? ""),
    newPassword: typeof body.newPassword === "string" && body.newPassword ? body.newPassword : undefined,
  });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true, staff: result.staff });
}
