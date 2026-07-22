/**
 * ============================================================
 * ListingPress — schema verification
 *
 *   npm run verify
 *
 * Read-only. Confirms every table, column, index, trigger and
 * RLS policy db.sql is supposed to create actually exists, and
 * flags anything in the database that ListingPress does not own.
 * ============================================================
 */
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import pg from 'pg'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '..', '.env') })

const OWNED = [
  'profiles',
  'listings',
  'usage_logs',
  'workflow_settings',
  'webhook_events',
  'app_settings',
  'pending_access',
]

const EXPECTED_COLUMNS = {
  profiles: ['id', 'email', 'full_name', 'role', 'status', 'plan', 'lifetime', 'custom_limit', 'grace_until', 'created_at', 'updated_at'],
  listings: ['id', 'user_id', 'product_type', 'title', 'description', 'tags', 'meta_description', 'alt_text', 'created_at', 'expires_at'],
  usage_logs: ['id', 'user_id', 'listing_id', 'model', 'tokens_used', 'created_at'],
  workflow_settings: ['id', 'prompt_template', 'model', 'active', 'created_at'],
  webhook_events: ['id', 'event_type', 'email', 'action', 'detail', 'created_at'],
  app_settings: ['key', 'value', 'updated_at'],
  pending_access: ['email', 'plan', 'status', 'lifetime', 'grace_until', 'created_at', 'updated_at'],
}

function conn() {
  const { PGPOOLER_HOST, PGPOOLER_USER, PGPASSWORD, PGDATABASE } = process.env
  return new pg.Client({
    host: (PGPOOLER_HOST || '').replace('aws-0-', 'aws-1-'),
    port: 5432,
    user: PGPOOLER_USER,
    password: PGPASSWORD,
    database: PGDATABASE || 'postgres',
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 20000,
  })
}

const c = conn()
await c.connect()

let problems = 0
const fail = (m) => { problems++; console.log('  ✗ ' + m) }
const pass = (m) => console.log('  ✓ ' + m)

/* ---------- 1. tables + columns ---------- */
console.log('\n[1] ListingPress tables & columns')
const { rows: cols } = await c.query(
  `select table_name, column_name from information_schema.columns
    where table_schema='public' order by table_name, ordinal_position`,
)
for (const t of OWNED) {
  const have = cols.filter((r) => r.table_name === t).map((r) => r.column_name)
  if (!have.length) { fail(`${t} — MISSING`); continue }
  const missing = EXPECTED_COLUMNS[t].filter((x) => !have.includes(x))
  missing.length
    ? fail(`${t} — missing columns: ${missing.join(', ')}`)
    : pass(`${t} (${have.length} columns)`)
}

/* ---------- 2. RLS + policies ---------- */
console.log('\n[2] Row level security')
const { rows: rls } = await c.query(
  `select c.relname t, c.relrowsecurity on_,
          (select count(*) from pg_policy p where p.polrelid=c.oid) pол
     from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relkind='r' and c.relname = any($1)`,
  [OWNED],
)
for (const r of rls) {
  r.on_ ? pass(`${r.t} — RLS enabled, ${r['pол']} client policies`)
        : fail(`${r.t} — RLS OFF`)
}
const hidden = rls.filter((r) => ['workflow_settings', 'webhook_events', 'app_settings'].includes(r.t))
for (const h of hidden) {
  Number(h['pол']) === 0
    ? pass(`${h.t} — no client policies (invisible to browsers) ✔ by design`)
    : fail(`${h.t} — has ${h['pол']} client policies, the hidden workflow could leak`)
}

/* ---------- 3. triggers ---------- */
console.log('\n[3] Triggers')
const want = { profiles_touch: 'profiles', listings_expiry: 'listings', on_auth_user_created: 'users' }
const { rows: trg } = await c.query(
  `select tgname, relname from pg_trigger t join pg_class c on c.oid=t.tgrelid where not t.tgisinternal`,
)
for (const [name, tbl] of Object.entries(want)) {
  trg.find((r) => r.tgname === name && r.relname === tbl)
    ? pass(`${name} on ${tbl}`)
    : fail(`${name} on ${tbl} — MISSING`)
}

/* ---------- 4. indexes ---------- */
console.log('\n[4] Indexes')
const wantIdx = ['listings_user_idx', 'listings_expires_idx', 'usage_user_month_idx', 'one_active_workflow', 'webhook_email_idx']
const { rows: idx } = await c.query(`select indexname from pg_indexes where schemaname='public'`)
for (const i of wantIdx) {
  idx.find((r) => r.indexname === i) ? pass(i) : fail(`${i} — MISSING`)
}

/* ---------- 5. seed ---------- */
console.log('\n[5] Seed data')
const { rows: wf } = await c.query(`select model, active, length(prompt_template) n from workflow_settings where active`)
wf.length === 1 ? pass(`workflow_settings — 1 active row, model=${wf[0].model}, ${wf[0].n} chars`)
                : fail(`workflow_settings — expected 1 active row, found ${wf.length}`)

const { rows: st } = await c.query(`select key from app_settings where key in ('limits','retention')`)
st.length === 2 ? pass('app_settings — limits + retention seeded')
                : fail(`app_settings — expected limits+retention, found ${st.map((s) => s.key).join(',') || 'none'}`)

/* ---------- 6. tables ListingPress does NOT own ---------- */
console.log('\n[6] Other tables in this database')
const { rows: all } = await c.query(
  `select c.relname t, coalesce((select n_live_tup from pg_stat_user_tables s where s.relid=c.oid),0) n
     from pg_class c join pg_namespace nn on nn.oid=c.relnamespace
    where nn.nspname='public' and c.relkind='r' and not (c.relname = any($1)) order by n desc`,
  [OWNED],
)
if (!all.length) console.log('  (none — this project is dedicated to ListingPress)')
else {
  console.log('  ⚠ this Supabase project is shared with another application:')
  all.forEach((r) => console.log(`     ${r.t.padEnd(24)} ~${r.n} rows`))
}

console.log(problems ? `\n❌ ${problems} problem(s)\n` : '\n✅ schema verified — everything db.sql declares exists\n')
await c.end()
process.exit(problems ? 1 : 0)
