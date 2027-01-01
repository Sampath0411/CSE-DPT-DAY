import { headers } from "next/headers";
import { ipFromHeaders } from "@/lib/rate-limit";
import { allowRate } from "@/lib/durable-limit";

// Pass and certificate pages are looked up by code. Throttle per client IP in
// durable storage so codes cannot be enumerated by rapid guessing across
// Worker isolates.
export async function allowCodeLookup(kind: "pass" | "certificate"): Promise<boolean> {
  const store = await headers();
  const ip = ipFromHeaders(store).slice(0, 80);
  return allowRate(`lookup:${kind}:${ip}`, 5 * 60 * 1000, 120);
}
