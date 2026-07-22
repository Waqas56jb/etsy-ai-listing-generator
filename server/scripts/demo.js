/**
 * ============================================================
 * ListingPress — demo data
 *
 *   npm run demo:seed    create an admin + 7 sample members
 *   npm run demo:clear   remove everything this script created
 *
 * Every account it creates uses an @demo.test / @podlaunchpro.demo
 * address, so `demo:clear` can find and remove them safely without
 * touching real members.
 * ============================================================
 */
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import pg from 'pg'
import { createClient } from '@supabase/supabase-js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '..', '.env') })

const CLEAR = process.argv.includes('--clear')
const ADMIN_EMAIL = 'admin@podlaunchpro.demo'
const PASSWORD = 'DemoPass!2026'
const DOMAINS = ['@demo.test', '@podlaunchpro.demo']

const sb = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
)

const MEMBERS = [
  //  email                    name          plan        status       lifetime  limit  uses
  ['hannah.r@demo.test', 'Hannah R.', 'lifetime', 'active', true, null, 38],
  ['marcus.t@demo.test', 'Marcus T.', 'annual', 'active', false, null, 24],
  ['elif.k@demo.test', 'Elif K.', 'lifetime', 'active', true, null, 19],
  ['sofia.m@demo.test', 'Sofia M.', 'monthly', 'active', false, null, 11],
  ['tom.b@demo.test', 'Tom B.', 'monthly', 'inactive', false, null, 0],
  ['kaan.y@demo.test', 'Kaan Y.', 'monthly', 'grace', false, null, 6],
  ['priya.s@demo.test', 'Priya S.', 'annual', 'blocked', false, 150, 3],
]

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

const isDemo = (email) => DOMAINS.some((d) => email?.endsWith(d))

/** supabase-js is required here: sb_secret_* keys are not JWTs, so the raw
    /auth/v1/admin REST endpoints reject them with "bad_jwt". */
async function findUserByEmail(email) {
  let page = 1
  for (;;) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 })
    if (error || !data.users.length) return null
    const hit = data.users.find((u) => u.email === email)
    if (hit) return hit
    if (data.users.length < 200) return null
    page++
  }
}

async function createUser(email, name) {
  const { data, error } = await sb.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { name },
  })
  if (!error) return data.user.id
  if (!/already/i.test(error.message)) {
    console.log(`  ! ${email} — ${error.message}`)
    return null
  }
  const existing = await findUserByEmail(email)
  return existing?.id ?? null
}

/* ================================================================ */
async function clear() {
  const c = db()
  await c.connect()

  const { rows } = await c.query(
    `select id, email from public.profiles where ${DOMAINS.map((_, i) => `email like $${i + 1}`).join(' or ')}`,
    DOMAINS.map((d) => `%${d}`),
  )

  for (const r of rows) {
    const { error } = await sb.auth.admin.deleteUser(r.id)
    console.log(`  ${error ? '!' : '✓'} ${r.email}${error ? ' — ' + error.message : ''}`)
  }

  // deleting the auth user cascades to profiles/listings/usage_logs, but a
  // profile can outlive its user if it was created by hand — sweep those too
  await c.query(
    `delete from public.profiles where ${DOMAINS.map((_, i) => `email like $${i + 1}`).join(' or ')}`,
    DOMAINS.map((d) => `%${d}`),
  )
  await c.query(
    `delete from public.webhook_events where ${DOMAINS.map((_, i) => `email like $${i + 1}`).join(' or ')}`,
    DOMAINS.map((d) => `%${d}`),
  )
  await c.query(
    `delete from public.pending_access where ${DOMAINS.map((_, i) => `email like $${i + 1}`).join(' or ')}`,
    DOMAINS.map((d) => `%${d}`),
  )

  console.log(`\n✅ removed ${rows.length} demo account(s) and their events\n`)
  await c.end()
}

async function seed() {
  const c = db()
  await c.connect()

  const adminId = await createUser(ADMIN_EMAIL, 'Nigel W.')
  if (adminId)
    await c.query(
      `update public.profiles
          set role='admin', plan='lifetime', status='active', lifetime=true, full_name='Nigel W.'
        where id=$1`,
      [adminId],
    )
  console.log(`  ✓ admin — ${ADMIN_EMAIL} / ${PASSWORD}`)

  for (const [email, name, plan, status, lifetime, limit, uses] of MEMBERS) {
    const id = await createUser(email, name)
    if (!id) continue
    await c.query(
      `update public.profiles
          set full_name=$2, plan=$3, status=$4, lifetime=$5, custom_limit=$6
        where id=$1`,
      [id, name, plan, status, lifetime, limit],
    )
    await c.query(`delete from public.usage_logs where user_id=$1`, [id])
    for (let i = 0; i < uses; i++) {
      await c.query(
        `insert into public.usage_logs (user_id, model, tokens_used, created_at)
         values ($1, 'gpt-4o', $2, now() - ($3 || ' hours')::interval)`,
        [id, 1400 + ((i * 137) % 700), i * 9],
      )
    }
    console.log(`  ✓ ${name.padEnd(11)} ${plan.padEnd(9)} ${status.padEnd(9)} ${uses} listings`)
  }

  await c.query(
    `delete from public.webhook_events where ${DOMAINS.map((_, i) => `email like $${i + 1}`).join(' or ')}`,
    DOMAINS.map((d) => `%${d}`),
  )
  await c.query(`
    insert into public.webhook_events (event_type, email, action, detail, created_at) values
     ('sale.completed','sofia.m@demo.test','grant','plan=monthly', now() - interval '2 hours'),
     ('sale.completed','elif.k@demo.test','grant','plan=lifetime', now() - interval '9 hours'),
     ('subscription.cancelled','tom.b@demo.test','revoke','subscription.cancelled', now() - interval '1 day'),
     ('payment.failed','kaan.y@demo.test','suspend','grace 3d', now() - interval '2 days'),
     ('payment.recovered','kaan.y@demo.test','grant','payment recovered', now() - interval '2 days'),
     ('subscription.expired','marcus.t@demo.test','ignored','subscription.expired', now() - interval '4 days')`)

  console.log(`\n✅ demo data ready — sign in to the admin console as ${ADMIN_EMAIL}\n`)
  await c.end()
}

console.log(`\nListingPress demo data — ${CLEAR ? 'clearing' : 'seeding'}\n`)
await (CLEAR ? clear() : seed())
