import { NextResponse, type NextRequest } from "next/server";
import { getStaffFromRequest } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const staff = await getStaffFromRequest(req);
  let needsSetup = false;

  if (!staff) {
    const supabase = getSupabase();
    if (supabase) {
      try {
        const { count, error } = await supabase
          .from("staff")
          .select("id", { count: "exact", head: true });
        if (!error) needsSetup = (count ?? 0) === 0;
      } catch {
        // ignore, login will explain if the server is unavailable
      }
    }
  }

  return NextResponse.json(
    { staff, needsSetup, available: Boolean(getSupabase()) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
