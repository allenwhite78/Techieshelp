import { describe, expect, it } from 'vitest'
import { DEFAULTS, advice, ddl, fmtGb, grainFor, layout, plan } from './Partition.logic'

describe('partitioning planner', () => {
  it('picks daily partitions for 12 GB a day over two years', () => {
    expect(grainFor(DEFAULTS)).toBe('day')
    const p = plan(DEFAULTS)
    expect(p.parts).toBe(730)
    expect(p.perPartGb).toBe(12)
  })
  it('moves to monthly or yearly for small data', () => {
    expect(grainFor({ ...DEFAULTS, gbPerDay: 0.05 })).toBe('month')
    expect(grainFor({ ...DEFAULTS, gbPerDay: 0.001 })).toBe('year')
  })
  it('only goes hourly for huge data and sub-day queries', () => {
    expect(grainFor({ ...DEFAULTS, gbPerDay: 2000, queryDays: 0.25, retentionDays: 90 })).toBe('hour')
    expect(grainFor({ ...DEFAULTS, gbPerDay: 2000, queryDays: 7 })).toBe('day')
  })
  it('skips date partitions when queries don’t filter by date', () => {
    expect(grainFor({ ...DEFAULTS, dateFilterPct: 10 })).toBe('none')
  })
  it('adds a low-cardinality second key, but clusters a high-cardinality one', () => {
    expect(plan(DEFAULTS).key2).toBe('partition')
    const p = plan({ ...DEFAULTS, key2: 'customer_id', key2Card: 50000 })
    expect(p.key2).toBe('cluster')
    expect(p.key2Why).toMatch(/too many partitions/)
  })
  it('estimates the share of data a typical query reads', () => {
    const p = plan({ ...DEFAULTS, dateFilterPct: 100, key2FilterPct: 0 })
    expect(p.typical).toBeCloseTo(7 / 730)
  })
  it('flags small files from frequent loads', () => {
    expect(plan({ ...DEFAULTS, ingestPerDay: 288 }).smallFiles).toBe(true)
    expect(advice({ ...DEFAULTS, ingestPerDay: 288 }).join(' ')).toMatch(/Compact daily/)
  })
  it('writes Athena projection DDL', () => {
    const d = ddl(DEFAULTS)
    expect(d).toMatch(/PARTITIONED BY \(event_date string, region string\)/)
    expect(d).toMatch(/'projection.event_date.type' = 'date'/)
    expect(d).toContain("'storage.location.template' = 's3://contoso-datalake/curated/web_events/event_date=${event_date}/region=${region}/'")
    expect(layout(DEFAULTS)).toBe('s3://contoso-datalake/curated/web_events/event_date=2026-12-07/region=eu/part-00000.snappy.parquet')
  })
  it('writes Iceberg hidden partitioning with Spark transform names', () => {
    const d = ddl({ ...DEFAULTS, format: 'iceberg', key2: 'customer_id', key2Card: 50000 })
    expect(d).toMatch(/PARTITIONED BY \(day\(event_ts\), bucket\(16, customer_id\)\)/)
    expect(d).toMatch(/PARTITIONED BY \(days\(event_ts\), bucket\(16, customer_id\)\)/)
    expect(d).toMatch(/'table_type' = 'ICEBERG'/)
  })
  it('recommends liquid clustering on small Delta tables', () => {
    expect(ddl({ ...DEFAULTS, format: 'delta' })).toMatch(/CLUSTER BY \(region, event_ts\)/)
    expect(advice({ ...DEFAULTS, format: 'delta', gbPerDay: 1 }).join(' ')).toMatch(/under 1 TB/)
  })
  it('formats sizes', () => {
    expect(fmtGb(0.5)).toBe('512 MB')
    expect(fmtGb(8760)).toBe('8.6 TB')
  })
})
