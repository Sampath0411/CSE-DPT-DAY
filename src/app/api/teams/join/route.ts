import { NextResponse, type NextRequest } from "next/server";
import { getRegistrationByCode, normalizePassCode } from "@/lib/registrations";
import { getContentStrict } from "@/lib/content";
import { getSupabase } from "@/lib/supabase";
import { logActivity } from "@/lib/activity";
import { clientIp, isCrossSiteRequest } from "@/lib/rate-limit";
import { allowRate } from "@/lib/durable-limit";

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;

/** Public team invite link join: adds a teammate without needing an account. */
export async function POST(req: NextRequest) {
  if (isCrossSiteRequest(req)) {
    return NextResponse.json({ error: "Request blocked." }, { status: 403 });
  }
  const ipAllowed = await allowRate(`team-join:ip:${clientIp(req)}`, 10 * 60 * 1000, 30);
  if (!ipAllowed) {
    return NextResponse.json(
      { error: "Too many join attempts. Wait a few minutes and try again." },
      { status: 429 },
    );
  }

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
  const codeAllowed = await allowRate(`team-join:code:${code}`, 10 * 60 * 1000, 15);
  if (!codeAllowed) {
    return NextResponse.json(
      { error: "This invite link is getting too many attempts. Wait a few minutes and try again." },
      { status: 429 },
    );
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

  let nextTeammates: { name: string; email: string }[] | null = null;
  try {
    const supabase = getSupabase();
    if (!supabase) throw new Error("missing supabase");
    // Lock the registration row and re-check duplicates/capacity atomically so
    // simultaneous joins cannot overwrite each other or overfill the team.
    const { data, error } = await supabase.rpc("join_team_teammate", {
      p_registration_id: registration.id,
      p_name: name,
      p_email: email,
      p_max_teammates: maxTeammates,
    });
    if (error) throw new Error(error.message);
    const result = (data ?? {}) as {
      status?: string;
      teammates?: { name: string; email: string }[];
    };
    if (result.status === "duplicate") {
      return NextResponse.json({ error: "This email is already on the team." }, { status: 409 });
    }
    if (result.status === "full") {
      return NextResponse.json(
        { error: `This team is full (${teamMax} members including the team leader).` },
        { status: 409 },
      );
    }
    if (result.status === "not_found") {
      return NextResponse.json({ error: "Team invite not found." }, { status: 404 });
    }
    if (result.status !== "ok" || !Array.isArray(result.teammates)) {
      throw new Error("unexpected join result");
    }
    nextTeammates = result.teammates;
  } catch {
    return NextResponse.json({ error: "Could not join the team. Please try again." }, { status: 500 });
  }

  if (!nextTeammates) {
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
