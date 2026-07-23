# ListingPress — client

React + Vite + Tailwind port of the original single-file `client/index.html`.
Design, copy, animations and demo behaviour are unchanged.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # → dist/
npm run preview
```

## Structure

```
client/
├── index.html                  Vite entry (fonts + #root)
├── tailwind.config.js          design tokens + the original media queries
├── postcss.config.js
├── vite.config.js              "@" alias → src/
├── legacy/index.html           the original single-file app, kept for reference
└── src/
    ├── main.jsx                createRoot + HashRouter
    ├── App.jsx                 routes, scroll-to-top, auth gate, providers
    ├── index.css               the full design system, ported to Tailwind
    ├── config.js               API_BASE
    ├── lib/
    │   ├── storage.js          localStorage with in-memory fallback
    │   ├── api.js              apiPost()
    │   ├── clipboard.js        copyText() with execCommand fallback
    │   └── listing.js          buildListing(), plans, demo data
    ├── context/
    │   ├── ToastContext.jsx    useToast()
    │   ├── AuthContext.jsx     useAuth() — login / signup / logout
    │   └── ListingsContext.jsx useListings() — history + usage counter
    ├── components/
    │   ├── Toast.jsx
    │   ├── Logo.jsx
    │   ├── SectionLink.jsx     smooth-scrolling in-page anchor
    │   ├── landing/            Nav, Hero, Strip, HowItWorks, WhatYouGet,
    │   │                       SecuritySection, Gallery, Pricing,
    │   │                       Testimonials, Faq, BigCta, Footer
    │   ├── auth/AuthLayout.jsx
    │   └── dashboard/          Sidebar, UploadDrop, LoadingSteps,
    │                           ListingResults, GenerateTab, HistoryTab,
    │                           AccountTab
    └── pages/                  LandingPage, LoginPage, SignupPage,
                                DashboardPage
```

## Routes

`HashRouter` keeps the original URLs exactly as they were:

| URL | View |
| --- | --- |
| `#/` | Landing |
| `#/login` | Log in |
| `#/signup` | Sign up |
| `#/dashboard` | Dashboard (redirects to `#/login` without a session) |

In-page links (`How it works`, `Pricing`, …) scroll smoothly instead of
writing to `location.hash`, which the router now owns.

## Demo vs production

`src/config.js` reads `VITE_API_BASE`. Leave it unset and the app runs in
demo mode: any email + password logs you in and listings are built locally by
`src/lib/listing.js`. To hit the real backend:

```bash
# client/.env
VITE_API_BASE=https://your-backend.up.railway.app
```

## Styling

`tailwind.config.js` holds the design tokens from the original `:root`
(`ink`, `paper`, `magenta`, `cyan`, `amber`, `Fraunces` / `Albert Sans` /
`JetBrains Mono`, the `card` radius and shadow, and the four keyframes).

The original `@media (max-width: …)` breakpoints are registered as named
screens — `max-600`, `max-860`, `max-880`, `max-900`, `max-920`, `max-940`,
`max-960`, `max-1000`, `max-1020` — so responsive behaviour matches
one-for-one.

Tailwind's own `container` plugin is disabled: the project's `.container`
(`max-width: 1180px`) owns that class name.

## Responsive

`src/responsive.css` is loaded after `index.css` and is purely additive — the
desktop design (>1020px) stays pixel-identical, verified against
`legacy/index.html` (0 structural diff). Everything else is either a
cross-platform hardening default or lives inside a `max-width` media query.

- **iOS / Android**: `viewport-fit=cover` + `env(safe-area-inset-*)` for
  notched phones, `-webkit-tap-highlight-color` off, `-webkit-text-size-adjust`
  locked, inputs kept at 16px so iOS Safari never zooms on focus, `100dvh` on
  full-height surfaces (mobile only) so the collapsing address bar can't clip
  content, and `overflow-x: clip` (not `hidden`, which would break the sticky
  navs).
- **Dashboard** (≤1020px): the fixed sidebar becomes a sticky top app bar with
  the user menu top-right and the tabs as an equal-width segmented control; the
  two-up form rows stack; the history table becomes a card list on phones.
