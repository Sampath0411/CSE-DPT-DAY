import { NextResponse, type NextRequest } from "next/server";
import { getStudentFromRequest } from "@/lib/students";
import { getSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const student = await getStudentFromRequest(req);
  return NextResponse.json(
    { student, available: Boolean(getSupabase()) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
