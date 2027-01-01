import { NextResponse, type NextRequest } from "next/server";
import { getStaffFromRequest } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const staff = await getStaffFromRequest(req);
  // Do not reveal whether the staff table is empty to anonymous callers.
  return NextResponse.json(
    { staff, needsSetup: false, available: Boolean(getSupabase()) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
