import { NextResponse, type NextRequest } from "next/server";
import { getStaffFromRequest, unauthorized } from "@/lib/auth";
import { listRegistrations } from "@/lib/registrations";

export const dynamic = "force-dynamic";

/** Shared registration desk data for the main admin and organizers. */
export async function GET(req: NextRequest) {
  const staff = await getStaffFromRequest(req);
  if (!staff) return unauthorized();
  try {
    const registrations = await listRegistrations();
    return NextResponse.json({ registrations });
  } catch {
    return NextResponse.json(
      { error: "Could not load registrations. Check the Supabase connection and try again." },
      { status: 503 },
    );
  }
}
