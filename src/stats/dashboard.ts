/**
 * Site stats dashboard (claude/proposal-site-stats.md §5): the rules that turn the stored daily and monthly totals
 * into what the dashboard shows. Pure (no database), so they're tested on their own; src/stats/report.ts runs the
 * queries. Visitors are counted per day (the visitor hash resets every midnight), so a total over several days is
 * daily visitors added up: nobody is followed from one day to the next.
 */
import { OTHER } from './config'
import { isAi, isGoogleSearch, LANDING_SOURCES, type LandingSource } from './sources'

export type Preset = '7d' | '30d' | '90d' | '12m' | 'custom'
export type Range = { from: string; to: string }
export type Grain = 'day' | 'month'

const DAY = 86_400_000
const iso = (t: number) => new Date(t).toISOString().slice(0, 10)
const t0 = (d: string) => Date.parse(`${d}T00:00:00Z`)
export const daysIn = (r: Range) => Math.round((t0(r.to) - t0(r.from)) / DAY) + 1

/** The range a preset covers, ending today. 12 months starts on the first of the month eleven months back. */
export function presetRange(p: Exclude<Preset, 'custom'>, today: string): Range {
  if (p === '12m') {
    const d = new Date(`${today.slice(0, 7)}-01T00:00:00Z`)
    d.setUTCMonth(d.getUTCMonth() - 11)
    return { from: d.toISOString().slice(0, 10), to: today }
  }
  const n = p === '7d' ? 7 : p === '30d' ? 30 : 90
  return { from: iso(t0(today) - (n - 1) * DAY), to: today }
}

/** The same number of days just before the range, to compare with. */
export function previousRange(r: Range): Range {
  const n = daysIn(r)
  return { from: iso(t0(r.from) - n * DAY), to: iso(t0(r.from) - DAY) }
}

/** Days for up to about three months, months beyond that. */
export const grainFor = (r: Range): Grain => (daysIn(r) > 92 ? 'month' : 'day')

/** Every point on the chart's axis, so days with no visits show as zero rather than vanishing. */
export function axis(r: Range, g: Grain): string[] {
  const out: string[] = []
  if (g === 'day') { for (let t = t0(r.from); t <= t0(r.to); t += DAY) out.push(iso(t)); return out }
  const d = new Date(`${r.from.slice(0, 7)}-01T00:00:00Z`)
  while (d.toISOString().slice(0, 10) <= r.to) { out.push(d.toISOString().slice(0, 10)); d.setUTCMonth(d.getUTCMonth() + 1) }
  return out
}

/* ---------- Page types ---------- */

export const PAGE_TYPES = ['tools', 'guides', 'walkthroughs', 'studios', 'articles', 'reference', 'end-of-support', 'other'] as const
export type PageType = (typeof PAGE_TYPES)[number]
export const PAGE_TYPE_LABEL: Record<PageType, string> = { tools: 'Tools', guides: 'Guides', walkthroughs: 'Walkthroughs', studios: 'Studios', articles: 'Articles', reference: 'Reference', 'end-of-support': 'End of support', other: 'Other pages' }

/**
 * Which kind of page a path is. `studioPaths` holds the studios' apps and landing pages (some landing pages
 * live under /apps/, like /apps/cloud-cost-explorer, and are studios, not tools).
 */
export function pageType(path: string, studioPaths: ReadonlySet<string>): PageType {
  if (studioPaths.has(path) || path === '/studios' || path.startsWith('/studio/') || path === '/studio') return 'studios'
  const first = path.split('/')[1] ?? ''
  if (first === 'apps') return 'tools'
  if (first === 'guides') return 'guides'
  if (first === 'walkthroughs') return 'walkthroughs'
  if (first === 'articles') return 'articles'
  if (first === 'reference' || first === 'cheat-sheets') return 'reference'
  if (first === 'end-of-support' || first === 'this-month-in-it') return 'end-of-support'
  return 'other'
}

/* ---------- Referrers ---------- */

export type RefGroup = 'ai' | 'search' | 'other'
export const REF_GROUP_LABEL: Record<RefGroup, string> = { ai: 'AI assistants', search: 'Search engines', other: 'Other sites' }
const SEARCH = [/(^|\.)bing\.com$/, /(^|\.)duckduckgo\.com$/, /(^|\.)ecosia\.org$/, /(^|\.)search\.yahoo\.com$/, /(^|\.)yandex\.[a-z.]+$/, /(^|\.)baidu\.com$/, /^search\.brave\.com$/, /(^|\.)qwant\.com$/, /(^|\.)startpage\.com$/]

/** AI assistants first (Gemini lives under google.com, so it must be checked before search engines). */
export function referrerGroup(domain: string): RefGroup {
  const d = domain.toLowerCase()
  if (isAi(d)) return 'ai'
  if (isGoogleSearch(d) || SEARCH.some((re) => re.test(d))) return 'search'
  return 'other'
}

/* ---------- Shaping the query results ---------- */

export type Point = { at: string; views: number; visitors: number }
export type Count = { value: string; views: number; visitors: number }
export type PageCount = { path: string; views: number; visitors: number }
/** `visitors` is null for totals from before S4, when visitors per event weren't counted; `partial` when only some days were. */
export type EventCount = { path: string; event: string; count: number; visitors: number | null; partial: boolean }
export type LandingCount = { source: LandingSource; path: string; views: number; visitors: number }

export type Raw = {
  range: Range
  previous: Range
  grain: Grain
  series: Point[]
  previousSeries: Point[]
  pages: PageCount[]
  previousPages: PageCount[]
  dims: { dim: string; value: string; views: number; visitors: number }[]
  events: EventCount[]
  landings: LandingCount[]
  landingTotals: { source: LandingSource; views: number; visitors: number }[]
  /** First day held as daily totals (older days only have monthly totals), or null. */
  dailyFrom: string | null
  legacy: { path: string; hits: number; lastSeen: string | null }[]
}

export type Dashboard = {
  range: Range
  previous: Range
  grain: Grain
  /** True when part of the range only has monthly totals, so whole months are counted for it. */
  monthlyOnly: boolean
  totals: { views: number; visitors: number; previousViews: number; previousVisitors: number }
  series: { at: string; views: number; visitors: number; previousViews: number; previousVisitors: number }[]
  pages: (PageCount & { type: PageType; previousViews: number })[]
  byType: { type: PageType; views: number; visitors: number }[]
  referrers: (Count & { group: RefGroup })[]
  referrerGroups: { group: RefGroup; views: number; visitors: number }[]
  devices: Count[]
  browsers: Count[]
  notFound: Count[]
  events: { path: string; type: PageType; total: number; events: { event: string; count: number; visitors: number | null }[] }[]
  /** True when some event totals in the range were recorded before visitors per event were counted. */
  eventVisitorsPartial: boolean
  /** Where visits from other sites started, by source (S4). */
  landings: (LandingCount & { type: PageType })[]
  landingTotals: { source: LandingSource; views: number; visitors: number }[]
  /** Events from studios that mean someone came back to saved work (the nearest honest measure of return visits). */
  returns: { event: string; label: string; count: number }[]
  legacy: Raw['legacy']
}

/** Events that only happen when someone comes back to work they saved. */
export const RETURN_EVENTS: Record<string, string> = {
  itcal_return_with_stack: 'IT Calendar: opened again with a saved stack',
  cost_new_month_imported: 'Cloud Cost Explorer: a new month added to a saved project',
}

const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((n, x) => n + f(x), 0)
const byViews = (a: { views: number }, b: { views: number }) => b.views - a.views

/** Fills the axis (zero for missing points) and lines the previous period up point by point. */
function line(raw: Raw): Dashboard['series'] {
  const at = axis(raw.range, raw.grain), prevAt = axis(raw.previous, raw.grain)
  const bucket = (s: Point[]) => {
    const m = new Map<string, Point>()
    for (const p of s) {
      const k = raw.grain === 'month' ? `${p.at.slice(0, 7)}-01` : p.at
      const cur = m.get(k) ?? { at: k, views: 0, visitors: 0 }
      cur.views += p.views; cur.visitors += p.visitors
      m.set(k, cur)
    }
    return m
  }
  const cur = bucket(raw.series), prev = bucket(raw.previousSeries)
  return at.map((k, i) => ({ at: k, views: cur.get(k)?.views ?? 0, visitors: cur.get(k)?.visitors ?? 0, previousViews: prev.get(prevAt[i] ?? '')?.views ?? 0, previousVisitors: prev.get(prevAt[i] ?? '')?.visitors ?? 0 }))
}

export function shape(raw: Raw, studioPaths: ReadonlySet<string>): Dashboard {
  const prevViews = new Map(raw.previousPages.map((p) => [p.path, p.views]))
  const pages = raw.pages.map((p) => ({ ...p, type: pageType(p.path, studioPaths), previousViews: prevViews.get(p.path) ?? 0 })).sort(byViews)
  const byType = PAGE_TYPES.map((type) => {
    const ps = pages.filter((p) => p.type === type)
    return { type, views: sum(ps, (p) => p.views), visitors: sum(ps, (p) => p.visitors) }
  }).filter((t) => t.views > 0).sort(byViews)

  const dim = (d: string): Count[] => raw.dims.filter((x) => x.dim === d).map(({ value, views, visitors }) => ({ value, views, visitors })).sort(byViews)
  const referrers = dim('referrer').map((r) => ({ ...r, group: r.value === OTHER ? 'other' as const : referrerGroup(r.value) }))
  const referrerGroups = (['ai', 'search', 'other'] as const).map((group) => {
    const rs = referrers.filter((r) => r.group === group)
    return { group, views: sum(rs, (r) => r.views), visitors: sum(rs, (r) => r.visitors) }
  })

  const evByPath = new Map<string, { event: string; count: number; visitors: number | null }[]>()
  for (const e of raw.events) evByPath.set(e.path, [...(evByPath.get(e.path) ?? []), { event: e.event, count: e.count, visitors: e.visitors }])
  const events = [...evByPath].map(([path, es]) => ({ path, type: pageType(path, studioPaths), total: sum(es, (e) => e.count), events: es.sort((a, b) => b.count - a.count) })).sort((a, b) => b.total - a.total)
  const returns = Object.entries(RETURN_EVENTS).map(([event, label]) => ({ event, label, count: sum(raw.events.filter((e) => e.event === event), (e) => e.count) }))

  const series = line(raw)
  return {
    range: raw.range, previous: raw.previous, grain: raw.grain,
    monthlyOnly: raw.dailyFrom === null ? raw.series.length > 0 : raw.range.from < raw.dailyFrom && raw.series.some((p) => p.at < raw.dailyFrom!),
    totals: { views: sum(series, (p) => p.views), visitors: sum(series, (p) => p.visitors), previousViews: sum(series, (p) => p.previousViews), previousVisitors: sum(series, (p) => p.previousVisitors) },
    series, pages, byType, referrers, referrerGroups,
    devices: dim('device'), browsers: dim('browser'), notFound: dim('404'),
    events, eventVisitorsPartial: raw.events.some((e) => e.partial),
    landings: raw.landings.map((l) => ({ ...l, type: pageType(l.path, studioPaths) })).sort(byViews),
    landingTotals: LANDING_SOURCES.map((source) => raw.landingTotals.find((t) => t.source === source) ?? { source, views: 0, visitors: 0 }),
    returns, legacy: raw.legacy,
  }
}

/** "+12%", "−8%", "new" or "no change": the change from the previous period, in words a reader can scan. */
export function change(now: number, before: number): string {
  if (!before) return now ? 'new' : 'no change'
  const pct = Math.round(((now - before) / before) * 100)
  return pct === 0 ? 'no change' : `${pct > 0 ? '+' : '−'}${Math.abs(pct)}%`
}
