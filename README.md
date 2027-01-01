# CSE 2K27 fest site

Next.js 16 + React 19 site for CSE 2K27 (Department of CS&SE, AUCE), deployed on Cloudflare Workers as `cse-dpt`. Content, staff accounts, sessions and registrations live in Supabase. The public site is fully dark; printable certificate paper stays light by design.

Live: https://cse-dpt.pages.dev

## Features

- Public home, events listing, event detail, schedule, Wall of Fame, core team, FAQ, sponsors and arena sections.
- Dark public site and dark staff portals, with coral as the primary accent.
- Public registration with no student account: a QR pass is issued on submit, its code works immediately, and passes are delivered on WhatsApp from the admin QR desk.
- Team events show an invite link (`/join/[code]`) so teammates can join until `teamMax` is reached.
- Public pass lookup (`/pass`), public certificate verification (`/verify`), printable certificate and admin-only event-day live notice.
- Separate staff portals: `/admin` for the main admin and `/organizer` for organizers.
- Content editor for site text, announcement banner, events, schedule, Wall of Fame, core team, FAQ, sponsors, arenas, section copy, certificate text and site switches.
- Registration desk with search, event/status filters, check-in, QR scanner (camera, uploaded QR image or manual pass code), CSV export and bulk certificate printing.
- Admin-only Activity tab showing an audit log of registrations, check-ins, settings changes, content saves, QR sends and staff changes.
- Admin-only QR pass sender: one combined WhatsApp message per phone number covering every event/pass for that number, QR image via Web Share API on phones, desktop fallback with caption, `wa.me` chat link, PNG download and Mark as sent.

## Requirements

- Node.js 20+
- Supabase project with the schema in `supabase/schema.sql` applied
- Six server secrets (locally in `.env.local`, on Cloudflare as Worker secrets):
  - `SUPABASE_URL`
  - `SUPABASE_SERVICE_ROLE_KEY` (server-only; never expose to the browser)
  - `ADMIN_PASSWORD`
  - `ADMIN_SECRET`
  - `ADMIN_USERNAME`
  - `ADMIN_NAME`

`.env.local` is gitignored. Use `.env.example` as the template.

## Local development

```bash
npm install
npm run dev        # http://localhost:3000
npx tsc --noEmit   # type check
npm run build
npm run start      # production server on port 3000
```

If the Supabase host resolves incorrectly on your local network, fix DNS for that hostname (or use a Node `--import` DNS override) before starting the dev server.

## Staff accounts and permissions

- The main admin is created on the first `/admin` login when the `staff` table is empty, using `ADMIN_USERNAME` / `ADMIN_PASSWORD` / `ADMIN_NAME`.
- Passwords are stored as PBKDF2-SHA256 hashes (210,000 iterations for new hashes; older 100,000-iteration hashes still verify). Session tokens live in the `sessions` table, are peppered with `ADMIN_SECRET` and are set as HTTP-only cookies.
- Login, public registration, team join and pass/certificate lookups use durable fixed-window rate limits stored in Supabase (`rate_limits` table + `hit_rate_limit` function), so limits hold across Worker isolates. Keys are hashed before storage.
- Public pass codes are 8 characters (`CSE27-XXXXXXXX`, 40 bits); legacy 6-character codes still resolve. Lookup pages are `noindex` and throttled per IP.
- Team joins are applied atomically by the `join_team_teammate` database function so parallel joins cannot overwrite teammates or exceed `teamMax`.
- The legacy `students` and `student_sessions` tables and `registrations.student_id` column have been removed.
- Organizers sign in at `/organizer`. The main admin signs in at `/admin`; organizer accounts are rejected on the admin portal and vice versa.
- Disabling an organizer or resetting their password ends all their sessions.

| Capability | Admin | Organizer |
| --- | --- | --- |
| Edit all site content | Yes | Yes |
| Registration desk: search, filter, check-in, CSV | Yes | Yes |
| Bulk certificate printing | Yes | Yes |
| Create / edit / disable / delete organizers | Yes | No |
| Change site switches (pause registrations, public counts, certificate release) | Yes | No |
| Change the main admin account | Yes | No |
| Reset content to defaults | Yes | No |
| Send / mark QR passes as sent | Yes | No |
| Delete registrations | Yes | No |
| View activity log | Yes | No |

Content saves from either portal preserve the admin-only site switches.

## Registration rules

Fields are all mandatory: event, full name, registration number, phone number, email, and year of study (`1st year`, `2nd year`, `3rd year`, `4th year`, `PG / other`).

- One registration per student per event, enforced by unique email and registration number within each event.
- The same student can register for multiple events; "Register for another event" keeps their details.
- Team events use the admin-set `teamMax`; team name is required and optional teammate rows can be added up to `teamMax - 1`.
- Events can be individually opened or closed. A per-event `capacity` of `0` means unlimited seats; otherwise registration stops when full.
- The admin switch "Pause registrations" blocks all new sign-ups while existing passes, lookup and check-in keep working.
- "Show live counts publicly" controls whether registration counts and seats left appear on event cards, event pages and the register picker.

## Passes, certificates and QR sending

- Each registration gets a unique `CSE27-XXXXXXXX` pass code and QR image (older registrations keep their 6-character codes).
- `/pass` looks up a pass by code; `/pass/[code]` shows the participant, event, QR image and PNG download. Team passes also show the invite link and joined teammates.
- Certificates can be printed individually at `/certificate/[code]` and in bulk at `/certificates?event=<slug>` (one landscape A4 sheet per registration). Bulk sheets require staff login.
- Student certificate downloads stay gated until the admin turns on "Release certificates to students".
- The admin QR sender groups pending passes by normalized 10-digit phone number. One combined image and caption covers every pass for that phone number. Mark as sent records the send and updates the desk badges.

## Supabase

The schema in `supabase/schema.sql` creates:

- `content` - single JSON document holding site content and switches
- `staff` - main admin and organizer accounts
- `sessions` - hashed session tokens with expiry
- `registrations` - student registrations, unique per `(event_slug, email)` and `(event_slug, reg_number)`

Row-level security is enabled and all anon/authenticated access is revoked. The app talks to Supabase only from server-side route handlers and server components using the service role key.

## Cloudflare Workers

The project uses OpenNext (`open-next.config.ts`) and `wrangler.jsonc`:

- Worker name and `WORKER_SELF_REFERENCE` binding: `cse-dpt`
- No KV binding is needed; Supabase is the single source of truth.
- Worker secrets: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PASSWORD`, `ADMIN_SECRET`, `ADMIN_USERNAME`, `ADMIN_NAME`

```bash
# set or rotate secrets on the cse-dpt worker
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put ADMIN_SECRET
npx wrangler secret put ADMIN_USERNAME
npx wrangler secret put ADMIN_NAME

npm run deploy     # OpenNext build + deploy to cse-dpt
```

The public link is the Cloudflare Pages project `cse-dpt` at https://cse-dpt.pages.dev. Its `pages-proxy/_worker.js` forwards every request (including cookies, redirects and previews) to the `cse-dpt` Worker, so the visitor-facing hostname never shows the account subdomain. Redeploy it after Worker changes only if the proxy code changes:

```bash
npx wrangler pages deploy pages-proxy --project-name cse-dpt --branch main
```

`src/lib/env.ts` reads secrets from `process.env` first and then from the Cloudflare Worker bindings, so the same code works under `next dev`, `next start` and Workers.

## Routes and API

Public pages: `/`, `/events`, `/events/[slug]`, `/register`, `/pass`, `/pass/[code]`, `/certificate/[code]`, `/certificates` (staff only).

Staff pages: `/admin`, `/organizer`.

API routes:

- `POST /api/register`
- `GET /api/auth/session`, `POST /api/auth/login`, `POST /api/auth/logout`
- `GET /api/staff/content`, `PUT /api/staff/content`
- `GET /api/staff/registrations`, `PATCH /api/staff/registrations/[id]`, `DELETE /api/staff/registrations/[id]`
- `POST /api/staff/registrations/qr-sent`
- `GET /api/admin/organizers`, `POST /api/admin/organizers`, `PATCH /api/admin/organizers/[id]`, `DELETE /api/admin/organizers/[id]`
- `PUT /api/admin/settings`, `PUT /api/admin/account`, `POST /api/admin/reset`

## Notes

- Never commit `.env.local` or Supabase management tokens. Rotate any credential that has been shared outside the deployment secret store.
- The public site and portals are dark mode; the certificate sheet itself intentionally renders as light printable paper.
