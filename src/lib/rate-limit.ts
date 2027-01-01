import { NextResponse, type NextRequest } from "next/server";
import { readEnv } from "@/lib/env";

export function clientIp(req: NextRequest) {
  return ipFromHeaders(req.headers);
}

export function ipFromHeaders(headers: { get(name: string): string | null }) {
  const cf = headers.get("cf-connecting-ip");
  if (cf) return cf;
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "local";
  const real = headers.get("x-real-ip");
  return real || "local";
}

export function createMemoryRateLimit(options: { windowMs: number; max: number }) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  function prune(now: number) {
    if (hits.size < 1000) return;
    for (const [key, value] of hits) {
      if (now > value.resetAt) hits.delete(key);
    }
  }

  return {
    isLimited(key: string) {
      const entry = hits.get(key);
      if (!entry) return false;
      if (Date.now() > entry.resetAt) {
        hits.delete(key);
        return false;
      }
      return entry.count >= options.max;
    },
    record(key: string) {
      const now = Date.now();
      const entry = hits.get(key);
      if (!entry || now > entry.resetAt) {
        hits.set(key, { count: 1, resetAt: now + options.windowMs });
      } else {
        entry.count += 1;
      }
      prune(now);
    },
    reset(key: string) {
      hits.delete(key);
    },
  };
}

/**
 * Rejects clear cross-site browser mutations while leaving server-to-server
 * calls (no Origin or Fetch Metadata headers) working. Modern browsers always
 * send Sec-Fetch-Site, which stays "same-origin" even behind the Pages proxy.
 * Older browsers fall back to comparing Origin with the request host, the
 * forwarded host, an optional PUBLIC_ORIGIN and the public Pages host.
 */
export function isCrossSiteRequest(req: NextRequest) {
  const site = req.headers.get("sec-fetch-site");
  if (site) {
    return site !== "same-origin" && site !== "none";
  }

  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    const originUrl = new URL(origin);
    if (originUrl.protocol !== "http:" && originUrl.protocol !== "https:") return true;
    const allowed = new Set<string>();
    for (const host of [
      req.headers.get("x-forwarded-host"),
      req.headers.get("host"),
      req.nextUrl.host,
    ]) {
      if (host) allowed.add(host.toLowerCase());
    }
    const publicOrigin = readEnv("PUBLIC_ORIGIN");
    if (publicOrigin) {
      try {
        allowed.add(new URL(publicOrigin).host.toLowerCase());
      } catch {
        // Ignore malformed configuration.
      }
    }
    allowed.add("cse-dpt.pages.dev");
    return !allowed.has(originUrl.host.toLowerCase());
  } catch {
    return true;
  }
}

export type JsonBodyResult =
  | { ok: true; body: Record<string, unknown> }
  | { ok: false; response: NextResponse };

/** Reads a JSON object body with a hard size cap so routes cannot be flooded. */
export async function readJsonBody(
  req: NextRequest,
  maxBytes = 16_000,
): Promise<JsonBodyResult> {
  const declared = Number(req.headers.get("content-length") || "");
  if (Number.isFinite(declared) && declared > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Payload is too large." }, { status: 413 }),
    };
  }

  let raw: string;
  try {
    raw = await req.text();
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Could not read the request body." },
        { status: 400 },
      ),
    };
  }
  if (raw.length > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Payload is too large." }, { status: 413 }),
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Invalid request body." }, { status: 400 }),
    };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Invalid request body." }, { status: 400 }),
    };
  }
  return { ok: true, body: parsed as Record<string, unknown> };
}

export function crossSiteBlocked() {
  return NextResponse.json({ error: "Request blocked." }, { status: 403 });
}
