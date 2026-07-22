/**
 * Unit checks for PROMPTS.md §6 — the server-side title/meta caps.
 *
 *   npm run test:limits
 *
 * A real generation rarely overruns, so these exercise the backstop with
 * deliberately oversized input.
 */
import { clamp, enforceLimits, TITLE_MAX_CHARS, META_MAX_CHARS } from '../lib/limits.js'

let pass = 0
let fail = 0
const t = (name, cond, detail = '') =>
  cond ? (pass++, console.log(`  ✓ ${name}${detail ? ' — ' + detail : ''}`))
       : (fail++, console.log(`  ✗ ${name}${detail ? ' — ' + detail : ''}`))

console.log('\nPROMPTS.md §6 — title/meta caps\n')

/* ---- under the limit is untouched ---- */
const short = 'Plant Mom Mug | Gift for Her'
t('short title passes through unchanged', clamp(short, 140) === short)

/* ---- exactly at the limit is untouched ---- */
const exact = 'x'.repeat(140)
t('title of exactly 140 chars is untouched', clamp(exact, 140) === exact, '140')

/* ---- overrun is trimmed ---- */
const longTitle =
  'Botanical Plant Mom Ceramic Coffee Mug | Modern Minimalist Greenhouse Garden Tea Cup | ' +
  'Thoughtful Gift for Her Birthday Christmas | White 11oz and 15oz Drinkware for Plant Lovers Everywhere'
const trimmed = clamp(longTitle, TITLE_MAX_CHARS)
t('long title trimmed to the cap', trimmed.length <= TITLE_MAX_CHARS, `${longTitle.length} → ${trimmed.length}`)
t('trimmed title does not end mid-word', !/\S$/.test(longTitle[trimmed.length] ?? ' ') || longTitle[trimmed.length] === ' ',
  `next char is "${(longTitle[trimmed.length] ?? '').replace(' ', '␣')}"`)
t('trimmed title has no trailing separator', !/[\s|,\-–—]$/.test(trimmed), JSON.stringify(trimmed.slice(-14)))

/* ---- meta ---- */
const longMeta =
  'Handmade white ceramic plant mom mug available in 11oz and 15oz sizes, dishwasher and microwave safe, ' +
  'printed with fade-resistant inks and shipped with tracking worldwide. Shop now and order today.'
const meta = clamp(longMeta, META_MAX_CHARS)
t('long meta trimmed to the cap', meta.length <= META_MAX_CHARS, `${longMeta.length} → ${meta.length}`)

/* ---- a single unbroken run still gets cut hard ---- */
const noSpaces = 'a'.repeat(300)
t('unbreakable string is still cut', clamp(noSpaces, 140).length === 140)

/* ---- enforceLimits applies both and preserves everything else ---- */
const out = enforceLimits({
  title: longTitle,
  description: 'body text',
  tags: ['plant mom mug', 'gift for her'],
  meta_description: longMeta,
  alt_text: 'A white ceramic mug on a wooden table.',
})
t('enforceLimits caps the title', out.title.length <= TITLE_MAX_CHARS)
t('enforceLimits caps the meta', out.meta_description.length <= META_MAX_CHARS)
t('enforceLimits leaves description untouched', out.description === 'body text')
t('enforceLimits leaves tags untouched', out.tags.length === 2)
t('enforceLimits leaves alt_text untouched', out.alt_text.startsWith('A white ceramic mug'))

/* ---- non-string input must not throw ---- */
let threw = false
try { enforceLimits({ title: undefined, meta_description: null }) } catch { threw = true }
t('missing fields do not throw', !threw)

console.log(`\n  passed ${pass}   failed ${fail}\n`)
process.exit(fail ? 1 : 0)
