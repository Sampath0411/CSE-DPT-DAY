import { NextResponse, type NextRequest } from "next/server";
import { forbidden, getStaffFromRequest, unauthorized } from "@/lib/auth";
import { deleteOrganizer, updateOrganizer } from "@/lib/staff";
import { logActivity } from "@/lib/activity";
import {
  crossSiteBlocked,
  isCrossSiteRequest,
  readJsonBody,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

interface Params {
  params: Promise<{ id: string }>;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function requireAdmin(req: NextRequest) {
  const staff = await getStaffFromRequest(req);
  if (!staff) return { error: unauthorized() };
  if (staff.role !== "admin") return { error: forbidden() };
  return { staff };
}

export async function PATCH(req: NextRequest, { params }: Params) {
  if (isCrossSiteRequest(req)) return crossSiteBlocked();
  const guard = await requireAdmin(req);
  if (guard.error) return guard.error;
  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Organizer not found." }, { status: 404 });
  }

  const parsed = await readJsonBody(req, 8_000);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const patch: { username?: string; name?: string; password?: string; active?: boolean } = {};
  if (typeof body.username === "string") patch.username = body.username;
  if (typeof body.name === "string") patch.name = body.name;
  if (typeof body.password === "string" && body.password.length > 0) patch.password = body.password;
  if (typeof body.active === "boolean") patch.active = body.active;

  const result = await updateOrganizer(id, patch);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  await logActivity(
    guard.staff,
    patch.password ? "Reset organizer password" : "Updated organizer",
    `${result.staff.name} (@${result.staff.username})`,
    patch.active === false ? "disabled" : patch.active === true ? "enabled" : "",
  );
  return NextResponse.json({ ok: true, staff: result.staff });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  if (isCrossSiteRequest(req)) return crossSiteBlocked();
  const guard = await requireAdmin(req);
  if (guard.error) return guard.error;
  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Organizer not found." }, { status: 404 });
  }
  const result = await deleteOrganizer(id);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  await logActivity(guard.staff, "Deleted organizer", id, "");
  return NextResponse.json({ ok: true });
}
