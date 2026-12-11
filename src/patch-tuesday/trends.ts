import { FAMILY_LABELS, FAMILY_ORDER } from './families'
import { MONTHS, monthLabel, type FamilyId, type PatchRelease } from './types'

/**
 * Trends across months and the annual review (competitive improvements §8).
 * Pure functions over stored release data: no network, no AI, every number traceable to a month page.
 */

export type MonthStats = { slug: string; stats: PatchRelease['stats'] }

export type TrendRow = { slug: string; label: string; short: string; total: number; critical: number; exploited: number; disclosed: number; kev: number }

const monthIndex = (slug: string) => {
  const [y, m] = slug.split('-')
  return Number(y) * 12 + MONTHS.indexOf(m as (typeof MONTHS)[number])
}
export const yearOf = (slug: string) => Number(slug.slice(0, 4))
const shortLabel = (slug: string) => {
  const m = slug.slice(5)
  return `${m.charAt(0).toUpperCase()}${m.slice(1)} ${slug.slice(2, 4)}`
}

/** Oldest first, at most `limit` of the most recent months. */
export function monthlyTrend(list: MonthStats[], limit = 12): TrendRow[] {
  return [...list]
    .sort((a, b) => monthIndex(a.slug) - monthIndex(b.slug))
    .slice(-limit)
    .map(({ slug, stats: s }) => ({ slug, label: monthLabel(slug), short: shortLabel(slug), total: s.total, critical: s.critical, exploited: s.exploited, disclosed: s.disclosed, kev: s.kev }))
}

export type Totals = { months: number; total: number; critical: number; exploited: number; disclosed: number; kev: number }

export function totals(list: MonthStats[]): Totals {
  return list.reduce<Totals>(
    (t, { stats: s }) => ({ months: t.months + 1, total: t.total + s.total, critical: t.critical + s.critical, exploited: t.exploited + s.exploited, disclosed: t.disclosed + s.disclosed, kev: t.kev + s.kev }),
    { months: 0, total: 0, critical: 0, exploited: 0, disclosed: 0, kev: 0 },
  )
}

/** Fix counts per product family, summed over the months given, biggest first. "Other" goes last. */
export function familyTotals(list: MonthStats[]): { id: FamilyId; label: string; count: number }[] {
  const sum = new Map<FamilyId, number>()
  for (const { stats } of list) for (const f of stats.byFamily) sum.set(f.key, (sum.get(f.key) ?? 0) + f.count)
  return [...sum.entries()]
    .filter(([, n]) => n > 0)
    .map(([id, count]) => ({ id, label: FAMILY_LABELS[id], count }))
    .sort((a, b) => (a.id === 'other' ? 1 : b.id === 'other' ? -1 : b.count - a.count || FAMILY_ORDER.indexOf(a.id) - FAMILY_ORDER.indexOf(b.id)))
}

export const monthsInYear = <T extends { slug: string }>(list: T[], year: number) => list.filter((x) => yearOf(x.slug) === year)

/**
 * A year's review page exists once its December release is published, or for any earlier year with data.
 * It is indexed only when it covers at least half the year, so a short first year isn't a thin page.
 */
export function reviewState(list: { slug: string }[], year: number, now = new Date()): { exists: boolean; indexable: boolean; months: number } {
  const months = monthsInYear(list, year).length
  const hasDec = list.some((x) => x.slug === `${year}-dec`)
  const exists = months > 0 && (hasDec || year < now.getUTCFullYear())
  return { exists, indexable: exists && months >= 6, months }
}

export const REVIEW_RE = /^(\d{4})-review$/
export const reviewSlug = (year: number) => `${year}-review`

/** Years with a review page, newest first. */
export function reviewYears(list: { slug: string }[], now = new Date()): number[] {
  return [...new Set(list.map((x) => yearOf(x.slug)))].filter((y) => reviewState(list, y, now).exists).sort((a, b) => b - a)
}

/* ------------------------------------------------------------------ Annual review (full data) */

export type ZeroDayMonth = { slug: string; label: string; cves: { id: string; title: string; url: string; family: FamilyId }[] }

/**
 * CVEs exploited in the wild in each month's release: Microsoft's "Exploited: Yes" or a CISA KEV listing,
 * the same rule as the monthly "Exploited" count. A CVE re-listed in a later month counts once, in its first month.
 */
export function zeroDaysByMonth(releases: PatchRelease[]): ZeroDayMonth[] {
  const seen = new Set<string>()
  return [...releases]
    .sort((a, b) => monthIndex(a.slug) - monthIndex(b.slug))
    .map((r) => ({
      slug: r.slug,
      label: monthLabel(r.slug),
      cves: r.cves
        .filter((c) => (c.exploited || c.kev) && !seen.has(c.id) && (seen.add(c.id), true))
        .map((c) => ({ id: c.id, title: c.title, url: c.url, family: c.family })),
    }))
}

/** The pipeline records where an issue started as "2026-10"; pages use "2026-oct". */
export function carriedSlug(from: string | null): string | null {
  const m = from?.match(/^(\d{4})-(\d{2})$/)
  if (!m) return from && /^\d{4}-[a-z]{3}$/.test(from) ? from : null
  const i = Number(m[2]) - 1
  return i >= 0 && i < 12 ? `${m[1]}-${MONTHS[i]}` : null
}

export type LongIssue = { id: string; title: string; url: string; firstSlug: string; lastSlug: string; monthsListed: number; resolved: boolean; status: string }

/**
 * Known issues ranked by how many monthly releases listed them, using each month's own data.
 * "Resolved" reflects the status in the latest month that lists the issue.
 */
export function longestKnownIssues(releases: PatchRelease[], limit = 5): LongIssue[] {
  const byId = new Map<string, LongIssue>()
  for (const r of [...releases].sort((a, b) => monthIndex(a.slug) - monthIndex(b.slug))) {
    for (const k of r.knownIssues) {
      const resolved = /^resolved/i.test(k.status)
      const cur = byId.get(k.id)
      if (!cur) byId.set(k.id, { id: k.id, title: k.title, url: k.url, firstSlug: carriedSlug(k.carriedFrom) ?? r.slug, lastSlug: r.slug, monthsListed: 1, resolved, status: k.status })
      else if (cur.lastSlug !== r.slug) Object.assign(cur, { lastSlug: r.slug, monthsListed: cur.monthsListed + 1, resolved, status: k.status, title: k.title, url: k.url })
    }
  }
  return [...byId.values()].filter((i) => i.monthsListed > 1 || !i.resolved).sort((a, b) => b.monthsListed - a.monthsListed || monthIndex(a.firstSlug) - monthIndex(b.firstSlug)).slice(0, limit)
}

/** The month with the most fixes, and the one with the most exploited CVEs (ties: the earlier month). */
export function peaks(rows: TrendRow[]): { busiest: TrendRow | null; mostExploited: TrendRow | null } {
  const best = (k: 'total' | 'exploited') => rows.reduce<TrendRow | null>((m, r) => (!m || r[k] > m[k] ? r : m), null)
  const ex = best('exploited')
  return { busiest: best('total'), mostExploited: ex && ex.exploited > 0 ? ex : null }
}

/** Distinct CVEs across a year's releases (a CVE re-listed in several months counts once). */
export function uniqueCves(releases: PatchRelease[], pick: (c: PatchRelease['cves'][number]) => boolean): number {
  return new Set(releases.flatMap((r) => r.cves.filter(pick).map((c) => c.id))).size
}
