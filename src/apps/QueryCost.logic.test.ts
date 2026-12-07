import { describe, expect, it } from 'vitest'
import { DEFAULT_PRICES, SAMPLE, allApplied, cost, savings, scanned, type Query, type Table, type Workload } from './QueryCost.logic'

const t = (p: Partial<Table> = {}): Table => ({ name: 't', gb: 1000, format: 'csv', columns: 10, partitioned: false, days: 100, ...p })
const q = (p: Partial<Query> = {}): Query => ({ name: 'q', table: 0, cols: 2, star: false, days: 10, perDay: 1, ...p })

describe('query scan cost', () => {
  it('reads row formats whole on Athena', () => {
    expect(scanned(t(), q(), 'athena')).toBe(1000e9)
  })
  it('reads only the columns on Parquet, plus footers', () => {
    expect(scanned(t({ format: 'parquet' }), q(), 'athena')).toBeCloseTo(1000e9 * 0.2 * 1.03)
  })
  it('prunes partitions by the date range', () => {
    expect(scanned(t({ format: 'parquet', partitioned: true }), q(), 'athena')).toBeCloseTo(1000e9 * 0.2 * 1.03 * 0.1)
  })
  it('bills BigQuery on logical bytes of the columns read', () => {
    expect(scanned(t({ format: 'csv-gz' }), q(), 'bigquery')).toBeCloseTo(1000e9 * 4.5 * 0.2)
  })
  it('applies the 10 MB minimum', () => {
    expect(scanned(t({ gb: 0.001 }), q(), 'athena')).toBe(10e6)
  })
  it('prices Athena per TB and BigQuery per TiB with the free tier', () => {
    const w: Workload = { tables: [t({ gb: 1000 })], queries: [q({ perDay: 1 })], prices: DEFAULT_PRICES, free: true }
    const c = cost(w)
    expect(c.rows[0].perRun.athena).toBeCloseTo(5)
    expect(c.totals.athena).toBeCloseTo(5 * 30.44)
    const bqRun = (1000e9 * 0.2 / 2 ** 40) * 6.25
    expect(c.totals.bigquery).toBeCloseTo(bqRun * 30.44 - 6.25)
  })
  it('suggests Parquet, partitioning, fewer columns and caching for the sample', () => {
    const s = savings(SAMPLE).map((x) => x.title)
    expect(s.some((x) => /Parquet/.test(x))).toBe(true)
    expect(s.some((x) => /Partition/.test(x))).toBe(true)
    expect(s.some((x) => /SELECT \*/.test(x))).toBe(false) // row formats are read whole on Athena anyway
    expect(savings(SAMPLE, 'bigquery').some((x) => /SELECT \*/.test(x.title))).toBe(true)
    expect(s.some((x) => /Cache/.test(x))).toBe(true)
  })
  it('all improvements together cost less than any one', () => {
    const base = cost(SAMPLE).totals.athena
    const best = cost(allApplied(SAMPLE)).totals.athena
    expect(best).toBeLessThan(Math.min(...savings(SAMPLE).map((x) => x.after)))
    expect(best).toBeLessThan(base / 10)
  })
  it('skips queries whose table is missing', () => {
    expect(cost({ ...SAMPLE, queries: [q({ table: 9 })] }).rows).toHaveLength(0)
  })
})
