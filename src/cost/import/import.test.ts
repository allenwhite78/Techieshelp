import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { parquetWriteBuffer } from 'hyparquet-writer'
import { nodeEngine } from '../../engines/sql/node'
import { detectFormat } from './detect'
import { importFile, removeFile } from './import'

const fixture = (f: string) => new Uint8Array(readFileSync(join(__dirname, '../fixtures', f)))
const totals = async (e: Awaited<ReturnType<typeof nodeEngine>>, where = 'true') =>
  (await e.query<{ billed: string; effective: string; rows: number }>(`SELECT SUM(BilledCost)::VARCHAR billed, SUM(EffectiveCost)::VARCHAR effective, COUNT(*)::INTEGER AS rows FROM costs WHERE ${where}`))[0]!

describe('Cost Explorer import and reconciliation (to the penny)', () => {
  it('AWS CUR 2.0: billed equals the invoice (unblended), amortized follows AWS’s rules', async () => {
    const e = await nodeEngine()
    const r = await importFile(e, 'aws-nov', fixture('aws-cur2.csv'))
    if (!r.ok) throw new Error(r.error)
    expect(r.format).toBe('aws-cur2')
    expect(r.reconciliation).toMatchObject({ fileTotal: '216.7300123000', importedTotal: '216.7300123000', currency: 'USD', rows: 12, unreadableCostRows: 0, undatedRows: 1, undatedValue: '0.5000000000' })
    expect(await totals(e)).toEqual({ billed: '216.7300123000', effective: '37.7300123000', rows: 12 })
    const svc = await e.query<{ ServiceName: string }>("SELECT DISTINCT ServiceName FROM costs ORDER BY 1")
    expect(svc.map((s) => s.ServiceName)).toEqual(['AWS Lambda', 'Amazon Elastic Compute Cloud', 'Amazon Simple Storage Service', 'Savings Plans for AWS Compute usage'])
    const kinds = await e.query<{ k: string; n: number }>("SELECT x_ChargeKind k, COUNT(*)::INTEGER n FROM costs GROUP BY 1 ORDER BY 1")
    expect(kinds).toEqual([{ k: 'credit', n: 1 }, { k: 'purchase', n: 3 }, { k: 'refund', n: 1 }, { k: 'tax', n: 1 }, { k: 'usage', n: 6 }])
    expect(r.periods).toEqual(['2026-11'])
  }, 60_000)

  it('FOCUS 1.3 (ServiceProviderName, minute-only times): totals match the file', async () => {
    const e = await nodeEngine()
    const r = await importFile(e, 'focus', fixture('focus-1.3.csv'))
    if (!r.ok) throw new Error(r.error)
    expect(r).toMatchObject({ format: 'focus', version: '1.3 or later' })
    expect(r.reconciliation).toMatchObject({ fileTotal: '323.6100000000', importedTotal: '323.6100000000', currency: 'GBP', undatedRows: 0 })
    expect(await totals(e)).toEqual({ billed: '323.6100000000', effective: '35.8600000000', rows: 6 })
    expect((await e.query("SELECT ProviderName FROM costs LIMIT 1"))[0]).toEqual({ ProviderName: 'Fabrikam Cloud' })
    expect((await e.query("SELECT x_ChargeKind k FROM costs WHERE ChargeClass = 'Correction'"))[0]).toEqual({ k: 'refund' })
  }, 60_000)

  it('Azure: each dataset reconciles alone, and together they follow Microsoft’s combining rule', async () => {
    const e = await nodeEngine()
    const a = await importFile(e, 'az-actual', fixture('azure-ea-actual.csv'))
    if (!a.ok) throw new Error(a.error)
    expect(a.format).toBe('azure-actual')
    expect(a.reconciliation).toMatchObject({ fileTotal: '458.3333333333', importedTotal: '458.3333333333' })
    const m = await importFile(e, 'az-amortized', fixture('azure-ea-amortized.csv'))
    if (!m.ok) throw new Error(m.error)
    expect(m.format).toBe('azure-amortized')
    expect(m.reconciliation).toMatchObject({ fileTotal: '133.3333333333', importedTotal: '133.3333333333' })
    // Together: billed = the actual invoice, effective = the amortized total, nothing counted twice.
    expect(await totals(e)).toEqual({ billed: '458.3333333333', effective: '133.3333333333', rows: 6 })
    expect((await e.query("SELECT Tags FROM costs WHERE ResourceName = 'web1'"))[0]).toEqual({ Tags: '{"env": "prod","team": "web"}' })
    expect((await e.query("SELECT DISTINCT RegionId FROM costs WHERE RegionId IS NOT NULL"))).toEqual([{ RegionId: 'uksouth' }])
    // Removing the amortized file brings the actual rows back.
    await removeFile(e, 'az-amortized')
    const { combineAzure } = await import('./import')
    await combineAzure(e)
    expect(await totals(e)).toEqual({ billed: '458.3333333333', effective: '103.3333333333', rows: 5 })
  }, 60_000)

  it('reads gzipped CSV and Parquet the same way', async () => {
    const e = await nodeEngine()
    const r = await importFile(e, 'gz', new Uint8Array(gzipSync(fixture('focus-1.3.csv'))))
    expect(r.ok && r.reconciliation.importedTotal).toBe('323.6100000000')
    const text = readFileSync(join(__dirname, '../fixtures/focus-1.3.csv'), 'utf8').trim().split('\n')
    const header = text[0]!.split(',')
    const rows = text.slice(1).map((l) => l.match(/("([^"]|"")*"|[^,]*)(,|$)/g)!.map((c) => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"')))
    const columnData = header.map((name, i) => ({ name, data: rows.map((r) => r[i] ?? ''), type: 'STRING' as const }))
    const pq = new Uint8Array(parquetWriteBuffer({ columnData }))
    const p = await importFile(e, 'pq', pq)
    if (!p.ok) throw new Error(p.error)
    expect(p.reconciliation.importedTotal).toBe('323.6100000000')
  }, 60_000)

  it('names what it can’t read instead of guessing', () => {
    expect(detectFormat(['lineItem/UnblendedCost', 'bill/BillingPeriodStartDate'])).toMatchObject({ unsupported: expect.stringMatching(/legacy AWS/) })
    expect(detectFormat(['a', 'b'])).toMatchObject({ unsupported: expect.stringMatching(/couldn’t recognise/) })
  })
})

describe('commitment end dates', () => {
  it('AWS CUR 2.0 carries reservation and Savings Plan end dates', async () => {
    const e = await nodeEngine()
    const r = await importFile(e, 'aws', fixture('aws-cur2.csv'))
    if (!r.ok) throw new Error(r.error)
    const ends = await e.query<{ t: string; d: string }>("SELECT DISTINCT CommitmentDiscountType t, strftime(x_CommitmentEndDate, '%Y-%m-%d') d FROM costs WHERE x_CommitmentEndDate IS NOT NULL ORDER BY 1")
    expect(ends).toEqual([{ t: 'Reservation', d: '2027-03-31' }, { t: 'Savings Plan', d: '2027-11-30' }])
  }, 60_000)
  it('Google Cloud BigQuery billing export (JSON): cost plus credits, to the penny; gzipped too', async () => {
    const e = await nodeEngine()
    const r = await importFile(e, 'gcp-nov', fixture('gcp-billing.jsonl'))
    if (!r.ok) throw new Error(r.error)
    expect(r.format).toBe('gcp-billing')
    expect(r.reconciliation).toMatchObject({ fileTotal: '17.8456750000', importedTotal: '17.8456750000', currency: 'GBP', rows: 9, undatedRows: 0 })
    expect(r.periods).toEqual(['2026-11'])
    const kinds = await e.query<{ k: string; n: number }>("SELECT x_ChargeKind k, COUNT(*)::INTEGER n FROM costs GROUP BY 1 ORDER BY 1")
    expect(kinds).toEqual([{ k: 'adjustment', n: 2 }, { k: 'credit', n: 3 }, { k: 'tax', n: 1 }, { k: 'usage', n: 3 }])
    const cud = await e.query("SELECT CommitmentDiscountType t, BilledCost::VARCHAR c FROM costs WHERE CommitmentDiscountType IS NOT NULL")
    expect(cud).toEqual([{ t: 'Committed use discount', c: '-15.2500000000' }])
    const vm = await e.query("SELECT ProviderName p, SubAccountId a, ServiceName s, RegionId r, ResourceName n, Tags t, ListCost::VARCHAR l, ChargePeriodStart::VARCHAR d FROM costs WHERE ResourceName IS NOT NULL AND ChargeCategory = 'Usage'")
    expect(vm).toEqual([{ p: 'Google Cloud', a: 'contoso-web-prod', s: 'Compute Engine', r: 'europe-west2', n: 'web-01', t: '{"team":"web","env":"prod"}', l: '14.1000000000', d: '2026-11-01 00:00:00' }])
    const adj = await e.query("SELECT ChargeClass c, ChargeDescription d FROM costs WHERE ChargeCategory = 'Adjustment' AND ChargeClass IS NOT NULL")
    expect(adj).toEqual([{ c: 'Correction', d: 'Correction for duplicate storage charge' }])
    const e2 = await nodeEngine()
    const g = await importFile(e2, 'gcp-gz', new Uint8Array(gzipSync(fixture('gcp-billing.jsonl'))))
    if (!g.ok) throw new Error(g.error)
    expect(g.reconciliation.importedTotal).toBe('17.8456750000')
  }, 60_000)

  it('Google Cloud: points the cost table CSV and flattened CSVs at the JSON or Parquet export', async () => {
    expect(detectFormat(['Billing account name', 'Billing account ID', 'Service description', 'SKU description', 'Cost', 'Unrounded cost'])).toMatchObject({ unsupported: expect.stringMatching(/cost table CSV/) })
    expect(detectFormat(['billing_account_id', 'service_description', 'cost'])).toMatchObject({ unsupported: expect.stringMatching(/loses the credits/) })
    const e = await nodeEngine()
    const r = await importFile(e, 'not-gcp', new TextEncoder().encode('{"hello": "world"}\n'))
    expect(r).toMatchObject({ ok: false, error: expect.stringMatching(/isn’t a Google Cloud billing export/) })
  }, 60_000)

  it('OCI cost report (CSV.gz): corrections are their own rows, tags gathered, to the penny', async () => {
    const e = await nodeEngine()
    const r = await importFile(e, 'oci-nov', new Uint8Array(gzipSync(fixture('oci-cost-report.csv'))))
    if (!r.ok) throw new Error(r.error)
    expect(r.format).toBe('oci-cost')
    expect(r.reconciliation).toMatchObject({ fileTotal: '0.2817000000', importedTotal: '0.2817000000', currency: 'GBP', rows: 5, undatedRows: 0 })
    expect(r.periods).toEqual(['2026-11'])
    const corr = await e.query("SELECT COUNT(*)::INTEGER n, SUM(BilledCost)::VARCHAR c FROM costs WHERE ChargeClass = 'Correction'")
    expect(corr).toEqual([{ n: 2, c: '-0.0250000000' }])
    const vm = await e.query("SELECT ProviderName p, SubAccountName a, ServiceName s, RegionId r, Tags t, ChargePeriodStart::VARCHAR d FROM costs WHERE ChargeClass IS NULL AND ServiceName = 'COMPUTE'")
    expect(vm).toEqual([{ p: 'Oracle Cloud Infrastructure', a: 'web-prod', s: 'COMPUTE', r: 'uk-london-1', t: '{"Oracle-Tags.CreatedBy":"alex@contoso.example","Contoso.Team":"web"}', d: '2026-11-01 00:00:00' }])
    expect((await e.query("SELECT Tags t FROM costs WHERE ServiceName = 'OBJECT_STORAGE'"))[0]).toEqual({ t: null })
  }, 60_000)

})
