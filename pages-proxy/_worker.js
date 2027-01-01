// Public vanity host for the cse-dpt Worker.
// Serves the app at https://cse-dpt.pages.dev by forwarding every request to
// the Worker. All application logic, auth, cookies and Supabase access stay
// in the Worker; this only rewrites the upstream hostname.
const UPSTREAM_HOST = "cse-dpt.sampathlox.workers.dev";

export default {
  async fetch(request) {
    const url = new URL(request.url);
    url.protocol = "https:";
    url.hostname = UPSTREAM_HOST;
    url.port = "";

    const upstream = await fetch(url.toString(), {
      method: request.method,
      headers: request.headers,
      body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body,
      redirect: "manual",
    });

    const headers = new Headers(upstream.headers);
    const location = headers.get("location");
    if (location) {
      try {
        const next = new URL(location, url);
        if (next.hostname === UPSTREAM_HOST) {
          headers.set("location", `${next.pathname}${next.search}${next.hash}`);
        }
      } catch {
        // Leave relative or external locations untouched.
      }
    }

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers,
    });
  },
};
