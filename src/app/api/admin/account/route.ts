import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  forbidden,
  getStaffFromRequest,
  revokeOtherStaffSessions,
  unauthorized,
} from "@/lib/auth";
import { updateAdminAccount } from "@/lib/staff";
import { logActivity } from "@/lib/activity";
import {
  crossSiteBlocked,
  isCrossSiteRequest,
  readJsonBody,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Change the main admin's name, username or password. Admin role only. */
export async function PUT(req: NextRequest) {
  if (isCrossSiteRequest(req)) return crossSiteBlocked();
  const staff = await getStaffFromRequest(req);
  if (!staff) return unauthorized();
  if (staff.role !== "admin") return forbidden();

  const parsed = await readJsonBody(req, 8_000);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const newPassword =
    typeof body.newPassword === "string" && body.newPassword ? body.newPassword : undefined;
  const result = await updateAdminAccount(staff.id, {
    username: typeof body.username === "string" ? body.username : undefined,
    name: typeof body.name === "string" ? body.name : undefined,
    currentPassword: String(body.currentPassword ?? ""),
    newPassword,
  });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });

  if (newPassword) {
    try {
      await revokeOtherStaffSessions(staff.id, req.cookies.get(SESSION_COOKIE)?.value);
    } catch (error) {
      console.error("session revoke failed:", error);
    }
  }
  await logActivity(
    staff,
    "Updated admin account",
    `${result.staff.name} (@${result.staff.username})`,
    newPassword ? "password changed" : "details changed",
  );
  return NextResponse.json({ ok: true, staff: result.staff });
}
