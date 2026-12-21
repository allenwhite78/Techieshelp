/**
 * Turns a batch of hits into daily totals (§2: "daily totals only, never a row per hit") plus the visitor keys
 * to check against the "seen today" table. Pure, so the counting rules are tested without a database.
 */
import { createHash } from 'node:crypto'
import { DIM_CAP, OTHER } from './config'
import type { Hit } from './classify'

export type Dim = 'site' | 'referrer' | 'device' | 'browser' | '404'
export type PageRow = { day: string; path: string; views: number }
export type DimRow = { day: string; dim: Dim; value: string; views: number }
export type EventRow = { day: string; path: string; event: string; count: number }
/** One visitor seen in one scope (a page, a referrer, a device…) on one day. `key` is a hash, never the visitor hash itself. */
export type SeenRow = { day: string; key: string; target: { kind: 'page'; path: string } | { kind: 'dim'; dim: Dim; value: string } }
export type Batch = { pages: PageRow[]; dims: DimRow[]; events: EventRow[]; seen: SeenRow[] }

/** Where a hit's path is counted: a known page, the 404 list, or "(other)". */
export type Resolve = (path: string, notFound: boolean) => { page: string } | { notFound: string }
/** Whether one more distinct value fits under the day's cap for a capped dimension (referrers, 404 paths). */
export type Fits = (day: string, dim: 'referrer' | '404', value: string) => boolean

export const seenKey = (visitor: string, scope: string) => createHash('sha256').update(visitor).update('\u0000').update(scope).digest('base64url').slice(0, 22)

export function aggregate(hits: Hit[], resolve: Resolve, fits: Fits): Batch {
  const pages = new Map<string, PageRow>(), dims = new Map<string, DimRow>(), events = new Map<string, EventRow>(), seen = new Map<string, SeenRow>()
  const view = (day: string, path: string, visitor: string) => {
    const k = `${day}|${path}`
    const row = pages.get(k) ?? pages.set(k, { day, path, views: 0 }).get(k)!
    row.views++
    const key = seenKey(visitor, `p:${path}`)
    if (!seen.has(`${day}|${key}`)) seen.set(`${day}|${key}`, { day, key, target: { kind: 'page', path } })
  }
  const dim = (day: string, d: Dim, value: string, visitor: string) => {
    const k = `${day}|${d}|${value}`
    const row = dims.get(k) ?? dims.set(k, { day, dim: d, value, views: 0 }).get(k)!
    row.views++
    const key = seenKey(visitor, `${d}:${value}`)
    if (!seen.has(`${day}|${key}`)) seen.set(`${day}|${key}`, { day, key, target: { kind: 'dim', dim: d, value } })
  }

  for (const h of hits) {
    const where = resolve(h.path, h.notFound)
    if (h.event) {
      const path = 'page' in where ? where.page : OTHER
      const k = `${h.day}|${path}|${h.event}`
      const row = events.get(k) ?? events.set(k, { day: h.day, path, event: h.event, count: 0 }).get(k)!
      row.count++
      continue
    }
    if ('notFound' in where) dim(h.day, '404', fits(h.day, '404', where.notFound) ? where.notFound : OTHER, h.visitor)
    else view(h.day, where.page, h.visitor)
    dim(h.day, 'site', 'all', h.visitor)
    dim(h.day, 'device', h.device, h.visitor)
    dim(h.day, 'browser', h.browser, h.visitor)
    if (h.referrer) dim(h.day, 'referrer', fits(h.day, 'referrer', h.referrer) ? h.referrer : OTHER, h.visitor)
  }
  return { pages: [...pages.values()], dims: [...dims.values()], events: [...events.values()], seen: [...seen.values()] }
}

/**
 * The day's distinct values for a capped dimension, kept in memory. `load` reads what's already stored for the
 * day the first time it's asked; after that, new values are added until DIM_CAP is reached.
 */
export class DimCaps {
  private sets = new Map<string, Set<string>>()
  constructor(private cap = DIM_CAP) {}
  /** Seed a day's values (from the database); call before `fits` for that day. */
  seed(day: string, dim: string, values: Iterable<string>) { this.sets.set(`${day}|${dim}`, new Set(values)) }
  seeded(day: string, dim: string) { return this.sets.has(`${day}|${dim}`) }
  fits = (day: string, dim: 'referrer' | '404', value: string): boolean => {
    const k = `${day}|${dim}`
    const s = this.sets.get(k) ?? this.sets.set(k, new Set()).get(k)!
    if (s.has(value)) return true
    if (s.size >= this.cap) return false
    s.add(value)
    return true
  }
  /** Forget days before `today`. */
  prune(today: string) { for (const k of this.sets.keys()) if (k.slice(0, 10) < today) this.sets.delete(k) }
}
