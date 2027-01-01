import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { forbidden, getStaffFromRequest, unauthorized } from "@/lib/auth";
import { getContentStrict, saveContent } from "@/lib/content";
import { logActivity } from "@/lib/activity";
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
    const nextText =
      typeof body.liveNoticeText === "string"
        ? body.liveNoticeText.trim()
        : content.controls.liveNoticeText;
    if (nextText.length > 300) {
      return NextResponse.json(
        { error: "Keep the live notice under 300 characters." },
        { status: 400 },
      );
    }
    const nextNoticeEnabled =
      typeof body.liveNoticeEnabled === "boolean"
        ? body.liveNoticeEnabled
        : content.controls.liveNoticeEnabled;
    if (nextNoticeEnabled && !nextText) {
      return NextResponse.json(
        { error: "Write the live notice text before turning it on." },
        { status: 400 },
      );
    }
    const noticeChanged =
      nextText !== content.controls.liveNoticeText ||
      (nextNoticeEnabled && !content.controls.liveNoticeEnabled);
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
      liveNoticeEnabled: nextNoticeEnabled,
      liveNoticeText: nextText,
      liveNoticeUpdatedAt: noticeChanged
        ? new Date().toISOString()
        : content.controls.liveNoticeUpdatedAt,
    };
    content.controls = next;
    await saveContent(content);
    await logActivity(
      staff,
      "Updated site switches",
      "Site switches",
      [
        next.maintenanceMode ? "maintenance on" : "live",
        next.registrationsPaused ? "registrations paused" : "registrations open",
        next.liveNoticeEnabled ? "live notice on" : "live notice off",
      ].join(", "),
    );
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, controls: next });
  } catch {
    return NextResponse.json({ error: "Could not save settings." }, { status: 500 });
  }
}
