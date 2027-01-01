import { headers } from "next/headers";
import { createMemoryRateLimit, ipFromHeaders } from "@/lib/rate-limit";

// Pass and certificate pages are looked up by code. Throttle per client IP so
// codes cannot be enumerated by rapid guessing.
const limiter = createMemoryRateLimit({ windowMs: 5 * 60 * 1000, max: 120 });

export async function allowCodeLookup(kind: "pass" | "certificate"): Promise<boolean> {
  const store = await headers();
  const key = `${kind}:${ipFromHeaders(store)}`;
  if (limiter.isLimited(key)) return false;
  limiter.record(key);
  return true;
}
