import 'server-only'
/**
 * Site stats storage (§2–§4). Daily totals are written as one multi-row upsert per table per flush; the nightly
 * job purges yesterday's visitor hashes and salt, rolls old daily rows up into monthly totals, trims old monthly
 * totals and enforces the size cap. Only constants are interpolated with sql.raw; every value is a parameter.
 */
import { randomBytes } from 'node:crypto'
import { sql } from '@payloadcms/db-postgres'
import { CAP_AMBER, OTHER, STATS_TABLES } from './config'
import { landingValue, type Batch, type Dim } from './aggregate'
import { itemDays } from './items'

type Row = Record<string, unknown>
type Db = { execute: (q: ReturnType<typeof sql>) => Promise<unknown>; transaction: <T>(fn: (tx: { execute: (q: ReturnType<typeof sql>) => Promise<unknown> }) => Promise<T>) => Promise<T> }
let testDb: Db | null = null
/** Tests point the store at their own database connection. */
export function _useDb(d: Db | null) { testDb = d }
async function db(): Promise<Db> {
  if (testDb) return testDb
  const { getClient } = await import('../lib/data')
  return (await getClient()).db.drizzle as unknown as Db
}
async function rows<T = Row>(q: ReturnType<typeof sql>): Promise<T[]> {
  const r = (await (await db()).execute(q)) as unknown as { rows?: T[] }
  return r.rows ?? (r as unknown as T[])
}
/** Read-only queries for the dashboard (src/stats/report.ts). */
export const statsRows = rows

export type StatsSettings = { collect: boolean; dailyMonths: number; monthlyYears: number | 'forever'; capMb: number }

/* ---------- Writing a batch ---------- */

/** Writes one batch: new visitor keys first (to count visitors), then the daily totals. Returns rows written. */
export async function applyBatch(b: Batch): Promise<number> {
  const d = await db()
  const fresh = new Set<string>()
  if (b.seen.length) {
    for (let i = 0; i < b.seen.length; i += 1000) {
      const chunk = b.seen.slice(i, i + 1000)
      const res = (await d.execute(sql`insert into site_stats_seen (day, key) values ${sql.join(chunk.map((s) => sql`(${s.day}::date, ${s.key})`), sql`, `)} on conflict do nothing returning day::text as day, key`)) as unknown as { rows: { day: string; key: string }[] }
      for (const r of res.rows) fresh.add(`${r.day}|${r.key}`)
    }
  }
  // New visitors per row, keyed as the row is.
  const visitors = new Map<string, number>()
  const scope = (t: Batch['seen'][number]['target']) => (t.kind === 'page' ? `p|${t.path}` : t.kind === 'dim' ? `d|${t.dim}|${t.value}` : t.kind === 'event' ? `e|${t.event}|${t.path}` : `l|${t.source}|${t.path}`)
  for (const s of b.seen) {
    if (!fresh.has(`${s.day}|${s.key}`)) continue
    const k = `${s.day}|${scope(s.target)}`
    visitors.set(k, (visitors.get(k) ?? 0) + 1)
  }
  const people = (day: string, t: Batch['seen'][number]['target']) => visitors.get(`${day}|${scope(t)}`) ?? 0
  if (b.pages.length) await d.execute(sql`
    insert into site_stats_daily_pages (day, path, views, visitors) values
    ${sql.join(b.pages.map((p) => sql`(${p.day}::date, ${p.path}, ${p.views}, ${people(p.day, { kind: 'page', path: p.path })})`), sql`, `)}
    on conflict (day, path) do update set views = site_stats_daily_pages.views + excluded.views, visitors = site_stats_daily_pages.visitors + excluded.visitors`)
  if (b.dims.length) await d.execute(sql`
    insert into site_stats_daily_dims (day, dim, value, views, visitors) values
    ${sql.join(b.dims.map((x) => sql`(${x.day}::date, ${x.dim}, ${x.value}, ${x.views}, ${people(x.day, { kind: 'dim', dim: x.dim, value: x.value })})`), sql`, `)}
    on conflict (day, dim, value) do update set views = site_stats_daily_dims.views + excluded.views, visitors = site_stats_daily_dims.visitors + excluded.visitors`)
  if (b.events.length) await d.execute(sql`
    insert into site_stats_daily_events (day, path, event, count, visitors) values
    ${sql.join(b.events.map((e) => sql`(${e.day}::date, ${e.path}, ${e.event}, ${e.count}, ${people(e.day, { kind: 'event', path: e.path, event: e.event })})`), sql`, `)}
    on conflict (day, path, event) do update set count = site_stats_daily_events.count + excluded.count, visitors = coalesce(site_stats_daily_events.visitors, 0) + excluded.visitors`)
  if (b.landings.length) await d.execute(sql`
    insert into site_stats_daily_landings (day, source, path, views, visitors) values
    ${sql.join(b.landings.map((l) => sql`(${l.day}::date, ${l.source}, ${l.path}, ${l.views}, ${people(l.day, { kind: 'landing', source: l.source, path: l.path })})`), sql`, `)}
    on conflict (day, source, path) do update set views = site_stats_daily_landings.views + excluded.views, visitors = site_stats_daily_landings.visitors + excluded.visitors`)
  return b.pages.length + b.dims.length + b.events.length + b.landings.length
}

/** The values already stored today for a capped dimension (so the cap holds across restarts). */
export async function dimValues(day: string, dim: Dim): Promise<string[]> {
  return (await rows<{ value: string }>(sql`select value from site_stats_daily_dims where day = ${day}::date and dim = ${dim} and value <> ${OTHER}`)).map((r) => r.value)
}

/** The landings already stored today, for their own cap. */
export async function landingValues(day: string): Promise<string[]> {
  return (await rows<{ source: string; path: string }>(sql`select source, path from site_stats_daily_landings where day = ${day}::date and path <> ${OTHER}`)).map((r) => landingValue(r.source, r.path))
}

/* ---------- The daily salt ---------- */

/** Today's random salt for the visitor hash: created once, shared by every process, deleted by the nightly job. */
export async function saltFor(day: string): Promise<string> {
  const salt = randomBytes(32).toString('base64url')
  await (await db()).execute(sql`insert into site_stats_salt (day, salt) values (${day}::date, ${salt}) on conflict (day) do nothing`)
  return (await rows<{ salt: string }>(sql`select salt from site_stats_salt where day = ${day}::date`))[0]?.salt ?? salt
}

/* ---------- State and log ---------- */

export async function getState(key: string): Promise<string | null> {
  return (await rows<{ value: string }>(sql`select value from site_stats_state where key = ${key}`))[0]?.value ?? null
}
export async function setState(key: string, value: string): Promise<void> {
  await (await db()).execute(sql`insert into site_stats_state (key, value, updated_at) values (${key}, ${value}, now()) on conflict (key) do update set value = excluded.value, updated_at = now()`)
}
/** The Settings page's audit trail: nightly runs, exports and clears, with who did them. */
export async function log(kind: 'run' | 'clear' | 'export' | 'settings', who: string, detail: string): Promise<void> {
  await (await db()).execute(sql`insert into site_stats_log (kind, who, detail) values (${kind}, ${who.slice(0, 120)}, ${detail.slice(0, 2000)})`)
}
export async function recentLog(limit = 30): Promise<{ at: string; kind: string; who: string; detail: string }[]> {
  return rows(sql`select at::text as at, kind, who, detail from site_stats_log order by at desc limit ${limit}`)
}

/* ---------- Size ---------- */

export type TableSize = { table: string; rows: number; bytes: number }
export type SizeReport = { tables: TableSize[]; totalBytes: number; capBytes: number; level: 'ok' | 'amber' | 'red'; daily: { from: string | null; to: string | null }; monthly: { from: string | null; to: string | null } }

export async function sizeReport(capMb: number): Promise<SizeReport> {
  const list = sql.join(STATS_TABLES.map((t) => sql`${t}`), sql`, `)
  const t = await rows<{ table: string; rows: string; bytes: string }>(sql`
    select c.relname as table, greatest(coalesce(s.n_live_tup, 0), 0)::bigint as rows, pg_total_relation_size(c.oid)::bigint as bytes
    from pg_class c left join pg_stat_user_tables s on s.relid = c.oid
    where c.relkind = 'r' and c.relname in (${list})`)
  const byName = new Map(t.map((r) => [r.table, r]))
  const tables = STATS_TABLES.map((name) => ({ table: name, rows: Number(byName.get(name)?.rows ?? 0), bytes: Number(byName.get(name)?.bytes ?? 0) }))
  const totalBytes = tables.reduce((n, x) => n + x.bytes, 0), capBytes = capMb * 1024 * 1024
  const [dr] = await rows<{ from: string | null; to: string | null }>(sql`select min(day)::text as from, max(day)::text as to from site_stats_daily_dims where dim = 'site'`)
  const [mr] = await rows<{ from: string | null; to: string | null }>(sql`select min(month)::text as from, max(month)::text as to from site_stats_monthly_dims where dim = 'site'`)
  return { tables, totalBytes, capBytes, level: levelFor(totalBytes, capBytes), daily: dr ?? { from: null, to: null }, monthly: mr ?? { from: null, to: null } }
}
export const levelFor = (bytes: number, cap: number): SizeReport['level'] => (bytes >= cap ? 'red' : bytes >= cap * CAP_AMBER ? 'amber' : 'ok')

/* ---------- Roll-up, retention, clearing ---------- */

const DAILY = [
  { daily: 'site_stats_daily_pages', monthly: 'site_stats_monthly_pages', keys: 'path', sums: ['views', 'visitors'] },
  { daily: 'site_stats_daily_dims', monthly: 'site_stats_monthly_dims', keys: 'dim, value', sums: ['views', 'visitors'] },
  { daily: 'site_stats_daily_events', monthly: 'site_stats_monthly_events', keys: 'path, event', sums: ['count', 'visitors'] },
  { daily: 'site_stats_daily_landings', monthly: 'site_stats_monthly_landings', keys: 'source, path', sums: ['views', 'visitors'] },
] as const

/**
 * Moves daily rows before `cutoff` (a first of the month) into the monthly tables, adding to what's there, then
 * deletes them, all in one transaction. Monthly visitors are the sum of daily visitors ("visitor-days"): nobody
 * is followed across days. Returns the daily rows rolled up.
 */
export async function rollUpBefore(cutoff: string): Promise<number> {
  let moved = 0
  await (await db()).transaction(async (tx) => {
    for (const t of DAILY) {
      const sums = t.sums.map((c) => `sum(${c})`).join(', ')
      const set = t.sums.map((c) => `${c} = coalesce(${t.monthly}.${c} + excluded.${c}, ${t.monthly}.${c}, excluded.${c})`).join(', ')
      await tx.execute(sql`
        insert into ${sql.raw(t.monthly)} (month, ${sql.raw(t.keys)}, ${sql.raw(t.sums.join(', '))})
        select date_trunc('month', day)::date, ${sql.raw(t.keys)}, ${sql.raw(sums)} from ${sql.raw(t.daily)} where day < ${cutoff}::date
        group by 1, ${sql.raw(t.keys)}
        on conflict (month, ${sql.raw(t.keys)}) do update set ${sql.raw(set)}`)
      const r = (await tx.execute(sql`delete from ${sql.raw(t.daily)} where day < ${cutoff}::date`)) as unknown as { rowCount?: number }
      moved += r.rowCount ?? 0
    }
  })
  return moved
}

/** Deletes monthly totals for months before `cutoff`. */
export async function trimMonthlyBefore(cutoff: string): Promise<number> {
  let n = 0
  for (const t of DAILY) n += ((await (await db()).execute(sql`delete from ${sql.raw(t.monthly)} where month < ${cutoff}::date`)) as unknown as { rowCount?: number }).rowCount ?? 0
  return n
}

/** The oldest day still held in the daily tables, or null. */
export async function oldestDay(): Promise<string | null> {
  return (await rows<{ d: string | null }>(sql`select least((select min(day) from site_stats_daily_pages), (select min(day) from site_stats_daily_dims), (select min(day) from site_stats_daily_events))::text as d`))[0]?.d ?? null
}

/** Yesterday's (and older) visitor keys and salts: the "seen today" table is emptied at midnight (§2). */
export async function purgeBefore(day: string): Promise<number> {
  const d = await db()
  const r = (await d.execute(sql`delete from site_stats_seen where day < ${day}::date`)) as unknown as { rowCount?: number }
  await d.execute(sql`delete from site_stats_salt where day < ${day}::date`)
  return r.rowCount ?? 0
}

/** Gives freed space back to the disk, so the size panel and the cap see the change. Stats tables only. */
export async function compact(): Promise<void> {
  const d = await db()
  for (const t of STATS_TABLES) await d.execute(sql`vacuum (full, analyze) ${sql.raw(t)}`)
}

export type ClearRange = { from: string; to: string } | 'all'

/**
 * Clears site stats for a date range (daily rows in it, and monthly rows for months wholly inside it) or
 * everything. Stats tables only, plus `item_stats` views and uses for the range if asked. Never content.
 */
export async function clearStats(range: ClearRange, alsoItemStats: boolean): Promise<{ rows: number }> {
  const d = await db()
  let n = 0
  if (range === 'all') {
    for (const t of DAILY) {
      n += Number((await rows<{ n: string }>(sql`select count(*)::bigint as n from ${sql.raw(t.daily)}`))[0]?.n ?? 0) + Number((await rows<{ n: string }>(sql`select count(*)::bigint as n from ${sql.raw(t.monthly)}`))[0]?.n ?? 0)
    }
    await d.execute(sql`truncate ${sql.raw([...DAILY.flatMap((t) => [t.daily, t.monthly]), 'site_stats_seen'].join(', '))}`)
    if (alsoItemStats) await d.execute(sql`update item_stats set views = 0, uses = 0 where coalesce(views, 0) <> 0 or coalesce(uses, 0) <> 0`)
    return { rows: n }
  }
  await d.transaction(async (tx) => {
    for (const t of DAILY) {
      n += ((await tx.execute(sql`delete from ${sql.raw(t.daily)} where day between ${range.from}::date and ${range.to}::date`)) as unknown as { rowCount?: number }).rowCount ?? 0
      n += ((await tx.execute(sql`delete from ${sql.raw(t.monthly)} where month >= ${range.from}::date and (month + interval '1 month' - interval '1 day')::date <= ${range.to}::date`)) as unknown as { rowCount?: number }).rowCount ?? 0
    }
    await tx.execute(sql`delete from site_stats_seen where day between ${range.from}::date and ${range.to}::date`)
    if (alsoItemStats) await tx.execute(sql`update item_stats set views = 0, uses = 0 where day between ${range.from}::date and ${range.to}::date`)
  })
  return { rows: n }
}

/* ---------- Export ---------- */

const csvCell = (v: unknown) => {
  let s = v === null || v === undefined ? '' : String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}` // so a spreadsheet never treats a value as a formula
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
export const CSV_HEADER = 'section,granularity,period,item,event_or_source,views_or_count,visitors'

/**
 * The CSV export (§4: "export before clearing"): daily and monthly totals for a date range, a month at a time,
 * so a large export never sits in memory whole. Formula-like cells are prefixed so spreadsheets don't run them.
 */
export async function* exportCsv(from: string, to: string): AsyncGenerator<string> {
  yield `${CSV_HEADER}\n`
  const section = (dim: string) => (dim === 'site' ? 'site' : dim === 'referrer' ? 'referrers' : dim === 'device' ? 'devices' : dim === 'browser' ? 'browsers' : '404')
  const line = (cells: unknown[]) => `${cells.map(csvCell).join(',')}\n`
  for (const g of ['month', 'day'] as const) {
    const col = g === 'month' ? 'month' : 'day'
    const where = g === 'month'
      ? sql`month >= date_trunc('month', ${from}::date) and month <= ${to}::date`
      : sql`day between ${from}::date and ${to}::date`
    const suffix = g === 'month' ? 'monthly' : 'daily'
    for (const r of await rows<{ p: string; path: string; views: number; visitors: number }>(sql`select ${sql.raw(col)}::text as p, path, views, visitors from ${sql.raw(`site_stats_${suffix}_pages`)} where ${where} order by 1, views desc`))
      yield line(['pages', g, r.p, r.path, '', r.views, r.visitors])
    for (const r of await rows<{ p: string; dim: string; value: string; views: number; visitors: number }>(sql`select ${sql.raw(col)}::text as p, dim, value, views, visitors from ${sql.raw(`site_stats_${suffix}_dims`)} where ${where} order by 1, dim, views desc`))
      yield line([section(r.dim), g, r.p, r.value, '', r.views, r.visitors])
    for (const r of await rows<{ p: string; path: string; event: string; count: number; visitors: number | null }>(sql`select ${sql.raw(col)}::text as p, path, event, count, visitors from ${sql.raw(`site_stats_${suffix}_events`)} where ${where} order by 1, count desc`))
      yield line(['events', g, r.p, r.path, r.event, r.count, r.visitors])
    for (const r of await rows<{ p: string; source: string; path: string; views: number; visitors: number }>(sql`select ${sql.raw(col)}::text as p, source, path, views, visitors from ${sql.raw(`site_stats_${suffix}_landings`)} where ${where} order by 1, views desc`))
      yield line(['landings', g, r.p, r.path, r.source, r.views, r.visitors])
  }
}

/* ---------- Item stats (S3) ---------- */

/**
 * Sets item_stats views, uses and completions for each day from `from` to `to` from the daily totals, replacing
 * what was there (so running it twice changes nothing). Downloads and votes, written live, are left alone.
 */
export async function syncItemStats(from: string, to: string): Promise<number> {
  const pages = await rows<{ day: string; path: string; views: number }>(sql`select day::text as day, path, views from site_stats_daily_pages where day between ${from}::date and ${to}::date`)
  const events = await rows<{ day: string; path: string; event: string; count: number }>(sql`select day::text as day, path, event, count from site_stats_daily_events where day between ${from}::date and ${to}::date`)
  const items = itemDays(pages.map((p) => ({ ...p, views: Number(p.views) })), events.map((e) => ({ ...e, count: Number(e.count) })))
  const d = await db()
  for (let i = 0; i < items.length; i += 500) {
    const chunk = items.slice(i, i + 500)
    await d.execute(sql`
      insert into item_stats (item_type, item_id, day, views, uses, completions, updated_at, created_at) values
      ${sql.join(chunk.map((r) => sql`(${r.type}, ${r.slug}, ${r.day}::date, ${r.views}, ${r.uses}, ${r.completions}, now(), now())`), sql`, `)}
      on conflict (item_type, item_id, day) do update set views = excluded.views, uses = excluded.uses, completions = excluded.completions, updated_at = now()`)
  }
  return items.length
}
