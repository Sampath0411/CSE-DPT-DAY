import { NextResponse, type NextRequest } from "next/server";
import { forbidden, getStaffFromRequest, unauthorized } from "@/lib/auth";
import { markQrSent } from "@/lib/registrations";
import { logActivity } from "@/lib/activity";
import { crossSiteBlocked, isCrossSiteRequest, readJsonBody } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Recording that a QR pass was sent is reserved for the main admin. */
export async function POST(req: NextRequest) {
  if (isCrossSiteRequest(req)) return crossSiteBlocked();
  const staff = await getStaffFromRequest(req);
  if (!staff) return unauthorized();
  if (staff.role !== "admin") return forbidden();

  const parsed = await readJsonBody(req, 16_000);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;
  const ids = Array.isArray(body.ids) ? body.ids.slice(0, 200).map((id) => String(id)) : [];
  const via = typeof body.via === "string" ? body.via : "whatsapp";
  if (ids.length === 0) {
    return NextResponse.json({ error: "No registrations selected." }, { status: 400 });
  }

  try {
    const updated = await markQrSent(ids, via);
    await logActivity(staff, "Marked QR sent", `${updated} pass${updated === 1 ? "" : "es"}`, `via ${via}`);
    return NextResponse.json({ ok: true, updated });
  } catch {
    return NextResponse.json({ error: "Could not record the QR send." }, { status: 500 });
  }
}
