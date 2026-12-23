/**
 * Turns a batch of hits into daily totals (§2: "daily totals only, never a row per hit") plus the visitor keys
 * to check against the "seen today" table. Pure, so the counting rules are tested without a database.
 */
import { createHash } from 'node:crypto'
import { DIM_CAP, LANDING_CAP, OTHER } from './config'
import type { Hit } from './classify'
import { landingSource, type LandingSource } from './sources'

export type Dim = 'site' | 'referrer' | 'device' | 'browser' | '404'
export type PageRow = { day: string; path: string; views: number }
export type DimRow = { day: string; dim: Dim; value: string; views: number }
export type EventRow = { day: string; path: string; event: string; count: number }
/** The first page of a visit from another site, by where it came from (S4). */
export type LandingRow = { day: string; source: LandingSource; path: string; views: number }
/** One visitor seen in one scope (a page, a referrer, a device…) on one day. `key` is a hash, never the visitor hash itself. */
export type SeenRow = { day: string; key: string; target: { kind: 'page'; path: string } | { kind: 'dim'; dim: Dim; value: string } | { kind: 'event'; path: string; event: string } | { kind: 'landing'; source: LandingSource; path: string } }
export type Batch = { pages: PageRow[]; dims: DimRow[]; events: EventRow[]; landings: LandingRow[]; seen: SeenRow[] }

/** Where a hit's path is counted: a known page, the 404 list, or "(other)". */
export type Resolve = (path: string, notFound: boolean) => { page: string } | { notFound: string }
/** Whether one more distinct value fits under the day's cap for a capped list (referrers, 404 paths, landings). */
export type Capped = 'referrer' | '404' | 'landing'
export type Fits = (day: string, dim: Capped, value: string) => boolean

/** How a landing is counted against its cap: one value per source and page. */
export const landingValue = (source: string, path: string) => `${source} ${path}`

export const seenKey = (visitor: string, scope: string) => createHash('sha256').update(visitor).update('\u0000').update(scope).digest('base64url').slice(0, 22)

export function aggregate(hits: Hit[], resolve: Resolve, fits: Fits): Batch {
  const pages = new Map<string, PageRow>(), dims = new Map<string, DimRow>(), events = new Map<string, EventRow>(), landings = new Map<string, LandingRow>(), seen = new Map<string, SeenRow>()
  const mark = (day: string, visitor: string, scope: string, target: SeenRow['target']) => {
    const key = seenKey(visitor, scope)
    if (!seen.has(`${day}|${key}`)) seen.set(`${day}|${key}`, { day, key, target })
  }
  const view = (day: string, path: string, visitor: string) => {
    const k = `${day}|${path}`
    const row = pages.get(k) ?? pages.set(k, { day, path, views: 0 }).get(k)!
    row.views++
    mark(day, visitor, `p:${path}`, { kind: 'page', path })
  }
  const dim = (day: string, d: Dim, value: string, visitor: string) => {
    const k = `${day}|${d}|${value}`
    const row = dims.get(k) ?? dims.set(k, { day, dim: d, value, views: 0 }).get(k)!
    row.views++
    mark(day, visitor, `${d}:${value}`, { kind: 'dim', dim: d, value })
  }

  for (const h of hits) {
    const where = resolve(h.path, h.notFound)
    if (h.event) {
      const path = 'page' in where ? where.page : OTHER
      const k = `${h.day}|${path}|${h.event}`
      const row = events.get(k) ?? events.set(k, { day: h.day, path, event: h.event, count: 0 }).get(k)!
      row.count++
      mark(h.day, h.visitor, `e:${h.event}:${path}`, { kind: 'event', path, event: h.event })
      continue
    }
    if ('notFound' in where) dim(h.day, '404', fits(h.day, '404', where.notFound) ? where.notFound : OTHER, h.visitor)
    else view(h.day, where.page, h.visitor)
    dim(h.day, 'site', 'all', h.visitor)
    dim(h.day, 'device', h.device, h.visitor)
    dim(h.day, 'browser', h.browser, h.visitor)
    if (h.referrer) {
      dim(h.day, 'referrer', fits(h.day, 'referrer', h.referrer) ? h.referrer : OTHER, h.visitor)
      // Arriving from another site: this page is where the visit landed. Missing pages count as "(other)".
      const source = landingSource(h.referrer)
      const page = 'page' in where ? where.page : OTHER
      const path = page === OTHER || fits(h.day, 'landing', landingValue(source, page)) ? page : OTHER
      const k = `${h.day}|${source}|${path}`
      const row = landings.get(k) ?? landings.set(k, { day: h.day, source, path, views: 0 }).get(k)!
      row.views++
      mark(h.day, h.visitor, `l:${source}:${path}`, { kind: 'landing', source, path })
    }
  }
  return { pages: [...pages.values()], dims: [...dims.values()], events: [...events.values()], landings: [...landings.values()], seen: [...seen.values()] }
}

/**
 * The day's distinct values for a capped dimension, kept in memory. `load` reads what's already stored for the
 * day the first time it's asked; after that, new values are added until the list's cap is reached.
 */
export class DimCaps {
  private sets = new Map<string, Set<string>>()
  constructor(private caps: Record<Capped, number> = { referrer: DIM_CAP, '404': DIM_CAP, landing: LANDING_CAP }) {}
  /** Seed a day's values (from the database); call before `fits` for that day. */
  seed(day: string, dim: Capped, values: Iterable<string>) { this.sets.set(`${day}|${dim}`, new Set(values)) }
  seeded(day: string, dim: Capped) { return this.sets.has(`${day}|${dim}`) }
  fits = (day: string, dim: Capped, value: string): boolean => {
    const k = `${day}|${dim}`
    const s = this.sets.get(k) ?? this.sets.set(k, new Set()).get(k)!
    if (s.has(value)) return true
    if (s.size >= this.caps[dim]) return false
    s.add(value)
    return true
  }
  /** Forget days before `today`. */
  prune(today: string) { for (const k of this.sets.keys()) if (k.slice(0, 10) < today) this.sets.delete(k) }
}
