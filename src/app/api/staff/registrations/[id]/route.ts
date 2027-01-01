import { NextResponse, type NextRequest } from "next/server";
import { forbidden, getStaffFromRequest, unauthorized } from "@/lib/auth";
import { deleteRegistration, setCheckedIn } from "@/lib/registrations";
import { logActivity } from "@/lib/activity";
import { crossSiteBlocked, isCrossSiteRequest, readJsonBody } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

interface Params {
  params: Promise<{ id: string }>;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Check-in toggle. Available to the admin and organizers. */
export async function PATCH(req: NextRequest, { params }: Params) {
  if (isCrossSiteRequest(req)) return crossSiteBlocked();
  const staff = await getStaffFromRequest(req);
  if (!staff) return unauthorized();
  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Registration not found." }, { status: 404 });
  }

  const parsed = await readJsonBody(req, 2_000);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;
  if (typeof body.checkedIn !== "boolean") {
    return NextResponse.json({ error: "Send checkedIn as true or false." }, { status: 400 });
  }

  try {
    const registration = await setCheckedIn(id, body.checkedIn);
    if (!registration) {
      return NextResponse.json({ error: "Registration not found." }, { status: 404 });
    }
    await logActivity(
      staff,
      body.checkedIn ? "Checked in" : "Undo check-in",
      `${registration.fullName} / ${registration.passCode}`,
      registration.eventSlug,
    );
    return NextResponse.json({ ok: true, registration });
  } catch {
    return NextResponse.json({ error: "Could not update check-in." }, { status: 500 });
  }
}

/** Deleting a registration is reserved for the main admin. */
export async function DELETE(req: NextRequest, { params }: Params) {
  if (isCrossSiteRequest(req)) return crossSiteBlocked();
  const staff = await getStaffFromRequest(req);
  if (!staff) return unauthorized();
  if (staff.role !== "admin") return forbidden();
  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Registration not found." }, { status: 404 });
  }
  try {
    const deleted = await deleteRegistration(id);
    if (!deleted) {
      return NextResponse.json({ error: "Registration not found." }, { status: 404 });
    }
    await logActivity(
      staff,
      "Deleted registration",
      `${deleted.fullName} / ${deleted.passCode}`,
      deleted.eventSlug,
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not delete the registration." }, { status: 500 });
  }
}
