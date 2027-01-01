import { readEnv } from "@/lib/env";
import { getSupabase } from "@/lib/supabase";
import { hashPassword, verifyPassword } from "@/lib/password";
import { toStaff, type Staff, type StaffRole } from "@/lib/auth";

interface StaffRow {
  id: string;
  username: string;
  name: string;
  role: StaffRole;
  active: boolean;
  last_login_at: string | null;
  created_at: string;
  password_hash?: string;
}

const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,31}$/;

export function normalizeUsername(value: string) {
  return String(value ?? "").trim().toLowerCase();
}

export function validateUsername(value: string) {
  const username = normalizeUsername(value);
  if (!USERNAME_RE.test(username)) {
    return "Username must be 3 to 32 characters: lowercase letters, numbers, dots, underscores or hyphens.";
  }
  return null;
}

export function validatePassword(value: string) {
  if (typeof value !== "string" || value.length < 8) return "Password must be at least 8 characters.";
  if (value.length > 200) return "Password is too long.";
  return null;
}

export function validateName(value: string) {
  const name = String(value ?? "").trim();
  if (name.length < 2 || name.length > 60) return "Name must be between 2 and 60 characters.";
  return null;
}

export function seedAdminCredentials() {
  const password = readEnv("ADMIN_PASSWORD");
  return {
    username: normalizeUsername(readEnv("ADMIN_USERNAME") || "admin"),
    // No built-in fallback password. The first admin can only be seeded when the
    // deployment explicitly configures ADMIN_PASSWORD.
    password: password || "",
    name: (readEnv("ADMIN_NAME") || "Main Admin").slice(0, 60) || "Main Admin",
    usingDefaultPassword: false,
  };
}

/**
 * Creates the main admin from ADMIN_USERNAME / ADMIN_PASSWORD on the very first
 * login when the staff table is empty. Returns the seeded row when it matched.
 */
export async function seedAdminIfNeeded(
  username: string,
  password: string,
): Promise<{ seeded: boolean; adminExists: boolean }> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");
  const { count, error } = await supabase
    .from("staff")
    .select("id", { count: "exact", head: true });
  if (error) throw new Error(error.message);
  const total = count ?? 0;
  if (total > 0) return { seeded: false, adminExists: true };

  const seed = seedAdminCredentials();
  if (
    !seed.password ||
    normalizeUsername(username) !== seed.username ||
    password !== seed.password
  ) {
    return { seeded: false, adminExists: false };
  }

  const passwordHash = await hashPassword(password);
  const { error: insertError } = await supabase.from("staff").insert({
    username: seed.username,
    name: seed.name,
    role: "admin",
    password_hash: passwordHash,
    active: true,
  });
  if (insertError && insertError.code !== "23505") {
    throw new Error(insertError.message);
  }
  return { seeded: !insertError, adminExists: true };
}

export async function findStaffByUsername(username: string): Promise<(StaffRow & { password_hash: string }) | null> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await supabase
    .from("staff")
    .select("id, username, name, role, active, last_login_at, created_at, password_hash")
    .eq("username", normalizeUsername(username))
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as (StaffRow & { password_hash: string }) | null) ?? null;
}

export async function listStaff(): Promise<Staff[]> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await supabase
    .from("staff")
    .select("id, username, name, role, active, last_login_at, created_at")
    .order("role", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return ((data ?? []) as StaffRow[]).map(toStaff).sort((a, b) => {
    if (a.role !== b.role) return a.role === "admin" ? -1 : 1;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export type StaffMutation =
  | { ok: true; staff: Staff }
  | { ok: false; status: number; error: string };

function usernameTakenMessage() {
  return "That username is already taken. Pick another one.";
}

export async function createOrganizer(input: {
  username: string;
  name: string;
  password: string;
}): Promise<StaffMutation> {
  const usernameError = validateUsername(input.username);
  if (usernameError) return { ok: false, status: 400, error: usernameError };
  const nameError = validateName(input.name);
  if (nameError) return { ok: false, status: 400, error: nameError };
  const passwordError = validatePassword(input.password);
  if (passwordError) return { ok: false, status: 400, error: passwordError };

  const supabase = getSupabase();
  if (!supabase) return { ok: false, status: 503, error: "Supabase is not configured on this server." };

  const passwordHash = await hashPassword(input.password);
  const { data, error } = await supabase
    .from("staff")
    .insert({
      username: normalizeUsername(input.username),
      name: input.name.trim(),
      role: "organizer",
      password_hash: passwordHash,
      active: true,
    })
    .select("id, username, name, role, active, last_login_at, created_at")
    .single();

  if (error) {
    if (error.code === "23505") return { ok: false, status: 409, error: usernameTakenMessage() };
    console.error("organizer create failed:", error.message);
    return { ok: false, status: 500, error: "Could not create the organizer right now. Please try again." };
  }
  return { ok: true, staff: toStaff(data as StaffRow) };
}

export async function updateOrganizer(
  id: string,
  patch: { username?: string; name?: string; password?: string; active?: boolean },
): Promise<StaffMutation> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, status: 503, error: "Supabase is not configured on this server." };

  const { data: existing, error: findError } = await supabase
    .from("staff")
    .select("id, role, active")
    .eq("id", id)
    .maybeSingle();
  if (findError) {
    console.error("organizer lookup failed:", findError.message);
    return { ok: false, status: 500, error: "Could not update the organizer right now. Please try again." };
  }
  if (!existing) return { ok: false, status: 404, error: "Organizer not found." };
  if (existing.role !== "organizer") {
    return { ok: false, status: 400, error: "Use Settings to change the main admin account." };
  }

  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.username !== undefined) {
    const usernameError = validateUsername(patch.username);
    if (usernameError) return { ok: false, status: 400, error: usernameError };
    update.username = normalizeUsername(patch.username);
  }
  if (patch.name !== undefined) {
    const nameError = validateName(patch.name);
    if (nameError) return { ok: false, status: 400, error: nameError };
    update.name = patch.name.trim();
  }
  if (patch.password) {
    const passwordError = validatePassword(patch.password);
    if (passwordError) return { ok: false, status: 400, error: passwordError };
    update.password_hash = await hashPassword(patch.password);
  }
  if (typeof patch.active === "boolean") update.active = patch.active;

  const { data, error } = await supabase
    .from("staff")
    .update(update)
    .eq("id", id)
    .select("id, username, name, role, active, last_login_at, created_at")
    .single();
  if (error) {
    if (error.code === "23505") return { ok: false, status: 409, error: usernameTakenMessage() };
    console.error("organizer update failed:", error.message);
    return { ok: false, status: 500, error: "Could not update the organizer right now. Please try again." };
  }

  // A password reset or a disabled account ends every existing session at once.
  if (patch.password || patch.active === false) {
    await supabase.from("sessions").delete().eq("staff_id", id);
  }
  return { ok: true, staff: toStaff(data as StaffRow) };
}

export async function deleteOrganizer(id: string): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, status: 503, error: "Supabase is not configured on this server." };
  const { data: existing, error: findError } = await supabase
    .from("staff")
    .select("id, role")
    .eq("id", id)
    .maybeSingle();
  if (findError) {
    console.error("organizer lookup failed:", findError.message);
    return { ok: false, status: 500, error: "Could not delete the organizer right now. Please try again." };
  }
  if (!existing) return { ok: false, status: 404, error: "Organizer not found." };
  if (existing.role !== "organizer") {
    return { ok: false, status: 400, error: "The main admin account cannot be deleted." };
  }
  // Remove the organizer's sessions explicitly instead of relying only on the
  // foreign-key cascade, so a disabled/deleted account is signed out at once.
  const { error: sessionError } = await supabase.from("sessions").delete().eq("staff_id", id);
  if (sessionError) {
    console.error("organizer session cleanup failed:", sessionError.message);
    return { ok: false, status: 500, error: "Could not delete the organizer right now. Please try again." };
  }
  const { error } = await supabase.from("staff").delete().eq("id", id);
  if (error) {
    console.error("organizer delete failed:", error.message);
    return { ok: false, status: 500, error: "Could not delete the organizer right now. Please try again." };
  }
  return { ok: true };
}

export async function updateAdminAccount(
  adminId: string,
  input: { username?: string; name?: string; currentPassword: string; newPassword?: string },
): Promise<StaffMutation> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, status: 503, error: "Supabase is not configured on this server." };

  const { data: existing, error: findError } = await supabase
    .from("staff")
    .select("id, role, password_hash, username, name, active, last_login_at, created_at")
    .eq("id", adminId)
    .maybeSingle();
  if (findError) {
    console.error("admin account lookup failed:", findError.message);
    return { ok: false, status: 500, error: "Could not update the account right now. Please try again." };
  }
  if (!existing || existing.role !== "admin") {
    return { ok: false, status: 404, error: "Admin account not found." };
  }

  const valid = await verifyPassword(input.currentPassword ?? "", existing.password_hash);
  if (!valid) return { ok: false, status: 400, error: "Current password is wrong." };

  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  let changedSomething = false;

  if (input.username !== undefined) {
    const usernameError = validateUsername(input.username);
    if (usernameError) return { ok: false, status: 400, error: usernameError };
    const next = normalizeUsername(input.username);
    if (next !== existing.username) {
      update.username = next;
      changedSomething = true;
    }
  }
  if (input.name !== undefined) {
    const nameError = validateName(input.name);
    if (nameError) return { ok: false, status: 400, error: nameError };
    if (input.name.trim() !== existing.name) {
      update.name = input.name.trim();
      changedSomething = true;
    }
  }
  if (input.newPassword) {
    const passwordError = validatePassword(input.newPassword);
    if (passwordError) return { ok: false, status: 400, error: passwordError };
    update.password_hash = await hashPassword(input.newPassword);
    changedSomething = true;
  }

  if (!changedSomething) {
    return { ok: true, staff: toStaff(existing as StaffRow) };
  }

  const { data, error } = await supabase
    .from("staff")
    .update(update)
    .eq("id", adminId)
    .select("id, username, name, role, active, last_login_at, created_at")
    .single();
  if (error) {
    if (error.code === "23505") return { ok: false, status: 409, error: usernameTakenMessage() };
    console.error("admin account update failed:", error.message);
    return { ok: false, status: 500, error: "Could not update the account right now. Please try again." };
  }
  return { ok: true, staff: toStaff(data as StaffRow) };
}

export async function updateLastLogin(staffId: string) {
  const supabase = getSupabase();
  if (!supabase) return;
  await supabase
    .from("staff")
    .update({ last_login_at: new Date().toISOString() })
    .eq("id", staffId);
}
