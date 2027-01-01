import { NextResponse, type NextRequest } from "next/server";
import { forbidden, getStaffFromRequest, unauthorized } from "@/lib/auth";
import { listStudents } from "@/lib/students";

export const dynamic = "force-dynamic";

async function requireAdmin(req: NextRequest) {
  const staff = await getStaffFromRequest(req);
  if (!staff) return { error: unauthorized() };
  if (staff.role !== "admin") return { error: forbidden() };
  return { staff };
}

/** Admin-only list of student accounts with fee marks. */
export async function GET(req: NextRequest) {
  const guard = await requireAdmin(req);
  if (guard.error) return guard.error;
  try {
    return NextResponse.json({ students: await listStudents() });
  } catch (error) {
    console.error("student list failed:", error);
    return NextResponse.json(
      { error: "Could not load student accounts. Please try again." },
      { status: 503 },
    );
  }
}
