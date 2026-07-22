# ListingPress — POD Launch Pro

Secure, members-only AI Etsy listing generator.

```
client/                → React + Vite + Tailwind member app (landing, auth, dashboard)
admin/                 → React + Vite + Tailwind admin console, wired to the API
server/server.js       → Node.js API (auth, generation, Systeme.io webhooks, retention cron)
server/db.sql          → complete Supabase schema (tables, RLS, triggers, seed)
server/PROMPTS.md      → every prompt the system uses
server/scripts/        → migrate · verify · smoke · prompt:install · demo
```

## Quick start

```bash
# --- backend ---
cd server
npm install
cp .env.example .env      # fill in Supabase, OpenAI and webhook values
npm run migrate           # applies db.sql to Supabase
npm run verify            # confirms every table, index, trigger and policy exists
npm start                 # http://localhost:3001

# --- member app (second terminal) ---
cd client && npm install && npm run dev     # http://localhost:5173

# --- admin console (third terminal) ---
cd admin && npm install && npm run dev      # http://localhost:5174
```

`CLIENT_ORIGIN` in `server/.env` must list **both** front ends, or the browser
blocks the admin console with a CORS error.

Want something to look at? `cd server && npm run demo:seed` creates an admin
(`admin@podlaunchpro.demo` / `DemoPass!2026`) plus seven members across every
plan and status. `npm run demo:clear` removes them again.

Check the whole stack end to end — this hits the real database and the real
OpenAI API, then deletes the user it created:

```bash
cd server && npm run smoke
```

## Server scripts

| Command | What it does |
| --- | --- |
| `npm start` | run the API |
| `npm run dev` | run the API with `--watch` |
| `npm run migrate` | apply `db.sql`; tries the direct connection, falls back to the session pooler |
| `npm run verify` | read-only audit of tables, columns, RLS policies, triggers, indexes and seed data |
| `npm run smoke` | 52-check end-to-end pass over every route, including PROMPTS.md rule compliance |
| `npm run prompt:install` | push `prompts/master-workflow.txt` live as a new active workflow version |
| `npm run prompt:check` | compare the file against the live workflow, change nothing |
| `npm run test:limits` | unit checks for the §6 title/meta caps |
| `npm run demo:seed` | create a demo admin + seven sample members |
| `npm run demo:clear` | remove every account the demo seeder created |

## Admin console

[`admin/`](admin/) is a React port of the original single-file console, and every
screen now talks to the API rather than mock data.

| Tab | What it reads / writes |
| --- | --- |
| Overview | active + lifetime counts, listings and tokens this month, estimated OpenAI spend, top members (30d), live retention windows |
| Users | search, filter by status, block/unblock, remove, per-user monthly limit, add a member manually |
| Workflow | the hidden prompt with variable chips, version history + restore, and a real test generation that is **not** saved |
| Systeme.io log | the `webhook_events` audit trail and the endpoint URL to paste into Systeme.io |
| Settings | default plan limits and retention windows, stored in `app_settings` |

Signing in uses the shared `/api/auth/login` route and then calls
`/api/admin/stats` to prove the session carries admin rights — a member token
never renders the console. An account qualifies when `profiles.role = 'admin'`
or its address is listed in `ADMIN_EMAILS`.

## Prompts

[`server/PROMPTS.md`](server/PROMPTS.md) is the reference for everything the
model is told — variables, the vision prompt, the master workflow, tone presets
and tuning notes. The pieces live here:

| Part | Where it runs from |
| --- | --- |
| §1 variables | `server.js` → the `.replaceAll()` block in `/api/generate` |
| §2 vision prompt | `server/prompts/vision.txt`, read at boot |
| §3 master workflow | `server/prompts/master-workflow.txt` → seeded by `db.sql`, live copy in `workflow_settings`, editable at runtime from Admin → Workflow |
| §4 tone presets | reference only — paste into line 1 from the admin panel |
| §5 model / temperature | `OPENAI_MODEL` + `OPENAI_TEMPERATURE` in `server/.env` |
| §6 guardrails | `server/lib/limits.js` → `enforceLimits()` |

Editing the workflow from the admin panel writes a new row in
`workflow_settings` and deactivates the old one, so every previous version stays
restorable. Keep each `{{variable}}` spelled exactly as documented — the server
substitutes on that literal text.

## Environment

Everything lives in `server/.env` — see `server/.env.example` for the template.

| Variable | Notes |
| --- | --- |
| `SUPABASE_URL` | project URL |
| `SUPABASE_PUBLISHABLE_KEY` | browser-safe key; used only for password sign-in |
| `SUPABASE_SECRET_KEY` | full access — **server only**, never expose |
| `PGHOST` / `PGPORT` / `PGUSER` / `PGPASSWORD` | direct Postgres, used by `npm run migrate` |
| `PGPOOLER_HOST` / `PGPOOLER_USER` | session-pooler fallback for IPv4-only networks |
| `OPENAI_API_KEY` | needs billing enabled, otherwise every generation returns `insufficient_quota` |
| `OPENAI_BASE_URL` | optional; point at Azure, a proxy, or a local test double |
| `SYSTEME_WEBHOOK_SECRET` | same value you paste into Systeme.io → Settings → Webhooks |
| `ADMIN_EMAILS` | comma-separated; these addresses reach `/api/admin/*` |
| `CLIENT_ORIGIN` | comma-separated list of allowed browser origins |

## Deploy

1. **Client** — set `VITE_API_BASE` to the API URL, deploy `client/` to Vercel.
2. **Server** — deploy `server/` to Railway with the same `.env` values.
3. **Systeme.io** — Settings → Webhooks → add `https://your-api-domain/api/webhooks/systeme`
   using `SYSTEME_WEBHOOK_SECRET`.
4. **Make yourself admin** — either add your address to `ADMIN_EMAILS`, or run the
   commented `update public.profiles …` statement at the bottom of `db.sql`.

## Access lifecycle

| Systeme.io event | Registered member | No account yet |
| --- | --- | --- |
| `sale.completed` / `subscription.started` | plan set, status `active` | parked in `pending_access` by email |
| `subscription.cancelled` / `.expired` | status `inactive` (lifetime untouched) | parked row dropped unless lifetime |
| `payment.failed` | status `grace`, 3-day window, access continues | parked row moved to `grace` |
| `payment.recovered` | status `active`, grace cleared | parked row reactivated |

`profiles.id` is a foreign key onto `auth.users`, so a purchase that lands before
the customer registers cannot be stored there. It waits in `pending_access` and
the `handle_new_user()` trigger merges it into the profile at signup — the
customer logs in already active.

## Security model

- The OpenAI key and the hidden workflow live only on the server. `workflow_settings`,
  `webhook_events`, `app_settings` and `pending_access` have RLS on with **no** client
  policies, so they are invisible to browsers even with a valid member token.
- Every API call passes through `requireAuth`, which re-reads the profile from the
  database — there is no URL to bypass and no client-trusted state.
- Lifetime members are flagged with a boolean column that cancellation events never clear.
- Uploaded images are processed in memory and never written to disk; an hourly sweep
  deletes listings past their 7-day expiry and any stored file older than 24h.
