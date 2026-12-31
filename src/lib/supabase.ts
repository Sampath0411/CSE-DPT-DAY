import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { readEnv } from "@/lib/env";

let cached: { url: string; key: string; client: SupabaseClient } | null = null;

/**
 * Server-only Supabase client. Uses the service role key, so this module must
 * never be imported from a client component.
 */
export function getSupabase(): SupabaseClient | null {
  const url = readEnv("SUPABASE_URL");
  const key = readEnv("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return null;

  if (!cached || cached.url !== url || cached.key !== key) {
    cached = {
      url,
      key,
      client: createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        global: { headers: { "x-application-name": "cse2k27" } },
      }),
    };
  }
  return cached.client;
}

export function hasSupabaseConfig() {
  return Boolean(readEnv("SUPABASE_URL") && readEnv("SUPABASE_SERVICE_ROLE_KEY"));
}
