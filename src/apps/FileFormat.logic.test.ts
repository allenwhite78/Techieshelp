import { describe, expect, it } from 'vitest'
import { DEFAULTS, advice, bytes, compare, rowBytes } from './FileFormat.logic'

describe('file format comparer', () => {
  it('ranks sizes sensibly', () => {
    const r = compare(DEFAULTS)
    const size = (l: string) => r.find((x) => x.label === l)!.bytes
    expect(size('JSON lines')).toBeGreaterThan(size('CSV'))
    expect(size('CSV + gzip')).toBeLessThan(size('CSV') / 3)
    expect(size('Parquet + Snappy')).toBeLessThan(size('Avro + Snappy'))
    expect(size('Parquet + zstd')).toBeLessThan(size('Parquet + Snappy'))
  })
  it('scans only the columns read for columnar formats', () => {
    const r = compare(DEFAULTS)
    const pq = r.find((x) => x.label === 'Parquet + Snappy')!
    expect(pq.scannedPerQuery).toBeCloseTo(pq.bytes * 4 / 22, 0)
    const csv = r.find((x) => x.label === 'CSV')!
    expect(csv.scannedPerQuery).toBe(csv.bytes)
    expect(compare({ ...DEFAULTS, partitionPct: 10 })[0].scannedPerQuery).toBeCloseTo(csv.bytes / 10, 0)
    expect(csv.monthly).toBeCloseTo((csv.bytes / 1e12) * 5 * 3000, 6)
  })
  it('benefits from dictionary encoding when text repeats', () => {
    expect(rowBytes({ ...DEFAULTS, distinctPct: 1 }, 'parquet')).toBeLessThan(rowBytes({ ...DEFAULTS, distinctPct: 90 }, 'parquet') / 2)
  })
  it('flags gzip text as not splittable and gives advice', () => {
    const r = compare(DEFAULTS)
    expect(r.find((x) => x.label === 'CSV + gzip')!.splittable).toBe(false)
    expect(r.find((x) => x.label === 'Parquet + Snappy')!.splittable).toBe(true)
    const a = advice(DEFAULTS, r).join(' ')
    expect(a).toMatch(/Parquet scans/)
    expect(a).toMatch(/Partition/)
    expect(bytes(1234567)).toBe('1.2 MB')
  })
})
