import { NextResponse, type NextRequest } from "next/server";
import { forbidden, getStaffFromRequest, unauthorized } from "@/lib/auth";
import { createOrganizer, listStaff } from "@/lib/staff";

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
  const guard = await requireAdmin(req);
  if (guard.error) return guard.error;

  let body: { username?: unknown; name?: unknown; password?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const result = await createOrganizer({
    username: String(body.username ?? ""),
    name: String(body.name ?? ""),
    password: String(body.password ?? ""),
  });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true, staff: result.staff }, { status: 201 });
}
