/* ================================================================
   ListingPress — shared listing constants

   Listings are generated on the server (the hidden workflow + OpenAI)
   and returned by POST /api/generate — there is no client-side mock.
   This module only holds constants the UI needs.
================================================================ */

export const DAY = 86400000

/* ---------- hero typing demo (landing page only) ---------- */
export const demoTitle =
  'Plant Mom Mug 11oz | Botanical Coffee Cup | Plant Lover Gift | Cute Ceramic Mug for Her | Greenhouse Garden Tea Cup'

export const demoTags = [
  'plant mom mug',
  'plant lover gift',
  'botanical mug',
  'cute coffee cup',
  'gift for her',
  'garden lover',
  'ceramic mug 11oz',
]

/* ---------- plans (labels + fallback limits for display) ---------- */
export const PLAN_META = {
  monthly: { label: 'Monthly member', limit: 50 },
  annual: { label: 'Annual member', limit: 100 },
  lifetime: { label: 'Lifetime member', limit: Infinity },
}

/* ---------- generation progress rows shown while the server works ---------- */
export const LOADING_STEPS = [
  'Uploading mockup securely…',
  'Analysing image with AI vision…',
  'Running the POD Launch Pro workflow…',
  'Writing title & 13 SEO tags…',
  'Polishing description & alt text…',
]
