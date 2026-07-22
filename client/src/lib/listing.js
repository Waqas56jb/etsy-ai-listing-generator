/* ================================================================
   ListingPress — listing generation (mock AI)

   Identical logic to the original client/index.html demo build:
   the listing is assembled locally from the form values so the UI
   can be driven without a backend. When server.js is wired up this
   module is the single place to swap for a POST /api/generate call.
================================================================ */

export const DAY = 86400000

/* ---------- hero typing demo ---------- */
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

/* ---------- plans ---------- */
export const PLAN_META = {
  monthly: { label: 'Monthly member', limit: 50 },
  annual: { label: 'Annual member', limit: 100 },
  lifetime: { label: 'Lifetime member', limit: Infinity },
}

/* ---------- generation progress rows ---------- */
export const LOADING_STEPS = [
  'Uploading mockup securely…',
  'Analysing image with AI vision…',
  'Running the POD Launch Pro workflow…',
  'Writing title & 13 SEO tags…',
  'Polishing description & alt text…',
]

/* ---------- helpers ---------- */
const STOPWORDS = /\b(a|an|the|and|or|of|for|with)\b/gi

export function titleCase(s) {
  return s.replace(/\w\S*/g, (t) => t[0].toUpperCase() + t.slice(1).toLowerCase())
}

/* ---------- the listing builder ---------- */
export function buildListing(d) {
  const themeBits = d.theme
    ? d.theme
        .split(/[·,|]/)
        .map((s) => s.trim())
        .filter(Boolean)
    : []
  const themeMain = themeBits[0] || `${d.colors} ${d.type}`
  const audience = /mom|mama|mother/i.test(d.theme)
    ? 'for Her'
    : /dad|father/i.test(d.theme)
      ? 'for Him'
      : 'Gift Idea'

  const title =
    titleCase(`${themeMain} ${d.type} ${d.size.split(',')[0] || ''}`).trim() +
    ` | ${titleCase(themeBits[1] || d.material + ' ' + d.type)} | ${titleCase(themeMain)} ${audience} | ${titleCase(d.colors)} ${d.type} | Handmade ${d.type} ${d.variants ? 'in ' + d.variants : ''}`
      .replace(/\s+/g, ' ')
      .slice(0, 140)

  const tags = [
    ...new Set([
      `${themeMain} ${d.type}`.toLowerCase(),
      `${themeMain} gift`.toLowerCase(),
      `${d.colors.split(',')[0].trim()} ${d.type}`.toLowerCase(),
      `${d.material} ${d.type}`.toLowerCase(),
      `${d.type} ${audience}`.toLowerCase(),
      `cute ${d.type}`.toLowerCase(),
      `${themeBits[1] || 'minimalist design'}`.toLowerCase(),
      `${d.type} ${d.size.split(',')[0] || ''}`.trim().toLowerCase(),
      'handmade gift',
      'birthday gift idea',
      'trending 2026',
      `${themeMain} lover`.toLowerCase(),
      'etsy bestseller style',
    ]),
  ]
    .map((t) => t.replace(STOPWORDS, '').replace(/\s+/g, ' ').trim().slice(0, 20))
    .filter(Boolean)
    .slice(0, 13)

  const description = `✨ ${titleCase(themeMain)} ${d.type} — designed to be loved (and reordered)

Meet your new favourite ${d.type.toLowerCase()}: featuring a ${d.theme || `beautiful ${d.colors.toLowerCase()} design`}, printed with vibrant, long-lasting inks on premium ${d.material.toLowerCase()}.

WHY YOU'LL LOVE IT
• Premium ${d.material.toLowerCase()} construction — made to last
• Available in: ${d.variants || d.size}
• Colours: ${d.colors}
• Crisp, fade-resistant print quality

PERFECT FOR
Birthdays, holidays, thank-you gifts, or a well-deserved treat for yourself. If you know a ${themeMain.toLowerCase()} fan, this is the gift that gets photographed and posted.

CARE INSTRUCTIONS
${
  /mug|cup/i.test(d.type)
    ? 'Dishwasher and microwave safe. For longest print life, hand wash gently.'
    : /shirt|hoodie|tote|pillow/i.test(d.type)
      ? 'Machine wash cold, inside out. Tumble dry low. Do not iron directly on the print.'
      : 'Keep away from direct sunlight and moisture to preserve colours.'
}

SHIPPING
Made to order just for you and shipped with tracking. Please allow 2–5 business days for production.

Questions? Message us any time — we usually reply within a few hours. 💌`

  const meta =
    `${titleCase(themeMain)} ${d.type.toLowerCase()} in ${d.colors.toLowerCase()} ${d.material.toLowerCase()}. Available in ${d.variants || d.size}. Fast production, tracked shipping. The perfect ${audience.toLowerCase()}.`.slice(
      0,
      158,
    )

  const alt = `${titleCase(d.colors)} ${d.material.toLowerCase()} ${d.type.toLowerCase()} featuring ${d.theme || themeMain} design, shown in ${d.size.split(',')[0] || d.size}`

  return { title, description, tags, meta, alt }
}

/* ---------- seeded demo history ---------- */
export function seedHistory() {
  const now = Date.now()
  return [
    {
      id: 1,
      product: 'Mug',
      title: 'Plant Mom Mug 11oz | Botanical Coffee Cup | Plant Lover Gift',
      created: now - 2 * DAY,
    },
    {
      id: 2,
      product: 'T-shirt',
      title: 'Retro Sunset Tee | Vintage 70s Graphic Shirt | Unisex Soft Cotton',
      created: now - 3 * DAY,
    },
    {
      id: 3,
      product: 'Tote bag',
      title: 'Book Lover Tote | Canvas Library Bag | Bookish Gift for Readers',
      created: now - 5 * DAY,
    },
    {
      id: 4,
      product: 'Art print',
      title: 'Boho Line Art Print | Minimalist Wall Decor | Neutral Home Poster',
      created: now - 6 * DAY,
    },
  ]
}
