import { getSupabase } from "@/lib/supabase";
import { sha256Hex } from "@/lib/password";

interface Bucket {
  count: number;
  resetAt: number;
}

// Per-isolate fallback used only when the database limiter cannot be reached,
// so rate limiting degrades safely instead of letting every request through.
const memory = new Map<string, Bucket>();

function memoryAllow(key: string, windowMs: number, max: number) {
  const now = Date.now();
  let bucket = memory.get(key);
  if (!bucket || now > bucket.resetAt) {
    bucket = { count: 0, resetAt: now + windowMs };
    memory.set(key, bucket);
  }
  if (bucket.count >= max) return false;
  bucket.count += 1;
  if (memory.size > 5000) {
    for (const [itemKey, value] of memory) {
      if (now > value.resetAt) memory.delete(itemKey);
    }
  }
  return true;
}

/**
 * Fixed-window rate limit shared across every Worker isolate through Supabase.
 * Keys are hashed before storage so raw IP addresses and emails are not kept.
 * Returns true when the request is allowed.
 */
export async function allowRate(
  rawKey: string,
  windowMs: number,
  max: number,
): Promise<boolean> {
  try {
    const supabase = getSupabase();
    if (supabase) {
      const key = await sha256Hex(rawKey);
      const { data, error } = await supabase.rpc("hit_rate_limit", {
        p_key: key,
        p_window_ms: windowMs,
        p_max: max,
      });
      if (!error && typeof data === "boolean") return data;
    }
  } catch {
    // Fall through to the in-memory limiter.
  }
  return memoryAllow(rawKey, windowMs, max);
}
