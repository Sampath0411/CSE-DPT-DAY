import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { forbidden, getStaffFromRequest, unauthorized } from "@/lib/auth";
import { getContentStrict, saveContent } from "@/lib/content";
import type { SiteControls } from "@/data/site";

export const dynamic = "force-dynamic";

/** Site-wide switches (pause registrations, public counts, release certificates). Admin only. */
export async function PUT(req: NextRequest) {
  const staff = await getStaffFromRequest(req);
  if (!staff) return unauthorized();
  if (staff.role !== "admin") return forbidden();

  let body: Partial<Record<keyof SiteControls, unknown>> = {};
  try {
    body = (await req.json()) as Partial<Record<keyof SiteControls, unknown>>;
  } catch {
    body = {};
  }

  try {
    const content = await getContentStrict();
    const next: SiteControls = {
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
