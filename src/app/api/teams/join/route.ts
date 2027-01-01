import { NextResponse, type NextRequest } from "next/server";
import { getRegistrationByCode, normalizePassCode } from "@/lib/registrations";
import { getContentStrict } from "@/lib/content";
import { logActivity } from "@/lib/activity";
import { clientIp, createMemoryRateLimit, isCrossSiteRequest } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
const limiter = createMemoryRateLimit({ windowMs: 10 * 60 * 1000, max: 60 });

/** Public team invite link join: adds a teammate without needing an account. */
export async function POST(req: NextRequest) {
  if (isCrossSiteRequest(req)) {
    return NextResponse.json({ error: "Request blocked." }, { status: 403 });
  }
  const ipKey = `team-join:${clientIp(req)}`;
  if (limiter.isLimited(ipKey)) {
    return NextResponse.json(
      { error: "Too many join attempts. Wait a few minutes and try again." },
      { status: 429 },
    );
  }
  limiter.record(ipKey);

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const code = normalizePassCode(String(body.code ?? ""));
  if (!/^CSE27-[A-Z0-9]{4,10}$/.test(code)) {
    return NextResponse.json({ error: "Invalid team invite link." }, { status: 400 });
  }

  const name = String(body.name ?? "").trim().replace(/\s+/g, " ");
  const email = String(body.email ?? "").trim().toLowerCase();
  if (name.length < 2) {
    return NextResponse.json({ error: "Enter your full name.", field: "name" }, { status: 400 });
  }
  if (name.length > 80 || !/^[\p{L}][\p{L} .'-]*$/u.test(name)) {
    return NextResponse.json(
      { error: "Use letters, spaces, dots, apostrophes or hyphens only." },
      { status: 400 },
    );
  }
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  let content;
  try {
    content = await getContentStrict();
  } catch {
    return NextResponse.json(
      { error: "Team joining is temporarily unavailable. Please try again shortly." },
      { status: 503 },
    );
  }
  if (content.controls.maintenanceMode) {
    return NextResponse.json(
      { error: "The website is under maintenance. Please try again soon.", maintenance: true },
      { status: 503 },
    );
  }

  const registration = await getRegistrationByCode(code);
  if (!registration) {
    return NextResponse.json({ error: "Team invite not found." }, { status: 404 });
  }
  const event = content.events.find((item) => item.slug === registration.eventSlug);
  const teamMax = Math.max(1, Number(event?.teamMax) || 1);
  if (!event || teamMax <= 1 || !registration.teamName) {
    return NextResponse.json(
      { error: "This registration is not a team event." },
      { status: 400 },
    );
  }

  const maxTeammates = teamMax - 1;
  const current = registration.teammates || [];
  if (current.some((mate) => mate.email.toLowerCase() === email) || registration.email.toLowerCase() === email) {
    return NextResponse.json({ error: "This email is already on the team." }, { status: 409 });
  }
  if (current.length >= maxTeammates) {
    return NextResponse.json(
      { error: `This team is full (${teamMax} members including the team leader).` },
      { status: 409 },
    );
  }

  const nextTeammates = [...current, { name, email }];
  try {
    const { getSupabase } = await import("@/lib/supabase");
    const supabase = getSupabase();
    if (!supabase) throw new Error("missing supabase");
    const { error } = await supabase
      .from("registrations")
      .update({ teammates: nextTeammates })
      .eq("id", registration.id);
    if (error) throw new Error(error.message);
  } catch {
    return NextResponse.json({ error: "Could not join the team. Please try again." }, { status: 500 });
  }

  await logActivity(
    { name, username: email, role: "public" },
    "Teammate joined team",
    `${registration.teamName} / ${event.name}`,
    `Pass ${code}`,
  );

  return NextResponse.json({
    ok: true,
    name,
    email,
    teammates: nextTeammates,
    teamName: registration.teamName,
    eventName: event.name,
  });
}
