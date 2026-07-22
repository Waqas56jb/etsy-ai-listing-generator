/**
 * ============================================================
 * ListingPress — schema migration
 *
 *   npm run migrate
 *
 * Runs db.sql against the Supabase Postgres instance. The whole
 * file is sent as one simple-query batch so Postgres itself parses
 * the dollar-quoted function bodies ($$ ... $$ and $wf$ ... $wf$)
 * — never split this file on ";".
 *
 * Tries the direct connection first (IPv6 on newer projects) and
 * falls back to the session-mode pooler for IPv4-only networks.
 * ============================================================
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import pg from 'pg'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '..', '.env') })

const SQL_FILE = path.join(__dirname, '..', 'db.sql')

/** every connection Supabase might accept, in order of preference */
function candidates() {
  const { PGHOST, PGPORT, PGDATABASE, PGUSER, PGPASSWORD, PGPOOLER_HOST, PGPOOLER_USER } =
    process.env

  const base = {
    database: PGDATABASE || 'postgres',
    password: PGPASSWORD,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 20000,
    // the seed + policies take a moment on a cold instance
    statement_timeout: 120000,
  }

  const list = [
    { label: 'direct', host: PGHOST, port: Number(PGPORT) || 5432, user: PGUSER, ...base },
  ]

  if (PGPOOLER_HOST && PGPOOLER_USER) {
    // session mode (5432) supports DDL; transaction mode (6543) does not
    list.push({
      label: 'pooler (session, aws-0)',
      host: PGPOOLER_HOST,
      port: 5432,
      user: PGPOOLER_USER,
      ...base,
    })
    list.push({
      label: 'pooler (session, aws-1)',
      host: PGPOOLER_HOST.replace('aws-0-', 'aws-1-'),
      port: 5432,
      user: PGPOOLER_USER,
      ...base,
    })
  }

  return list
}

async function connect() {
  const errors = []
  for (const cfg of candidates()) {
    const { label, ...conn } = cfg
    if (!conn.host) continue
    process.stdout.write(`→ trying ${label}: ${conn.user}@${conn.host}:${conn.port} … `)
    const client = new pg.Client(conn)
    try {
      await client.connect()
      console.log('connected')
      return { client, label }
    } catch (err) {
      console.log('failed')
      errors.push(`${label}: ${err.message}`)
      await client.end().catch(() => {})
    }
  }
  throw new Error('Could not reach Postgres.\n  ' + errors.join('\n  '))
}

async function main() {
  const sql = fs.readFileSync(SQL_FILE, 'utf8')
  console.log(`\nListingPress migration — ${path.relative(process.cwd(), SQL_FILE)} (${sql.length} bytes)\n`)

  const { client, label } = await connect()

  try {
    const { rows: [who] } = await client.query(
      'select current_database() db, current_user usr, version() ver',
    )
    console.log(`   ${who.db} as ${who.usr}`)
    console.log(`   ${who.ver.split(' on ')[0]}\n`)

    console.log('→ applying db.sql …')
    await client.query(sql)
    console.log('  done\n')

    /* ---- report what now exists ---- */
    const { rows: tables } = await client.query(`
      select c.relname as table,
             c.relrowsecurity as rls,
             (select count(*) from pg_policy p where p.polrelid = c.oid) as policies,
             coalesce((select n_live_tup from pg_stat_user_tables s where s.relid = c.oid), 0) as rows
        from pg_class c
        join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r'
       order by c.relname`)

    console.log('Tables in public:')
    for (const t of tables) {
      console.log(
        `  ${t.table.padEnd(20)} rls=${String(t.rls).padEnd(5)} policies=${String(t.policies).padEnd(2)} rows≈${t.rows}`,
      )
    }

    const { rows: trig } = await client.query(`
      select tgname, relname
        from pg_trigger t join pg_class c on c.oid = t.tgrelid
       where not t.tgisinternal
       order by tgname`)
    console.log('\nTriggers:')
    trig.forEach((t) => console.log(`  ${t.tgname.padEnd(24)} on ${t.relname}`))

    const { rows: wf } = await client.query(
      'select id, model, active, length(prompt_template) len from public.workflow_settings',
    )
    console.log('\nworkflow_settings:')
    wf.forEach((w) => console.log(`  ${w.id}  model=${w.model}  active=${w.active}  prompt=${w.len} chars`))

    console.log(`\n✅ migration complete via ${label}\n`)
  } finally {
    await client.end().catch(() => {})
  }
}

main().catch((err) => {
  console.error('\n❌ migration failed\n' + err.message + '\n')
  process.exit(1)
})
