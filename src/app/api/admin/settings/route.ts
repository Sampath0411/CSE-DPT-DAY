import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { forbidden, getStaffFromRequest, unauthorized } from "@/lib/auth";
import { getContentStrict, saveContent } from "@/lib/content";
import type { SiteControls } from "@/data/site";
import {
  crossSiteBlocked,
  isCrossSiteRequest,
  readJsonBody,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Site-wide switches (pause registrations, public counts, release certificates). Admin only. */
export async function PUT(req: NextRequest) {
  if (isCrossSiteRequest(req)) return crossSiteBlocked();
  const staff = await getStaffFromRequest(req);
  if (!staff) return unauthorized();
  if (staff.role !== "admin") return forbidden();

  const parsed = await readJsonBody(req, 4_000);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body as Partial<Record<keyof SiteControls, unknown>>;

  try {
    const content = await getContentStrict();
    const next: SiteControls = {
      maintenanceMode:
        typeof body.maintenanceMode === "boolean"
          ? body.maintenanceMode
          : content.controls.maintenanceMode,
      registrationsPaused:
        typeof body.registrationsPaused === "boolean"
          ? body.registrationsPaused
          : content.controls.registrationsPaused,
      showCounts:
        typeof body.showCounts === "boolean" ? body.showCounts : content.controls.showCounts,
      certificatesReleased:
        typeof body.certificatesReleased === "boolean"
          ? body.certificatesReleased
          : content.controls.certificatesReleased,
    };
    content.controls = next;
    await saveContent(content);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, controls: next });
  } catch {
    return NextResponse.json({ error: "Could not save settings." }, { status: 500 });
  }
}
