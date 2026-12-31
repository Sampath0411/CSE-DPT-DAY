import { NextResponse, type NextRequest } from "next/server";
import { forbidden, getStaffFromRequest, unauthorized } from "@/lib/auth";
import { markQrSent } from "@/lib/registrations";

export const dynamic = "force-dynamic";

/** Recording that a QR pass was sent is reserved for the main admin. */
export async function POST(req: NextRequest) {
  const staff = await getStaffFromRequest(req);
  if (!staff) return unauthorized();
  if (staff.role !== "admin") return forbidden();

  let body: { ids?: unknown; via?: unknown } = {};
  try {
    body = (await req.json()) as { ids?: unknown; via?: unknown };
  } catch {
    body = {};
  }
  const ids = Array.isArray(body.ids) ? body.ids.map((id) => String(id)) : [];
  const via = typeof body.via === "string" ? body.via : "whatsapp";
  if (ids.length === 0) {
    return NextResponse.json({ error: "No registrations selected." }, { status: 400 });
  }

  try {
    const updated = await markQrSent(ids, via);
    return NextResponse.json({ ok: true, updated });
  } catch {
    return NextResponse.json({ error: "Could not record the QR send." }, { status: 500 });
  }
}
