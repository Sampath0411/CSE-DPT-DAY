import { getSupabase } from "@/lib/supabase";

export interface ActivityEntry {
  id: string;
  actorName: string;
  actorUsername: string;
  actorRole: string;
  action: string;
  target: string;
  detail: string;
  createdAt: string;
}

interface ActivityRow {
  id: string;
  actor_name: string;
  actor_username: string;
  actor_role: string;
  action: string;
  target: string;
  detail: string;
  created_at: string;
}

export interface ActivityActor {
  name: string;
  username: string;
  role: string;
}

function mapActivity(row: ActivityRow): ActivityEntry {
  return {
    id: row.id,
    actorName: row.actor_name,
    actorUsername: row.actor_username,
    actorRole: row.actor_role,
    action: row.action,
    target: row.target ?? "",
    detail: row.detail ?? "",
    createdAt: row.created_at,
  };
}

/** Best-effort audit trail insert; never breaks the action being logged. */
export async function logActivity(
  actor: ActivityActor | null,
  action: string,
  target = "",
  detail = "",
): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  try {
    await supabase.from("activity_log").insert({
      actor_name: (actor?.name ?? "Public").slice(0, 120),
      actor_username: (actor?.username ?? "public").slice(0, 160),
      actor_role: (actor?.role ?? "public").slice(0, 20),
      action: action.slice(0, 120),
      target: target.slice(0, 240),
      detail: detail.slice(0, 500),
    });
  } catch {
    // Activity logging must never fail the main operation.
  }
}

export async function listActivity(limit = 100): Promise<ActivityEntry[]> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured on this server.");
  const capped = Math.min(200, Math.max(1, Math.round(limit)));
  const { data, error } = await supabase
    .from("activity_log")
    .select("id, actor_name, actor_username, actor_role, action, target, detail, created_at")
    .order("created_at", { ascending: false })
    .limit(capped);
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => mapActivity(row as ActivityRow));
}
