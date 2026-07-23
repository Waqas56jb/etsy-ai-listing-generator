# ListingPress — admin console

React + Vite + Tailwind port of the original `admin/admin.html`. Unlike that
mock, every screen talks to the real ListingPress API.

```bash
npm install
npm run dev      # http://localhost:5174
npm run build    # → dist/
```

The API defaults to `http://localhost:3001`. Point it elsewhere with:

```bash
# admin/.env
VITE_API_BASE=https://your-api-domain
```

## Signing in

The console uses the same `/api/auth/login` route as members, then immediately
calls `/api/admin/stats` to prove the session carries admin rights — a member
token is rejected before the console renders. An account qualifies when either:

- its `profiles.role` is `admin`, or
- its email is listed in the server's `ADMIN_EMAILS`.

## What each tab does

| Tab | Endpoints |
| --- | --- |
| Overview | `GET /api/admin/stats`, `GET /api/admin/settings` — active/lifetime counts, listings and tokens this month, estimated spend, top members, live retention windows |
| Users | `GET/POST /api/admin/users`, `PATCH/DELETE /api/admin/users/:id` — search, filter, block, remove, per-user monthly limit |
| Workflow | `GET/PUT /api/admin/workflow`, `GET /api/admin/workflow/versions`, `POST /api/admin/workflow/restore/:id`, `POST /api/admin/workflow/test` |
| Systeme.io log | `GET /api/admin/stats` — webhook audit trail, endpoint URL to paste into Systeme.io |
| Settings | `GET/PUT /api/admin/settings` — default plan limits and retention windows |

## Workflow editing

The editor is the admin-facing half of [`server/PROMPTS.md`](../server/PROMPTS.md).
Clicking a variable chip inserts it at the cursor, and the tab warns if any of
the six `{{variables}}` the server substitutes have gone missing. Saving writes
a new row in `workflow_settings` and deactivates the previous one, so every
version stays restorable from the history table.

"Run test generation" executes the live prompt against a sample product with a
canned image description and shows the result **without saving it** — the check
[`PROMPTS.md`](../server/PROMPTS.md) §5 asks you to run after every edit.

## Responsive

`src/responsive.css` (loaded after `index.css`) is additive — the desktop
console (>1000px) is unchanged. On tablets and phones the sidebar becomes a
sticky top bar with the five tabs as a swipeable segmented control, the KPI
tiles reflow to a 2-up grid, wide tables scroll or — for the Users table —
collapse into a card list, and every form control is bumped to 16px so iOS
Safari doesn't zoom on focus. Safe-area insets, `100dvh` and `overflow-x: clip`
are handled the same way as the member app.

## Structure

```
admin/
├── index.html
├── tailwind.config.js       design tokens + the original 1000px breakpoint
├── legacy/admin.html        the original single-file console, kept for reference
└── src/
    ├── main.jsx
    ├── App.jsx              auth gate + tab shell
    ├── index.css            the full design system, ported to Tailwind
    ├── config.js            API_BASE
    ├── lib/                 storage.js · api.js (typed endpoint helpers)
    ├── context/             AuthContext · ToastContext
    ├── components/          Toast · Logo · Modal · Sidebar
    └── pages/               LoginGate · Overview · Users · Workflow ·
                             Webhooks · Settings
```
