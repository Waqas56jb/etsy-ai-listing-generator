/**
 * ============================================================
 * ListingPress — end-to-end smoke test
 *
 *   npm start          (in one terminal)
 *   npm run smoke      (in another)
 *
 * Exercises every route against the REAL Supabase project and the
 * REAL OpenAI API, then cleans up the user it created.
 * ============================================================
 */
import crypto from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import pg from 'pg'
import { createClient } from '@supabase/supabase-js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '..', '.env') })

/* Supabase's newer sb_secret_* keys are not JWTs, so the raw /auth/v1/admin
   REST endpoints reject them. Always go through supabase-js for admin calls. */
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
)

const BASE = process.env.SMOKE_BASE || `http://localhost:${process.env.PORT || 3001}`
const EMAIL = `smoke.${Date.now()}@listingpress.test`
const PASSWORD = 'SmokeTest!2026'
const MOCKUP =
  'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=600&q=80'

let pass = 0
let fail = 0
let token = null
let userId = null

const ok = (m, extra = '') => { pass++; console.log(`  ✓ ${m}${extra ? ' — ' + extra : ''}`) }
const no = (m, extra = '') => { fail++; console.log(`  ✗ ${m}${extra ? ' — ' + extra : ''}`) }

async function req(method, p, { body, auth, form } = {}) {
  const headers = {}
  if (auth && token) headers.Authorization = 'Bearer ' + token
  let payload
  if (form) payload = form
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body) }
  const res = await fetch(BASE + p, { method, headers, body: payload })
  const text = await res.text()
  let json
  try { json = JSON.parse(text) } catch { json = { raw: text.slice(0, 300) } }
  return { status: res.status, json }
}

function sign(payloadString) {
  return crypto
    .createHmac('sha256', process.env.SYSTEME_WEBHOOK_SECRET)
    .update(payloadString)
    .digest('hex')
}

async function webhook(event) {
  const bodyString = JSON.stringify(event)
  const res = await fetch(BASE + '/api/webhooks/systeme', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-systeme-signature': sign(bodyString) },
    body: bodyString,
  })
  return { status: res.status, json: await res.json().catch(() => ({})) }
}

function db() {
  return new pg.Client({
    host: (process.env.PGPOOLER_HOST || '').replace('aws-0-', 'aws-1-'),
    port: 5432,
    user: process.env.PGPOOLER_USER,
    password: process.env.PGPASSWORD,
    database: 'postgres',
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 20000,
  })
}

/* ================================================================ */
console.log(`\nListingPress smoke test → ${BASE}`)
console.log(`test user: ${EMAIL}\n`)

/* ---------- 1. health ---------- */
console.log('[1] Health')
{
  const r = await req('GET', '/health')
  r.status === 200 && r.json.ok ? ok('GET /health', r.json.service) : no('GET /health', JSON.stringify(r.json))
}

/* ---------- 2. signup ---------- */
console.log('\n[2] Signup')
{
  const r = await req('POST', '/api/auth/signup', { body: { name: 'Smoke Tester', email: EMAIL, password: PASSWORD } })
  r.status === 200 ? ok('POST /api/auth/signup', r.json.message) : no('POST /api/auth/signup', `${r.status} ${JSON.stringify(r.json)}`)

  const weak = await req('POST', '/api/auth/signup', { body: { name: 'X', email: `weak.${Date.now()}@t.test`, password: 'abc' } })
  weak.status === 400 ? ok('short password rejected', weak.json.error) : no('short password rejected', `got ${weak.status} — 3-char password was ACCEPTED`)
}

/* ---------- 3. login ---------- */
console.log('\n[3] Login')
{
  const r = await req('POST', '/api/auth/login', { body: { email: EMAIL, password: PASSWORD } })
  if (r.status === 200 && r.json.token) { token = r.json.token; userId = r.json.user.id; ok('POST /api/auth/login', `status=${r.json.user.status}`) }
  else no('POST /api/auth/login', `${r.status} ${JSON.stringify(r.json)}`)

  const bad = await req('POST', '/api/auth/login', { body: { email: EMAIL, password: 'wrong-password' } })
  bad.status === 401 ? ok('wrong password rejected') : no('wrong password rejected', `got ${bad.status}`)
}

/* ---------- 4. access control before payment ---------- */
console.log('\n[4] Access control (pending_payment)')
{
  const r = await req('GET', '/api/usage', { auth: true })
  r.status === 403 ? ok('GET /api/usage blocked before payment', r.json.error) : no('GET /api/usage blocked before payment', `got ${r.status}`)

  const anon = await req('GET', '/api/usage')
  anon.status === 401 ? ok('no token → 401 (no URL bypass)') : no('no token → 401', `got ${anon.status}`)
}

/* ---------- 5. Systeme.io webhook: grant ---------- */
console.log('\n[5] Systeme.io webhook — grant')
{
  const bad = await fetch(BASE + '/api/webhooks/systeme', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-systeme-signature': 'deadbeef' },
    body: JSON.stringify({ type: 'sale.completed', customer: { email: EMAIL }, product: { plan: 'monthly' } }),
  })
  bad.status === 401 ? ok('bad signature rejected') : no('bad signature rejected', `got ${bad.status}`)

  const r = await webhook({ type: 'sale.completed', customer: { email: EMAIL }, product: { plan: 'monthly' } })
  r.status === 200 ? ok('sale.completed accepted') : no('sale.completed accepted', `${r.status} ${JSON.stringify(r.json)}`)

  const u = await req('GET', '/api/usage', { auth: true })
  u.status === 200 ? ok('access granted after purchase', `plan=${u.json.plan} used=${u.json.used}/${u.json.limit}`) : no('access granted after purchase', `${u.status} ${JSON.stringify(u.json)}`)
}

/* ---------- 6. generation (real OpenAI) ---------- */
console.log('\n[6] Generation — real OpenAI call')
let listingId = null
{
  const imgRes = await fetch(MOCKUP)
  const buf = Buffer.from(await imgRes.arrayBuffer())
  console.log(`  · mockup downloaded (${(buf.length / 1024).toFixed(0)} KB)`)

  const fd = new FormData()
  fd.append('mockup', new Blob([buf], { type: 'image/jpeg' }), 'mug.jpg')
  fd.append('product_type', 'Mug')
  fd.append('size', '11oz, 15oz')
  fd.append('material', 'Ceramic')
  fd.append('colors', 'White')
  fd.append('variants', '11oz, 15oz')

  const t0 = Date.now()
  const r = await req('POST', '/api/generate', { auth: true, form: fd })
  const secs = ((Date.now() - t0) / 1000).toFixed(1)

  if (r.status === 200 && r.json.listing) {
    const l = r.json.listing
    listingId = l.id
    ok(`POST /api/generate (${secs}s)`, `remaining=${r.json.remaining}`)
    l.title ? ok('title', `${l.title.length} chars — "${l.title.slice(0, 62)}…"`) : no('title missing')
    l.description ? ok('description', `${l.description.length} chars`) : no('description missing')
    Array.isArray(l.tags) ? ok('tags', `${l.tags.length} — ${l.tags.slice(0, 4).join(', ')}…`) : no('tags not an array', JSON.stringify(l.tags))
    l.meta_description ? ok('meta_description', `${l.meta_description.length} chars`) : no('meta_description missing')
    l.alt_text ? ok('alt_text', `${l.alt_text.length} chars`) : no('alt_text missing')
    l.expires_at ? ok('expires_at set', new Date(l.expires_at).toISOString().slice(0, 10)) : no('expires_at missing')

    /* ---- PROMPTS.md rule compliance ---- */
    console.log('\n  — PROMPTS.md rule compliance —')
    l.title.length <= 140 ? ok('§6 title ≤ 140 chars', `${l.title.length}`) : no('§6 title ≤ 140 chars', `${l.title.length}`)
    l.meta_description.length <= 158 ? ok('§6 meta ≤ 158 chars', `${l.meta_description.length}`) : no('§6 meta ≤ 158 chars', `${l.meta_description.length}`)
    l.title.includes(' | ') ? ok('rule 3 phrases separated by " | "') : no('rule 3 phrases separated by " | "')
    !/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(l.title) ? ok('rule 5 no emojis in title') : no('rule 5 no emojis in title')

    const tags = Array.isArray(l.tags) ? l.tags : []
    tags.length === 13 ? ok('rule 11 exactly 13 tags') : no('rule 11 exactly 13 tags', `got ${tags.length}`)
    const longTags = tags.filter((t) => t.length >= 20)
    longTags.length === 0 ? ok('rule 12 every tag under 20 chars', `longest ${Math.max(...tags.map((t) => t.length))}`) : no('rule 12 every tag under 20 chars', longTags.join(' / '))
    tags.every((t) => t === t.toLowerCase()) ? ok('rule 13 all lowercase') : no('rule 13 all lowercase', tags.filter((t) => t !== t.toLowerCase()).join(', '))
    new Set(tags).size === tags.length ? ok('rule 13 no duplicate tags') : no('rule 13 no duplicate tags')

    const heads = ["WHY YOU'LL LOVE IT", 'PERFECT FOR', 'CARE', 'SHIPPING']
    const missingHeads = heads.filter((h) => !l.description.includes(h))
    missingHeads.length === 0 ? ok('rule 8 all four description sections present') : no('rule 8 all four description sections present', `missing ${missingHeads.join(', ')}`)

    !/\b(AI|artificial intelligence|as an? (AI|language model)|prompt)\b/i.test(l.description + l.title)
      ? ok('rule 21 never mentions AI') : no('rule 21 never mentions AI')
    !/```|^#|\*\*/m.test(l.title + l.meta_description) ? ok('no markdown leaked into fields') : no('no markdown leaked into fields')
  } else no(`POST /api/generate (${secs}s)`, `${r.status} ${JSON.stringify(r.json)}`)
}

/* ---------- 7. listings + usage ---------- */
console.log('\n[7] Listings & usage')
{
  const r = await req('GET', '/api/listings', { auth: true })
  r.status === 200 && r.json.listings?.length ? ok('GET /api/listings', `${r.json.listings.length} row(s)`) : no('GET /api/listings', `${r.status} ${JSON.stringify(r.json).slice(0, 160)}`)

  if (listingId) {
    const one = await req('GET', `/api/listings/${listingId}`, { auth: true })
    one.status === 200 ? ok('GET /api/listings/:id') : no('GET /api/listings/:id', `${one.status}`)
  }

  const u = await req('GET', '/api/usage', { auth: true })
  u.status === 200 && u.json.used >= 1 ? ok('usage incremented', `used=${u.json.used}`) : no('usage incremented', JSON.stringify(u.json))
}

/* ---------- 8. admin ---------- */
console.log('\n[8] Admin routes')
{
  const c = db(); await c.connect()
  await c.query(`update public.profiles set role='admin' where email=$1`, [EMAIL])
  await c.end()

  const users = await req('GET', '/api/admin/users', { auth: true })
  users.status === 200 ? ok('GET /api/admin/users', `${users.json.users.length} profile(s)`) : no('GET /api/admin/users', `${users.status} ${JSON.stringify(users.json)}`)

  const stats = await req('GET', '/api/admin/stats', { auth: true })
  stats.status === 200 ? ok('GET /api/admin/stats', `active=${stats.json.activeUsers} listings=${stats.json.monthListings} events=${stats.json.recentEvents.length}`) : no('GET /api/admin/stats', `${stats.status}`)

  const wf = await req('GET', '/api/admin/workflow', { auth: true })
  wf.status === 200 && wf.json.workflow ? ok('GET /api/admin/workflow', `${wf.json.workflow.prompt_template.length} chars, model=${wf.json.workflow.model}`) : no('GET /api/admin/workflow', `${wf.status}`)

  const original = wf.json?.workflow?.prompt_template
  const put = await req('PUT', '/api/admin/workflow', { auth: true, body: { prompt_template: original + '\n\n<!-- smoke test edit -->', model: 'gpt-4o' } })
  put.status === 200 ? ok('PUT /api/admin/workflow (versioned save)') : no('PUT /api/admin/workflow', `${put.status} ${JSON.stringify(put.json)}`)

  if (original) await req('PUT', '/api/admin/workflow', { auth: true, body: { prompt_template: original, model: 'gpt-4o' } })

  const patch = await req('PATCH', `/api/admin/users/${userId}`, { auth: true, body: { custom_limit: 5 } })
  patch.status === 200 ? ok('PATCH /api/admin/users/:id (custom_limit)') : no('PATCH /api/admin/users/:id', `${patch.status}`)
}

/* ---------- 9. hidden workflow must never leak ---------- */
console.log('\n[9] Workflow secrecy')
{
  const rest = await fetch(`${process.env.SUPABASE_URL}/rest/v1/workflow_settings?select=*`, {
    headers: { apikey: process.env.SUPABASE_PUBLISHABLE_KEY, Authorization: 'Bearer ' + token },
  })
  const rows = await rest.json().catch(() => null)
  Array.isArray(rows) && rows.length === 0
    ? ok('workflow_settings invisible to a logged-in member via the public API')
    : no('workflow_settings LEAKED to member', JSON.stringify(rows).slice(0, 200))

  if (listingId) {
    const one = await req('GET', `/api/listings/${listingId}`, { auth: true })
    const blob = JSON.stringify(one.json)
    !/expert Etsy SEO copywriter|prompt_template|OUTPUT — return strict JSON/.test(blob)
      ? ok('no prompt text in the generation response')
      : no('prompt text LEAKED in the response')
  }
}

/* ---------- 10. webhook: revoke ---------- */
console.log('\n[10] Systeme.io webhook — revoke')
{
  const r = await webhook({ type: 'subscription.cancelled', customer: { email: EMAIL } })
  r.status === 200 ? ok('subscription.cancelled accepted') : no('subscription.cancelled accepted', `${r.status}`)

  const u = await req('GET', '/api/usage', { auth: true })
  u.status === 403 ? ok('access revoked after cancellation', u.json.error) : no('access revoked after cancellation', `got ${u.status} — user still has access`)
}

/* ---------- 11. failed payment → grace ---------- */
console.log('\n[11] Failed payment → 3-day grace')
{
  await webhook({ type: 'sale.completed', customer: { email: EMAIL }, product: { plan: 'monthly' } })
  const r = await webhook({ type: 'payment.failed', customer: { email: EMAIL } })
  r.status === 200 ? ok('payment.failed accepted') : no('payment.failed accepted', `${r.status}`)

  const c = db(); await c.connect()
  const { rows } = await c.query(`select status, grace_until from public.profiles where email=$1`, [EMAIL])
  await c.end()
  rows[0]?.status === 'grace' ? ok('profile moved to grace', `until ${new Date(rows[0].grace_until).toISOString().slice(0, 10)}`) : no('profile moved to grace', JSON.stringify(rows[0]))

  const u = await req('GET', '/api/usage', { auth: true })
  u.status === 200
    ? ok('grace period honoured — member still has access')
    : no('grace period honoured', `got ${u.status} — locked out immediately despite a 3-day grace window`)
}

/* ---------- 12. lifetime never revoked ---------- */
console.log('\n[12] Lifetime access is permanent')
{
  await webhook({ type: 'sale.completed', customer: { email: EMAIL }, product: { plan: 'lifetime' } })
  await webhook({ type: 'subscription.cancelled', customer: { email: EMAIL } })
  const u = await req('GET', '/api/usage', { auth: true })
  u.status === 200 ? ok('lifetime survives a cancellation event', `plan=${u.json.plan} limit=${u.json.limit ?? 'unlimited'}`) : no('lifetime survives a cancellation event', `got ${u.status}`)

  const c = db(); await c.connect()
  const { rows } = await c.query(`select plan, lifetime, status from public.profiles where email=$1`, [EMAIL])
  await c.end()
  rows[0]?.lifetime === true ? ok('lifetime flag persisted') : no('lifetime flag persisted', JSON.stringify(rows[0]))
}

/* ---------- 13. purchase-before-signup ---------- */
console.log('\n[13] Purchase before the account exists')
{
  const preEmail = `pre.${Date.now()}@listingpress.test`
  const r = await webhook({ type: 'sale.completed', customer: { email: preEmail }, product: { plan: 'lifetime' } })
  r.status === 200 ? ok('webhook accepted for an unknown email') : no('webhook accepted for an unknown email', `${r.status}`)

  const c = db(); await c.connect()
  const { rows } = await c.query(`select plan, status, lifetime from public.pending_access where email=$1`, [preEmail])
  rows.length
    ? ok('access parked in pending_access', `plan=${rows[0].plan} lifetime=${rows[0].lifetime}`)
    : no('access parked in pending_access', 'no row created — this is the main purchase→signup flow')

  const su = await req('POST', '/api/auth/signup', { body: { name: 'Pre Buyer', email: preEmail, password: PASSWORD } })
  su.status === 200 ? ok('signup after purchase succeeds', su.json.message) : no('signup after purchase succeeds', `${su.status} ${JSON.stringify(su.json)}`)

  const li = await req('POST', '/api/auth/login', { body: { email: preEmail, password: PASSWORD } })
  li.status === 200 && li.json.user.status === 'active'
    ? ok('purchase merged into the new account', `plan=${li.json.user.plan} status=${li.json.user.status}`)
    : no('purchase merged into the new account', `${li.status} plan=${li.json?.user?.plan} status=${li.json?.user?.status}`)

  const { rows: left } = await c.query(`select 1 from public.pending_access where email=$1`, [preEmail])
  left.length === 0 ? ok('pending_access row consumed at signup') : no('pending_access row consumed at signup', 'row still present')

  /* the merged account must actually be able to use the app */
  const preToken = li.json?.token
  if (preToken) {
    const u = await fetch(BASE + '/api/usage', { headers: { Authorization: 'Bearer ' + preToken } })
    u.status === 200 ? ok('pre-purchase member can use the app') : no('pre-purchase member can use the app', `got ${u.status}`)
  }

  /* cleanup */
  const { rows: dead } = await c.query(`select id from public.profiles where email=$1`, [preEmail])
  for (const d of dead) if (d.id) await supabaseAdmin.auth.admin.deleteUser(d.id).catch(() => {})
  await c.query(`delete from public.profiles where email=$1`, [preEmail])
  await c.query(`delete from public.pending_access where email=$1`, [preEmail])
  await c.end()
}

/* ---------- cleanup ---------- */
console.log('\n[cleanup]')
{
  const c = db(); await c.connect()
  const { rows } = await c.query(`select id from public.profiles where email=$1`, [EMAIL])
  await c.query(`delete from public.webhook_events where email like '%listingpress.test'`)
  await c.end()
  if (rows[0]?.id) {
    const { error } = await supabaseAdmin.auth.admin.deleteUser(rows[0].id)
    !error ? ok('test user deleted') : no('test user deleted', error.message)
  }
}

console.log(`\n${'='.repeat(52)}\n  passed ${pass}   failed ${fail}\n${'='.repeat(52)}\n`)
process.exit(fail ? 1 : 0)
