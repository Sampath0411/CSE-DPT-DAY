import { NextResponse, type NextRequest } from "next/server";
import { forbidden, getStaffFromRequest, unauthorized } from "@/lib/auth";
import { listActivity } from "@/lib/activity";

export const dynamic = "force-dynamic";

/** Admin-only audit trail of desk and dashboard actions. */
export async function GET(req: NextRequest) {
  const staff = await getStaffFromRequest(req);
  if (!staff) return unauthorized();
  if (staff.role !== "admin") return forbidden();
  const limitParam = Number(req.nextUrl.searchParams.get("limit") ?? "100");
  try {
    const entries = await listActivity(Number.isFinite(limitParam) ? limitParam : 100);
    return NextResponse.json({ entries });
  } catch {
    return NextResponse.json(
      { error: "Could not load the activity log. Check the Supabase connection and try again." },
      { status: 503 },
    );
  }
}
