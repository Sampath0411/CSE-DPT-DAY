import { NextResponse, type NextRequest } from "next/server";
import { getStaffFromRequest } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";
import { seedAdminCredentials } from "@/lib/staff";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const staff = await getStaffFromRequest(req);
  const seed = seedAdminCredentials();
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

  return NextResponse.json({
    staff,
    needsSetup,
    usingDefaultPassword: seed.usingDefaultPassword,
    seedUsername: seed.username,
    available: Boolean(getSupabase()),
  });
}
