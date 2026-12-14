import { describe, expect, it } from 'vitest'
import { nodeEngine } from '../engines/sql/node'
import { importFile } from './import/import'
import { compare, monthOnMonth, periodTotals } from './months'
import { DEFAULT_SETTINGS, currentAndPrevious, gaps, monthBefore, newProject, replacedBy, type ProjectFile } from './project'
import { sampleCsv, sampleMonths } from './sample'

const f = (id: string, format: ProjectFile['format'], periods: string[], accounts: string[]) => ({ id, name: id, size: 1, format, periods, accounts, importedAt: '', reconciliation: {} as never })

describe('Cost Explorer project and the monthly loop', () => {
  it('a new export of the same month replaces the old one; other formats and accounts don’t', () => {
    const files = [f('a', 'aws-cur2', ['2026-10', '2026-11'], ['111']), f('b', 'azure-actual', ['2026-11'], ['ba']), f('c', 'aws-cur2', ['2026-11'], ['999'])]
    expect(replacedBy(files, { format: 'aws-cur2', periods: ['2026-11', '2026-12'], accounts: ['111'] }).map((x) => x.id)).toEqual(['a'])
    expect(replacedBy(files, { format: 'azure-amortized', periods: ['2026-11'], accounts: ['ba'] })).toEqual([])
  })
  it('finds this month, last month and gaps', () => {
    expect(currentAndPrevious(['2026-09', '2026-11', '2026-10'])).toEqual({ current: '2026-11', previous: '2026-10' })
    expect(monthBefore('2026-01')).toBe('2025-12')
    expect(gaps(['2026-06', '2026-09'])).toEqual(['2026-07', '2026-08'])
    expect(newProject('  ').name).toBe('My cloud costs')
  })
  it('compares months exactly', () => {
    expect(compare('110.10', '100.00')).toEqual({ current: '110.10', previous: '100.00', change: '10.1000000000', percent: 10.1 })
    expect(compare('5', null).change).toBeNull()
    expect(compare('-3.5', '0').percent).toBeNull()
  })
  it('the sample bill reconciles, covers six months and tells its story', async () => {
    const anchor = new Date('2026-12-14T00:00:00Z')
    expect(sampleMonths(anchor)).toEqual(['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'])
    const csv = sampleCsv(anchor)
    expect(sampleCsv(anchor)).toBe(csv)
    const e = await nodeEngine()
    const r = await importFile(e, 'sample', new TextEncoder().encode(csv))
    if (!r.ok) throw new Error(r.error)
    expect(r.periods).toEqual(sampleMonths(anchor))
    expect(r.reconciliation.fileTotal).toBe(r.reconciliation.importedTotal)
    const totals = await periodTotals(e, DEFAULT_SETTINGS)
    expect(totals).toHaveLength(6)
    const mom = monthOnMonth(totals, 'billed', '2026-10', '2026-09')
    expect(mom[0]!.change.percent).toBeGreaterThan(20)
    // The Savings Plan: last month's effective cost is well below list price, and the month costs less than the one before.
    const [sp] = await e.query<{ list: number; eff: number }>("SELECT SUM(ListCost)::DOUBLE list, SUM(EffectiveCost)::DOUBLE eff FROM costs WHERE strftime(BillingPeriodStart, '%Y-%m') = '2026-11' AND ChargeCategory = 'Usage'")
    expect(sp!.list - sp!.eff).toBeGreaterThan(800)
    expect(monthOnMonth(totals, 'effective', '2026-11', '2026-10')[0]!.change.percent).toBeLessThan(0)
    const spike = await e.query<{ c: number }>("SELECT MAX(BilledCost)::DOUBLE c FROM costs WHERE ResourceId = 'E2CONTOSO'")
    expect(spike[0]!.c).toBeGreaterThan(40)
    const tagVariants = await e.query<{ n: number }>("SELECT COUNT(DISTINCT NULLIF(REGEXP_EXTRACT(Tags, '\"(env|Env|environment)\"', 1), ''))::INTEGER n FROM costs WHERE Tags IS NOT NULL")
    expect(tagVariants[0]!.n).toBe(3)
  }, 60_000)
})

describe('comparisons', () => {
  it('compares with the month before or the same month last year, when loaded', async () => {
    const { comparePeriod } = await import('./project')
    expect(comparePeriod('2026-11', 'previous', ['2026-10', '2026-11'])).toBe('2026-10')
    expect(comparePeriod('2026-11', 'year', ['2025-11', '2026-11'])).toBe('2025-11')
    expect(comparePeriod('2026-11', 'year', ['2026-10'])).toBeUndefined()
  })
})
