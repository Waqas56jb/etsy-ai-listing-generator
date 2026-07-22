/**
 * PROMPTS.md §6 — server-side guardrails.
 *
 * The master workflow tells the model to respect Etsy's caps, but a model
 * can always overrun, and Etsy rejects the listing when it does. These
 * caps are applied to every generation regardless of what came back.
 */

export const TITLE_MAX_CHARS = 140
export const META_MAX_CHARS = 158

/**
 * Trim `text` to `max` characters, preferring a clean break. If a " | "
 * separator or a space sits in the last 20% of the allowance, cut there so
 * the result never ends mid-word or mid-keyword-phrase.
 */
export function clamp(text, max) {
  if (typeof text !== 'string' || text.length <= max) return text
  const cut = text.slice(0, max)
  const breakAt = Math.max(cut.lastIndexOf(' | '), cut.lastIndexOf(' '))
  return (breakAt > max * 0.8 ? cut.slice(0, breakAt) : cut)
    .replace(/[\s|,\-–—]+$/, '')
    .trim()
}

/** Apply every §6 cap to a parsed listing object. */
export function enforceLimits(listing) {
  return {
    ...listing,
    title: clamp(listing.title, TITLE_MAX_CHARS),
    meta_description: clamp(listing.meta_description, META_MAX_CHARS),
  }
}
