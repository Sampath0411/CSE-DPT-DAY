import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { forbidden, getStaffFromRequest, unauthorized } from "@/lib/auth";
import { getContentStrict, saveContent } from "@/lib/content";
import { MAX_CONTENT_BYTES, validateContentPayload } from "@/lib/content-validation";
import { crossSiteBlocked, isCrossSiteRequest } from "@/lib/rate-limit";
import { logActivity } from "@/lib/activity";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const staff = await getStaffFromRequest(req);
  if (!staff) return unauthorized();
  try {
    return NextResponse.json(await getContentStrict());
  } catch {
    return NextResponse.json(
      { error: "Could not load content. Check the Supabase connection and try again." },
      { status: 503 },
    );
  }
}

export async function PUT(req: NextRequest) {
  if (isCrossSiteRequest(req)) return crossSiteBlocked();
  const staff = await getStaffFromRequest(req);
  if (!staff) return unauthorized();

  let raw: string;
  try {
    raw = await req.text();
  } catch {
    return NextResponse.json({ error: "Could not read the request body." }, { status: 400 });
  }
  if (raw.length > MAX_CONTENT_BYTES) {
    return NextResponse.json({ error: "Payload is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const validated = validateContentPayload(body);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  try {
    const existing = await getContentStrict();
    // Site-wide controls are admin-only and changed from Settings, never from
    // the shared content editor. Preserve them for every role.
    validated.content.controls = existing.controls;
    await saveContent(validated.content);
    await logActivity(staff, "Updated site content", "Site content", "");
  } catch {
    return NextResponse.json(
      { error: "Could not save content. Check the Supabase connection and try again." },
      { status: 500 },
    );
  }

  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true, content: validated.content });
}

export async function POST() {
  return forbidden();
}
