/**
 * Site stats against a real Postgres (§6 S1 tests): batching, visitors counted once, roll-up totals equal the
 * daily sums, the cap pausing collection, clearing a range and everything, and the CSV export. Opt-in: set
 * SITE_STATS_TEST_DB to a database that has every migration applied. The tests empty
 * the stats tables (never anything else).
 */
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import { drizzle } from '@payloadcms/db-postgres/drizzle/node-postgres'
import { sql } from '@payloadcms/db-postgres'
import pg from 'pg'
import { aggregate, DimCaps } from './aggregate'
import type { Hit } from './classify'
import { OTHER, STATS_TABLES } from './config'
import { _useDb, applyBatch, syncItemStats, clearStats, CSV_HEADER, exportCsv, getState, landingValues, recentLog, rollUpBefore, saltFor, sizeReport } from './store'
import { runMaintenance } from './maintenance'
import { dashboard } from './report'

const URL = process.env.SITE_STATS_TEST_DB
const pool = URL ? new pg.Pool({ connectionString: URL, max: 2 }) : null
const d = pool ? drizzle(pool) : null
if (d) _useDb(d as never)

const q = async <T = Record<string, unknown>>(s: ReturnType<typeof sql>): Promise<T[]> => ((await d!.execute(s)) as unknown as { rows: T[] }).rows
const hit = (o: Partial<Hit> = {}): Hit => ({ day: '2026-12-21', path: '/apps/cidr', notFound: false, referrer: null, device: 'desktop', browser: 'Chrome', event: null, visitor: 'v1', ...o })
const resolve = (p: string, nf: boolean) => (p.startsWith('/apps/') || p === '/' ? { page: p } : nf ? { notFound: p } : { page: OTHER })
const write = (hits: Hit[]) => applyBatch(aggregate(hits, resolve, new DimCaps().fits))
const SETTINGS = { collect: true, dailyMonths: 13, monthlyYears: 5 as const, capMb: 500 }

describe.skipIf(!URL)('site stats storage (Postgres)', () => {
  beforeEach(async () => {
    await d!.execute(sql`truncate ${sql.raw(STATS_TABLES.join(', '))}`)
  })
  afterAll(async () => { _useDb(null); await pool?.end() })

  it('writes a batch as totals and counts each visitor once per page and day, across batches', async () => {
    await write([hit(), hit(), hit({ visitor: 'v2' })])
    await write([hit(), hit({ visitor: 'v3', path: '/apps/dns' })])
    const pages = await q<{ path: string; views: number; visitors: number }>(sql`select path, views, visitors from site_stats_daily_pages order by path`)
    expect(pages).toEqual([{ path: '/apps/cidr', views: 4, visitors: 2 }, { path: '/apps/dns', views: 1, visitors: 1 }])
    const site = await q<{ views: number; visitors: number }>(sql`select views, visitors from site_stats_daily_dims where dim = 'site'`)
    expect(site).toEqual([{ views: 5, visitors: 3 }])
    // One row per page per day, never a row per hit.
    expect((await q<{ n: number }>(sql`select count(*)::int as n from site_stats_daily_pages`))[0].n).toBe(2)
  })

  it('counts visitors per event and landings once a day, across batches, and keeps the landing cap across restarts', async () => {
    await write([hit({ event: 'app_use' }), hit({ event: 'app_use' }), hit({ event: 'app_use', visitor: 'v2' }), hit({ referrer: 'google.com' })])
    await write([hit({ event: 'app_use' }), hit({ event: 'app_use', visitor: 'v3' }), hit({ referrer: 'google.co.uk' }), hit({ referrer: 'bing.com', visitor: 'v2' })])
    expect(await q(sql`select event, count, visitors from site_stats_daily_events`)).toEqual([{ event: 'app_use', count: 5, visitors: 3 }])
    expect(await q(sql`select source, path, views, visitors from site_stats_daily_landings order by source`)).toEqual([{ source: 'bing', path: '/apps/cidr', views: 1, visitors: 1 }, { source: 'google', path: '/apps/cidr', views: 2, visitors: 1 }])
    expect((await landingValues('2026-12-21')).sort()).toEqual(['bing /apps/cidr', 'google /apps/cidr'])
  })

  it('keeps event totals from before visitors were counted blank, not zero, through roll-ups and the dashboard', async () => {
    await d!.execute(sql`insert into site_stats_daily_events (day, path, event, count) values ('2025-10-03', '/apps/cidr', 'app_use', 4), ('2025-10-04', '/apps/dns', 'app_use', 2)`)
    await write([hit({ day: '2025-10-05', event: 'app_use' }), hit({ day: '2025-10-05', referrer: 'claude.ai' })])
    const before = await dashboard({ from: '2025-10-01', to: '2025-10-31' }, [])
    expect(before.eventVisitorsPartial).toBe(true)
    await rollUpBefore('2025-10-04')
    await rollUpBefore('2025-11-01') // a second roll-up into the same month adds to it
    expect(await q(sql`select path, count::int as count, visitors::int as visitors from site_stats_monthly_events order by path`)).toEqual([{ path: '/apps/cidr', count: 5, visitors: 1 }, { path: '/apps/dns', count: 2, visitors: null }])
    expect(await q(sql`select source, path, views::int as views from site_stats_monthly_landings`)).toEqual([{ source: 'ai', path: '/apps/cidr', views: 1 }])
    expect(await q(sql`select 1 from site_stats_daily_landings`)).toEqual([])
  })

  it('keeps one salt per day for every process', async () => {
    const a = await saltFor('2026-12-21'), b = await saltFor('2026-12-21')
    expect(a).toBe(b)
    expect(await saltFor('2026-12-22')).not.toBe(a)
  })

  it('rolls daily rows into monthly totals that equal the daily sums, then deletes them', async () => {
    await write([hit({ day: '2025-10-03' }), hit({ day: '2025-10-03', visitor: 'v2' }), hit({ day: '2025-10-20', event: 'app_use' }), hit({ day: '2025-11-02' })])
    const before = await q<{ views: number; visitors: number }>(sql`select sum(views)::int as views, sum(visitors)::int as visitors from site_stats_daily_pages where day < '2025-11-01'`)
    const moved = await rollUpBefore('2025-11-01')
    expect(moved).toBeGreaterThan(0)
    const month = await q<{ views: number; visitors: number }>(sql`select views::int, visitors::int from site_stats_monthly_pages where month = '2025-10-01' and path = '/apps/cidr'`)
    expect(month).toEqual(before)
    expect((await q<{ c: number }>(sql`select count::int as c from site_stats_monthly_events where month = '2025-10-01'`))[0].c).toBe(1)
    expect((await q<{ n: number }>(sql`select count(*)::int as n from site_stats_daily_pages where day < '2025-11-01'`))[0].n).toBe(0)
    expect((await q<{ n: number }>(sql`select count(*)::int as n from site_stats_daily_pages where day = '2025-11-02'`))[0].n).toBe(1)
  })

  it('the nightly job purges old visitor keys, rolls up by retention and logs the run', async () => {
    await write([hit({ day: '2025-01-15' }), hit({ day: '2026-12-20' }), hit()])
    await d!.execute(sql`insert into site_stats_salt (day, salt) values ('2026-12-20', 'old') on conflict do nothing`)
    const r = await runMaintenance(SETTINGS, 'test', '2026-12-21')
    expect(r.paused).toBe(false)
    expect((await q<{ n: number }>(sql`select count(*)::int as n from site_stats_seen where day < '2026-12-21'`))[0].n).toBe(0)
    expect((await q<{ n: number }>(sql`select count(*)::int as n from site_stats_salt where day < '2026-12-21'`))[0].n).toBe(0)
    expect((await q<{ n: number }>(sql`select count(*)::int as n from site_stats_monthly_pages where month = '2025-01-01'`))[0].n).toBe(1)
    expect(await getState('lastRun')).toBe('2026-12-21')
    expect((await recentLog())[0]).toMatchObject({ kind: 'run', who: 'test' })
  })

  it('pauses collection at the size cap and resumes when there is room', async () => {
    await write([hit()])
    const tiny = { ...SETTINGS, capMb: 0.01 }
    const r = await runMaintenance(tiny, 'test', '2026-12-21')
    expect(r.level).toBe('red')
    expect(r.paused).toBe(true)
    expect(await getState('paused')).toBe('cap')
    const ok = await runMaintenance(SETTINGS, 'test', '2026-12-21')
    expect(ok.paused).toBe(false)
    expect(await getState('paused')).toBe('')
  })

  it('reports each table’s size against the cap', async () => {
    await write([hit()])
    const s = await sizeReport(500)
    expect(s.tables.map((t) => t.table)).toContain('site_stats_daily_pages')
    expect(s.totalBytes).toBeGreaterThan(0)
    expect(s.level).toBe('ok')
    expect(s.daily).toEqual({ from: '2026-12-21', to: '2026-12-21' })
  })

  it('clears a date range, leaving other days and whole months outside it', async () => {
    await write([hit({ day: '2026-12-01' }), hit({ day: '2026-12-10' }), hit({ day: '2026-12-21' })])
    await rollUpBefore('2026-12-01') // nothing to roll; keeps the test honest about monthly rows below
    const r = await clearStats({ from: '2026-12-05', to: '2026-12-15' }, false)
    expect(r.rows).toBeGreaterThan(0)
    const days = (await q<{ day: string }>(sql`select day::text as day from site_stats_daily_pages order by day`)).map((x) => x.day)
    expect(days).toEqual(['2026-12-01', '2026-12-21'])
  })

  it('clears everything', async () => {
    await write([hit({ referrer: 'google.com' }), hit({ day: '2025-01-02', referrer: 'google.com' })])
    await rollUpBefore('2025-02-01')
    await clearStats('all', false)
    for (const t of ['site_stats_daily_pages', 'site_stats_daily_dims', 'site_stats_daily_events', 'site_stats_monthly_pages', 'site_stats_monthly_dims', 'site_stats_monthly_events', 'site_stats_daily_landings', 'site_stats_monthly_landings', 'site_stats_seen'])
      expect((await q<{ n: number }>(sql`select count(*)::int as n from ${sql.raw(t)}`))[0].n).toBe(0)
  })

  it('exports a date range as CSV, daily and monthly, with formula-like cells defused', async () => {
    await write([hit(), hit({ referrer: 'google.com' }), hit({ event: 'app_use' }), hit({ path: '/=cmd', notFound: true })])
    let csv = ''
    for await (const chunk of exportCsv('2026-12-01', '2026-12-31')) csv += chunk
    const lines = csv.trim().split('\n')
    expect(lines[0]).toBe(CSV_HEADER)
    expect(lines).toContain('pages,day,2026-12-21,/apps/cidr,,2,1')
    expect(lines).toContain('referrers,day,2026-12-21,google.com,,1,1')
    expect(lines).toContain('events,day,2026-12-21,/apps/cidr,app_use,1,1')
    expect(lines).toContain('landings,day,2026-12-21,/apps/cidr,google,1,1')
    expect(lines).toContain('404,day,2026-12-21,/=cmd,,1,1')
  })

  it('builds the dashboard from daily and rolled-up monthly totals without counting anything twice', async () => {
    await write([hit({ day: '2026-10-05', referrer: 'chatgpt.com' }), hit({ day: '2026-10-05', visitor: 'v2' })])
    await write([hit({ day: '2026-12-20' }), hit({ day: '2026-12-21', path: '/apps/dns', referrer: 'www.google.com' }), hit({ day: '2026-12-21', event: 'app_use' }), hit({ day: '2026-12-21', path: '/nope', notFound: true })])
    await rollUpBefore('2026-11-01')
    const all = await dashboard({ from: '2026-10-01', to: '2026-12-21' }, [])
    expect(all.grain).toBe('day')
    expect(all.monthlyOnly).toBe(true)
    expect(all.totals.views).toBe(5)
    expect(all.series.find((p) => p.at === '2026-10-01')?.views).toBe(2)
    expect(all.pages.find((p) => p.path === '/apps/cidr')).toMatchObject({ views: 3, type: 'tools' })
    expect(all.referrerGroups.map((g) => [g.group, g.views])).toEqual([['ai', 1], ['search', 1], ['other', 0]])
    expect(all.notFound).toEqual([{ value: '/nope', views: 1, visitors: 1 }])
    expect(all.events).toEqual([{ path: '/apps/cidr', type: 'tools', total: 1, events: [{ event: 'app_use', count: 1, visitors: 1 }] }])
    expect(all.eventVisitorsPartial).toBe(false)
    expect(all.landings.map((l) => [l.source, l.path, l.views, l.visitors])).toEqual([['ai', '/apps/cidr', 1, 1], ['google', '/apps/dns', 1, 1]])
    expect(all.landingTotals.map((t) => [t.source, t.views])).toEqual([['google', 1], ['bing', 0], ['ai', 1], ['other', 0]])
    const week = await dashboard({ from: '2026-12-15', to: '2026-12-21' }, [])
    expect(week.totals.views).toBe(3)
    expect(week.series.at(-1)).toMatchObject({ at: '2026-12-21', views: 2 })
  })

  it('sets item stats views and uses from the daily totals, leaving downloads alone, and can run twice', async () => {
    const slug = 'zz-site-stats-test'
    await d!.execute(sql`delete from item_stats where item_id = ${slug}`)
    await d!.execute(sql`insert into item_stats (item_type, item_id, day, downloads, updated_at, created_at) values ('app', ${slug}, '2026-12-21', 7, now(), now())`)
    await write([hit({ path: `/apps/${slug}` }), hit({ path: `/apps/${slug}`, visitor: 'v2' }), hit({ path: `/apps/${slug}`, event: 'app_use' })])
    expect(await syncItemStats('2026-12-20', '2026-12-21')).toBe(1)
    await syncItemStats('2026-12-20', '2026-12-21')
    const [r] = await q<{ views: number; uses: number; downloads: number }>(sql`select views::int as views, uses::int as uses, downloads::int as downloads from item_stats where item_id = ${slug}`)
    expect(r).toEqual({ views: 2, uses: 1, downloads: 7 })
    await d!.execute(sql`delete from item_stats where item_id = ${slug}`)
  })
})
