/**
 * ============================================================
 * ListingPress — install the master workflow prompt
 *
 *   npm run prompt:install            push prompts/master-workflow.txt live
 *   npm run prompt:install -- --check compare only, change nothing
 *
 * Reads PROMPTS.md section 3 (kept verbatim in
 * prompts/master-workflow.txt), validates that every {{variable}}
 * the server fills is present, then saves it as a new ACTIVE
 * version. The previous version stays in workflow_settings so
 * "Restore previous version" in the admin panel still works.
 * ============================================================
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import { createClient } from '@supabase/supabase-js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '..', '.env') })

const CHECK_ONLY = process.argv.includes('--check')
const FILE = path.join(__dirname, '..', 'prompts', 'master-workflow.txt')

/* every placeholder server.js substitutes in /api/generate */
const REQUIRED_VARS = [
  '{{product_type}}',
  '{{size}}',
  '{{material}}',
  '{{colors}}',
  '{{variants}}',
  '{{image_analysis}}',
]
const REQUIRED_KEYS = ['title', 'description', 'tags', 'meta_description', 'alt_text']

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
)

const prompt = fs.readFileSync(FILE, 'utf8').trim()
const model = process.env.OPENAI_MODEL || 'gpt-4o'

console.log(`\nmaster workflow — ${path.relative(process.cwd(), FILE)}`)
console.log(`  ${prompt.length} chars · model ${model}\n`)

/* ---- validate before touching anything ---- */
let bad = 0
for (const v of REQUIRED_VARS) {
  prompt.includes(v)
    ? console.log(`  ✓ ${v}`)
    : (bad++, console.log(`  ✗ ${v} — MISSING, the server cannot fill it`))
}
for (const k of REQUIRED_KEYS) {
  prompt.includes(k) ? null : (bad++, console.log(`  ✗ output key "${k}" is never mentioned`))
}
if (!/STRICT JSON|strict JSON/.test(prompt)) {
  bad++
  console.log('  ✗ prompt does not ask for strict JSON — JSON mode will still apply but the keys may drift')
}
if (bad) {
  console.error(`\n❌ ${bad} problem(s) — nothing was written.\n`)
  process.exit(1)
}
console.log('  ✓ all five output keys referenced\n')

/* ---- compare with what is live ---- */
const { data: live, error: readErr } = await supabase
  .from('workflow_settings')
  .select('id, prompt_template, model, created_at')
  .eq('active', true)
  .maybeSingle()

if (readErr) {
  console.error(`\n❌ could not read workflow_settings: ${readErr.message}\n`)
  process.exit(1)
}

if (live && live.prompt_template.trim() === prompt && live.model === model) {
  console.log('✅ the live workflow already matches this file — nothing to do.\n')
  process.exit(0)
}

console.log(
  live
    ? `live version: ${live.prompt_template.length} chars, model ${live.model}, saved ${new Date(live.created_at).toISOString().slice(0, 16).replace('T', ' ')}`
    : 'live version: none',
)

if (CHECK_ONLY) {
  console.log('\n--check given — the live workflow DIFFERS from this file. Nothing was written.\n')
  process.exit(1)
}

/* ---- install as a new active version ---- */
const { error: deErr } = await supabase
  .from('workflow_settings')
  .update({ active: false })
  .eq('active', true)
if (deErr) {
  console.error(`\n❌ could not retire the current version: ${deErr.message}\n`)
  process.exit(1)
}

const { data: saved, error: insErr } = await supabase
  .from('workflow_settings')
  .insert({ prompt_template: prompt, model, active: true })
  .select()
  .single()

if (insErr) {
  console.error(`\n❌ install failed: ${insErr.message}\n`)
  process.exit(1)
}

const { count } = await supabase
  .from('workflow_settings')
  .select('*', { count: 'exact', head: true })

console.log(`\n✅ installed as version ${saved.id}`)
console.log(`   ${count} version(s) in history — the previous one is still restorable\n`)
