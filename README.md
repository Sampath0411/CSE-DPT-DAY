# CSE 2K27 fest site

Standalone Next.js 16 + React 19 site for CSE 2K27 (Dept. of CS&SE, AUCE), with React Bits components, a mock public data set and a built-in admin panel for editing the hero title, events, Wall of Fame and core team.

Live on Cloudflare Workers: https://cse-2027.sampathlox.workers.dev

## Local development

```bash
npm install
npm run dev        # http://localhost:3000
npm run build
npm run start      # production server on port 3000
```

Admin panel: `/admin`. Locally the default password is `cse2k27`. Set `ADMIN_PASSWORD` in the environment to change it; the default-password hint on the login screen hides automatically once it is set. Optionally set `ADMIN_SECRET` to sign session cookies with your own key.

## Where content lives

- **Plain Node (`next start`, VPS):** `data/content.json`. Missing files are created from the bundled defaults; corrupt files are never overwritten and fall back to the bundled defaults.
- **Cloudflare Workers:** the Worker filesystem is read-only, so saved content lives in the `CONTENT_KV` KV namespace (key `content`). Before the first admin save the site renders the bundled `data/content.json`.
- **`next dev`:** uses the local Cloudflare binding simulation (`.wrangler/state`) when available, otherwise the JSON file.

Admin API: `GET/PUT /api/admin/content`, `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/session`. Writes require the HMAC-signed `cse_admin_session` cookie.

## Cloudflare deployment

The repo is wired for OpenNext (`open-next.config.ts`, `wrangler.jsonc`):

```bash
npm run deploy     # opennextjs-cloudflare build && deploy
```

Setup notes:

- Worker name `cse-2027`; the `WORKER_SELF_REFERENCE` service binding must use the same name.
- KV namespace `CONTENT_KV` is bound in `wrangler.jsonc`.
- Worker secrets: `ADMIN_PASSWORD` (required for production) and `ADMIN_SECRET` (recommended). Set them with `npx wrangler secret bulk` or the Cloudflare dashboard. Secrets persist across deploys.
- If the Cloudflare Git integration runs `npx wrangler deploy`, Wrangler detects OpenNext and runs the OpenNext build/deploy automatically.

## Routes

`/`, `/events`, `/events/[slug]`, `/register`, `/admin`, plus the admin API routes under `/api/admin/`. Public pages are dynamic and read the current content on every request.

## Notes

- Registration is a mock flow that issues a pass code on the client; nothing is submitted or stored.
- Schedule, FAQ, sponsors and arena chips are static in `src/data/site.ts`.
- Content preview uses mock data.
