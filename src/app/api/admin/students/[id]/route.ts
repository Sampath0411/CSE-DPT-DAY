import { NextResponse, type NextRequest } from "next/server";
import { forbidden, getStaffFromRequest, unauthorized } from "@/lib/auth";
import { setStudentFeePaid } from "@/lib/students";
import {
  crossSiteBlocked,
  isCrossSiteRequest,
  readJsonBody,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

interface Params {
  params: Promise<{ id: string }>;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Admin-only: mark a student's fee as paid or unpaid. */
export async function PATCH(req: NextRequest, { params }: Params) {
  if (isCrossSiteRequest(req)) return crossSiteBlocked();
  const staff = await getStaffFromRequest(req);
  if (!staff) return unauthorized();
  if (staff.role !== "admin") return forbidden();

  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Student not found." }, { status: 404 });
  }

  const parsed = await readJsonBody(req, 2_000);
  if (!parsed.ok) return parsed.response;
  if (typeof parsed.body.feePaid !== "boolean") {
    return NextResponse.json(
      { error: "Choose whether the student's fee is paid." },
      { status: 400 },
    );
  }

  try {
    const student = await setStudentFeePaid(id, parsed.body.feePaid);
    if (!student) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, student });
  } catch (error) {
    console.error("student fee update failed:", error);
    return NextResponse.json(
      { error: "Could not update the fee status right now. Please try again." },
      { status: 500 },
    );
  }
}
