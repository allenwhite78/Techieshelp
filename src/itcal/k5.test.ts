import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { calendarData } from './data'
import { LIFECYCLE_PAGES, nextDeadline, versionRows } from './lifecycle'
import { addMonths, monthRange, monthSections, validMonth } from './month'
import { CATEGORIES } from './model'

const NOW = new Date('2026-12-14T12:00:00Z')
const TODAY = '2026-12-14'
const data = calendarData(NOW)

describe('product lifecycle pages', () => {
  it('exist only for products in the calendar with dates, and point at guides and tools that exist', () => {
    const slugs = new Set<string>()
    for (const p of LIFECYCLE_PAGES) {
      expect(slugs.has(p.slug), p.slug).toBe(false)
      slugs.add(p.slug)
      const info = data.products.find((x) => x.id === p.product)
      expect(info, p.product).toBeTruthy()
      expect(versionRows(p.product, info, data.events, TODAY).rows.length, p.slug).toBeGreaterThan(0)
      expect(p.guides.length + (p.tools?.length ?? 0), p.slug).toBeGreaterThan(0)
      for (const g of p.guides) expect(existsSync(`src/seed/guides/${g}.ts`), g).toBe(true)
    }
  })
  it('batch 1 pages have at least 3 dated versions, and related links go both ways to pages that exist', () => {
    for (const slug of ['vmware-vcenter', 'azure-kubernetes-service', 'amazon-eks', 'google-kubernetes-engine', 'macos', 'jira-service-management', 'openssl']) {
      const p = LIFECYCLE_PAGES.find((x) => x.slug === slug)!
      expect(p, slug).toBeTruthy()
      const info = data.products.find((x) => x.id === p.product)
      expect(versionRows(p.product, info, data.events, TODAY).rows.length, slug).toBeGreaterThanOrEqual(3)
    }
    for (const p of LIFECYCLE_PAGES) for (const r of p.related ?? []) {
      const other = LIFECYCLE_PAGES.find((x) => x.slug === r)
      expect(other, `${p.slug} → ${r}`).toBeTruthy()
      expect(other!.related ?? [], `${r} links back to ${p.slug}`).toContain(p.slug)
    }
  })
  it('list Windows Server 2016 with its dates and find the next deadline', () => {
    const info = data.products.find((x) => x.id === 'windows-server')
    const { rows, columns } = versionRows('windows-server', info, data.events, TODAY)
    const ws16 = rows.find((r) => r.label === '2016')!
    expect(ws16.dates['end-of-support']?.date).toBe('2027-01-12')
    expect(columns).toContain('end-of-support')
    expect((nextDeadline(rows, TODAY)?.e.date ?? '') >= TODAY).toBe(true)
    expect(rows.every((r) => Object.values(r.dates).every((e) => e!.certainty !== 'expected'))).toBe(true)
  })
})

describe('this month in IT', () => {
  it('has a page per month from December 2026 to two months ahead', () => {
    expect(monthRange(TODAY)).toEqual(['2026-12', '2027-01', '2027-02'])
    expect(validMonth('2027-02', TODAY)).toBe(true)
    expect(validMonth('2027-03', TODAY)).toBe(false)
    expect(validMonth('2026-11', TODAY)).toBe(false)
    expect(validMonth('../etc', TODAY)).toBe(false)
    expect(addMonths('2026-12', 1)).toBe('2027-01')
  })
  it('puts January 2027 deadlines first, with Windows Server 2016 among the highlights', () => {
    const s = monthSections(data.events, '2027-01')
    expect(s[0]!.id).toBe('ends')
    expect(s[0]!.highlights.some((e) => e.product === 'windows-server' && e.cycle === '2016')).toBe(true)
    expect(s.find((x) => x.id === 'recurring')?.highlights.some((e) => e.product === 'patch-tuesday')).toBe(true)
    for (const sec of s) for (const e of [...sec.highlights, ...sec.others.flatMap((o) => o.events)]) expect(e.date.slice(0, 7)).toBe('2027-01')
  })
  it('has a Monitoring category for C2 to file monitoring tools under', () => {
    expect(CATEGORIES.monitoring).toBe('Monitoring')
  })
})
