# ListingPress — POD Launch Pro

Secure, members-only AI Etsy listing generator.

```
client/index.html      → landing + login + signup + dashboard (single file, demo-ready)
admin/admin.html       → admin console (users, limits, workflow editor, webhook log)
server/server.js       → Node.js API (auth, generation, Systeme.io webhooks, retention cron)
database/schema.sql    → complete Supabase schema (tables, RLS, triggers, seed)
```

## Demo (no setup)
Open `client/index.html` and `admin/admin.html` directly in a browser.
Both run in demo mode with mock data — log in with any email/password.

## Production setup (15 minutes)

1. **Supabase** — create a project, open SQL Editor, paste and run `database/schema.sql`.
2. **Server** —
   ```bash
   cd server
   npm install
   cp .env.example .env   # fill in the values below
   npm start
   ```
   `.env`:
   ```
   PORT=3001
   SUPABASE_URL=https://xxxx.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=...        # Supabase → Settings → API (server only!)
   OPENAI_API_KEY=sk-...
   SYSTEME_WEBHOOK_SECRET=whsec_...     # any strong random string
   ADMIN_EMAILS=you@yourdomain.com
   CLIENT_ORIGIN=https://your-frontend-domain
   ```
3. **Client** — in `client/index.html`, set `const API_BASE = "https://your-api-domain"`.
   Deploy `client/` to Vercel, `server/` to Railway.
4. **Systeme.io** — Settings → Webhooks → add
   `https://your-api-domain/api/webhooks/systeme` with the same secret.
5. **Make yourself admin** — run the commented `update profiles ...` line at the
   bottom of `schema.sql` with your email.

## Security model
- OpenAI key + hidden workflow live only on the server (DB table with **no** client RLS policy).
- Access is enforced in `requireAuth` middleware on every API call — no URL bypass.
- Uploaded images are processed in memory and never written to disk; a retention
  sweep also deletes listings older than 7 days and any stored file older than 24h.
