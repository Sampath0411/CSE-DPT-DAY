import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { forbidden, getStaffFromRequest, unauthorized } from "@/lib/auth";
import { defaultContent, saveContent } from "@/lib/content";
import { crossSiteBlocked, isCrossSiteRequest } from "@/lib/rate-limit";
import { logActivity } from "@/lib/activity";

export const dynamic = "force-dynamic";

/** Resets all site content and controls to the bundled defaults. Admin only. */
export async function POST(req: NextRequest) {
  if (isCrossSiteRequest(req)) return crossSiteBlocked();
  const staff = await getStaffFromRequest(req);
  if (!staff) return unauthorized();
  if (staff.role !== "admin") return forbidden();

  try {
    const content = defaultContent();
    await saveContent(content);
    await logActivity(staff, "Reset site content to defaults", "Site content", "");
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, content });
  } catch {
    return NextResponse.json(
      { error: "Could not reset content. Check the Supabase connection and try again." },
      { status: 500 },
    );
  }
}
