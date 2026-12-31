import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { isAdmin } from "@/lib/auth";
import { getContent, normalizeContent, saveContent } from "@/lib/content";
import type { SiteContent } from "@/lib/content";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 1_000_000;
const MAX_EVENTS = 200;
const MAX_WINNERS = 100;
const MAX_TEAM = 100;

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await getContent());
}

export async function PUT(req: NextRequest) {
  if (!isAdmin(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let raw: string;
  try {
    raw = await req.text();
  } catch {
    return NextResponse.json({ error: "Could not read the request body." }, { status: 400 });
  }
  if (raw.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Payload is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid content payload." }, { status: 400 });
  }
  const payload = body as {
    site?: unknown;
    events?: unknown;
    winners?: unknown;
    team?: unknown;
  };
  if (
    !payload.site ||
    typeof payload.site !== "object" ||
    Array.isArray(payload.site) ||
    !Array.isArray(payload.events) ||
    !Array.isArray(payload.winners) ||
    !Array.isArray(payload.team)
  ) {
    return NextResponse.json(
      { error: "Payload must include site, events, winners and team." },
      { status: 400 },
    );
  }
  if (
    payload.events.length > MAX_EVENTS ||
    payload.winners.length > MAX_WINNERS ||
    payload.team.length > MAX_TEAM
  ) {
    return NextResponse.json({ error: "Too many entries in one section." }, { status: 400 });
  }

  const content: SiteContent = normalizeContent(body);

  if (!content.site.name.trim()) {
    return NextResponse.json({ error: "Site name cannot be empty." }, { status: 400 });
  }
  if (!content.site.heroLine1.trim() || !content.site.heroLine2.trim()) {
    return NextResponse.json(
      { error: "Hero title line 1 and line 2 cannot be empty." },
      { status: 400 },
    );
  }

  const seen = new Set<string>();
  for (const event of content.events) {
    if (!event.name.trim()) {
      return NextResponse.json({ error: "Every event needs a name." }, { status: 400 });
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(event.slug)) {
      return NextResponse.json(
        {
          error: `Event "${event.name}" has an invalid slug. Use lowercase letters, numbers and hyphens only.`,
        },
        { status: 400 },
      );
    }
    if (seen.has(event.slug)) {
      return NextResponse.json(
        { error: `Two events share the slug "${event.slug}". Make slugs unique.` },
        { status: 400 },
      );
    }
    seen.add(event.slug);
  }

  for (const winner of content.winners) {
    if (!winner.title.trim() || !winner.winner.trim()) {
      return NextResponse.json(
        { error: "Every wall of fame entry needs an event title and a winner name." },
        { status: 400 },
      );
    }
  }

  for (const member of content.team) {
    if (!member.name.trim() || !member.role.trim()) {
      return NextResponse.json(
        { error: "Every core team member needs a name and a role." },
        { status: 400 },
      );
    }
  }

  try {
    await saveContent(content);
  } catch {
    return NextResponse.json(
      { error: "Could not save content. Check the content store and try again." },
      { status: 500 },
    );
  }

  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true, content });
}
