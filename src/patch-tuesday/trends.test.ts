import { describe, expect, it } from 'vitest'
import { carriedSlug, familyTotals, longestKnownIssues, monthlyTrend, peaks, REVIEW_RE, reviewState, reviewYears, totals, zeroDaysByMonth } from './trends'
import type { PatchRelease } from './types'

const stats = (total: number, critical: number, exploited: number, fam: [string, number][] = []) =>
  ({ total, critical, exploited, disclosed: 1, kev: exploited, customerActionNotRequired: 0, edgeChromium: 0, thirdParty: 0, bySeverity: [], byImpact: [], byFamily: fam.map(([key, count]) => ({ key, count })) }) as unknown as PatchRelease['stats']

const list = [
  { slug: '2026-nov', stats: stats(60, 5, 2, [['windows-11', 30], ['office', 10]]) },
  { slug: '2026-jul', stats: stats(130, 10, 1, [['windows-11', 50], ['other', 70]]) },
  { slug: '2025-dec', stats: stats(70, 3, 0, [['exchange', 5]]) },
  { slug: '2026-oct', stats: stats(170, 8, 6, [['windows-server', 60]]) },
]

describe('monthlyTrend', () => {
  it('orders oldest first across years and keeps the last N', () => {
    expect(monthlyTrend(list).map((r) => r.slug)).toEqual(['2025-dec', '2026-jul', '2026-oct', '2026-nov'])
    expect(monthlyTrend(list, 2).map((r) => r.slug)).toEqual(['2026-oct', '2026-nov'])
    expect(monthlyTrend(list)[0]!.short).toBe('Dec 25')
  })
})

describe('totals and families', () => {
  it('sums each measure', () => {
    expect(totals(list)).toMatchObject({ months: 4, total: 430, critical: 26, exploited: 9 })
  })
  it('ranks families by fixes with Other last', () => {
    const f = familyTotals(list)
    expect(f[0]).toMatchObject({ id: 'windows-11', count: 80 })
    expect(f.at(-1)!.id).toBe('other')
  })
})

describe('reviewState', () => {
  const now = new Date('2026-12-10T12:00:00Z')
  it('waits for December in the current year', () => {
    expect(reviewState(list, 2026, now).exists).toBe(false)
    expect(reviewState([...list, { slug: '2026-dec' }], 2026, now)).toEqual({ exists: true, indexable: false, months: 4 })
  })
  it('exists for past years and indexes only half a year or more', () => {
    expect(reviewState(list, 2025, now)).toEqual({ exists: true, indexable: false, months: 1 })
    const full = ['jan', 'feb', 'mar', 'apr', 'may', 'jun'].map((m) => ({ slug: `2025-${m}` }))
    expect(reviewState(full, 2025, now).indexable).toBe(true)
  })
  it('has no page for a year without data', () => {
    expect(reviewState(list, 2024, now).exists).toBe(false)
    expect(reviewYears(list, now)).toEqual([2025])
  })
  it('matches review slugs only', () => {
    expect('2026-review'.match(REVIEW_RE)?.[1]).toBe('2026')
    expect('2026-nov'.match(REVIEW_RE)).toBeNull()
  })
})

const cve = (id: string, exploited: boolean, kev: unknown = null) => ({ id, title: `T ${id}`, url: `https://example.com/${id}`, family: 'windows-11', exploited, kev })
const issue = (id: string, status: string, carriedFrom: string | null = null) => ({ id, title: `Issue ${id}`, url: 'https://example.com', status, carriedFrom })
const rel = (slug: string, cves: unknown[], knownIssues: unknown[]) => ({ slug, cves, knownIssues }) as unknown as PatchRelease

describe('annual review', () => {
  it('counts a re-listed zero-day once, in its first month', () => {
    const z = zeroDaysByMonth([rel('2026-oct', [cve('CVE-2026-2', true)], []), rel('2026-jul', [cve('CVE-2026-1', true), cve('CVE-2026-9', false), cve('CVE-2026-8', false, { dateAdded: '2026-07-15' })], []), rel('2026-nov', [cve('CVE-2026-2', true)], [])])
    expect(z.map((m) => [m.slug, m.cves.map((c) => c.id)])).toEqual([['2026-jul', ['CVE-2026-1', 'CVE-2026-8']], ['2026-oct', ['CVE-2026-2']], ['2026-nov', []]])
  })
  it('ranks known issues by months listed and tracks resolution', () => {
    const r = longestKnownIssues([
      rel('2026-jul', [], [issue('a', 'Confirmed'), issue('b', 'Resolved')]),
      rel('2026-oct', [], [issue('a', 'Mitigated', '2026-07'), issue('c', 'Confirmed')]),
      rel('2026-nov', [], [issue('a', 'Resolved', '2026-07')]),
    ])
    expect(r.map((i) => i.id)).toEqual(['a', 'c'])
    expect(r[0]).toMatchObject({ monthsListed: 3, resolved: true, firstSlug: '2026-jul', lastSlug: '2026-nov' })
  })
  it('converts the pipeline month format', () => {
    expect(carriedSlug('2026-10')).toBe('2026-oct')
    expect(carriedSlug('2026-oct')).toBe('2026-oct')
    expect(carriedSlug('2026-13')).toBeNull()
    expect(carriedSlug(null)).toBeNull()
  })
  it('finds the peaks, ignoring a year with no zero-days', () => {
    const rows = monthlyTrend(list)
    expect(peaks(rows).busiest!.slug).toBe('2026-oct')
    expect(peaks(monthlyTrend([list[2]!])).mostExploited).toBeNull()
  })
})
