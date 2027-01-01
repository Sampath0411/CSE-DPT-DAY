import { NextResponse, type NextRequest } from "next/server";
import { forbidden, getStaffFromRequest, unauthorized } from "@/lib/auth";
import { createOrganizer, listStaff } from "@/lib/staff";
import { logActivity } from "@/lib/activity";
import {
  crossSiteBlocked,
  isCrossSiteRequest,
  readJsonBody,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

async function requireAdmin(req: NextRequest) {
  const staff = await getStaffFromRequest(req);
  if (!staff) return { error: unauthorized() };
  if (staff.role !== "admin") return { error: forbidden() };
  return { staff };
}

export async function GET(req: NextRequest) {
  const guard = await requireAdmin(req);
  if (guard.error) return guard.error;
  try {
    return NextResponse.json({ staff: await listStaff() });
  } catch {
    return NextResponse.json({ error: "Could not load staff accounts." }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  if (isCrossSiteRequest(req)) return crossSiteBlocked();
  const guard = await requireAdmin(req);
  if (guard.error) return guard.error;

  const parsed = await readJsonBody(req, 8_000);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const result = await createOrganizer({
    username: String(body.username ?? ""),
    name: String(body.name ?? ""),
    password: String(body.password ?? ""),
  });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  await logActivity(
    guard.staff,
    "Created organizer",
    `${result.staff.name} (@${result.staff.username})`,
    "",
  );
  return NextResponse.json({ ok: true, staff: result.staff }, { status: 201 });
}
