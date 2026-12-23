import 'server-only'
/**
 * Site stats dashboard queries (§5). They read only the daily and monthly totals (indexed by day or month), and
 * run only for a signed-in admin on Engagement → Site stats, never on a public request. Monthly totals cover the
 * months the nightly job has rolled up; those months have no daily rows, so nothing is counted twice.
 */
import { sql } from '@payloadcms/db-postgres'
import { DOCS_LANDINGS } from '../docstudio/landing'
import { STUDIOS } from '../studio/platform/studios'
import { grainFor, previousRange, shape, type Dashboard, type Range, type Raw } from './dashboard'
import type { LandingSource } from './sources'
import { statsRows } from './store'

/** Studios' apps and landing pages, including Document Studio's module pages under /apps/. */
export function studioPaths(): Set<string> {
  const s = new Set<string>()
  for (const x of STUDIOS) { if (x.app) s.add(x.app); if (x.landing) s.add(x.landing) }
  for (const l of DOCS_LANDINGS) s.add(l.path)
  return s
}

const LIMIT = 500

type N = { views: string | number; visitors: string | number }
const n = (v: string | number | null | undefined) => Number(v ?? 0)

async function series(r: Range) {
  const daily = await statsRows<{ at: string } & N>(sql`select day::text as at, views, visitors from site_stats_daily_dims where dim = 'site' and value = 'all' and day between ${r.from}::date and ${r.to}::date`)
  const monthly = await statsRows<{ at: string } & N>(sql`select month::text as at, views, visitors from site_stats_monthly_dims where dim = 'site' and value = 'all' and month >= date_trunc('month', ${r.from}::date) and month <= ${r.to}::date`)
  return [...monthly, ...daily].map((p) => ({ at: p.at, views: n(p.views), visitors: n(p.visitors) }))
}

async function pages(r: Range) {
  const rs = await statsRows<{ path: string } & N>(sql`
    select path, sum(views) as views, sum(visitors) as visitors from (
      select path, views, visitors from site_stats_daily_pages where day between ${r.from}::date and ${r.to}::date
      union all
      select path, views, visitors from site_stats_monthly_pages where month >= date_trunc('month', ${r.from}::date) and month <= ${r.to}::date
    ) x group by path order by 2 desc limit ${LIMIT}`)
  return rs.map((p) => ({ path: p.path, views: n(p.views), visitors: n(p.visitors) }))
}

export async function dashboard(range: Range, legacy: Raw['legacy']): Promise<Dashboard> {
  const previous = previousRange(range)
  const [cur, prev, top, prevTop] = await Promise.all([series(range), series(previous), pages(range), pages(previous)])
  const dims = await statsRows<{ dim: string; value: string } & N>(sql`
    select dim, value, sum(views) as views, sum(visitors) as visitors from (
      select dim, value, views, visitors from site_stats_daily_dims where dim <> 'site' and day between ${range.from}::date and ${range.to}::date
      union all
      select dim, value, views, visitors from site_stats_monthly_dims where dim <> 'site' and month >= date_trunc('month', ${range.from}::date) and month <= ${range.to}::date
    ) x group by dim, value`)
  const events = await statsRows<{ path: string; event: string; count: string | number; visitors: string | number | null; partial: boolean }>(sql`
    select path, event, sum(count) as count, sum(visitors) as visitors, bool_or(visitors is null) as partial from (
      select path, event, count, visitors from site_stats_daily_events where day between ${range.from}::date and ${range.to}::date
      union all
      select path, event, count, visitors from site_stats_monthly_events where month >= date_trunc('month', ${range.from}::date) and month <= ${range.to}::date
    ) x group by path, event`)
  // The busiest pages for each source, so a filter by source never comes up short.
  const landings = await statsRows<{ source: string; path: string } & N>(sql`
    select source, path, views, visitors from (
      select source, path, sum(views) as views, sum(visitors) as visitors, row_number() over (partition by source order by sum(views) desc, path) as rank from (
        select source, path, views, visitors from site_stats_daily_landings where day between ${range.from}::date and ${range.to}::date
        union all
        select source, path, views, visitors from site_stats_monthly_landings where month >= date_trunc('month', ${range.from}::date) and month <= ${range.to}::date
      ) x group by source, path
    ) y where rank <= 100`)
  const landingTotals = await statsRows<{ source: string } & N>(sql`
    select source, sum(views) as views, sum(visitors) as visitors from (
      select source, views, visitors from site_stats_daily_landings where day between ${range.from}::date and ${range.to}::date
      union all
      select source, views, visitors from site_stats_monthly_landings where month >= date_trunc('month', ${range.from}::date) and month <= ${range.to}::date
    ) x group by source`)
  const [first] = await statsRows<{ day: string | null }>(sql`select min(day)::text as day from site_stats_daily_dims where dim = 'site'`)
  const raw: Raw = {
    range, previous, grain: grainFor(range),
    series: cur, previousSeries: prev, pages: top, previousPages: prevTop,
    dims: dims.map((d) => ({ dim: d.dim, value: d.value, views: n(d.views), visitors: n(d.visitors) })),
    events: events.map((e) => ({ path: e.path, event: e.event, count: n(e.count), visitors: e.visitors === null ? null : n(e.visitors), partial: e.partial })),
    landings: landings.map((l) => ({ source: l.source as LandingSource, path: l.path, views: n(l.views), visitors: n(l.visitors) })),
    landingTotals: landingTotals.map((l) => ({ source: l.source as LandingSource, views: n(l.views), visitors: n(l.visitors) })),
    dailyFrom: first?.day ?? null,
    legacy,
  }
  return shape(raw, studioPaths())
}
