import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Reads a server-only secret from the Node environment, falling back to the
 * Cloudflare Worker bindings when running on Cloudflare. Works in `next dev`
 * (plain Node, values come from .env.local) and on the deployed Worker
 * (values come from `wrangler secret put`).
 */
export function readEnv(name: string): string | undefined {
  const fromProcess = process.env[name];
  if (typeof fromProcess === "string" && fromProcess.trim()) return fromProcess.trim();

  try {
    const ctx = getCloudflareContext();
    const value = (ctx.env as unknown as Record<string, unknown>)[name];
    if (typeof value === "string" && value.trim()) return value.trim();
  } catch {
    // Outside the Worker runtime (next dev / next build) there is no context.
  }
  return undefined;
}
