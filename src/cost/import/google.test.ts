import { describe, expect, it } from 'vitest'
import { GCP_COLUMNS, googleJsonToCsv, googleRowsToCsv, looksLikeGoogle, looksLikeJson } from './google'

const csv = (b: Uint8Array) => new TextDecoder().decode(b).trim().split('\n')

describe('Google Cloud billing export reader', () => {
  it('writes a cost line, then one line per credit', () => {
    const out = csv(googleRowsToCsv([{ billing_account_id: 'A', cost: 10, service: { description: 'Compute Engine' }, credits: [{ amount: -1, type: 'FREE_TIER', name: 'Free tier' }, { amount: -2.5, type: 'DISCOUNT', name: 'Discount' }], usage_start_time: '2026-11-01 00:00:00 UTC' }]))
    expect(out[0]).toBe(GCP_COLUMNS.join(','))
    expect(out).toHaveLength(4)
    expect(out[1]!.startsWith('cost,10,A')).toBe(true)
    expect(out[2]!.startsWith('credit,-1,A')).toBe(true)
    expect(out[1]).toContain('2026-11-01T00:00:00Z')
  })
  it('reads Parquet-shaped lists ({ element }) and Date times', () => {
    const out = csv(googleRowsToCsv([{ billing_account_id: 'A', cost: 1, service: { description: 'X' }, usage_start_time: new Date('2026-11-01T00:00:00Z'), credits: [{ element: { amount: -0.5, type: 'PROMOTION' } }], labels: [{ element: { key: 'team', value: 'data' } }] }]))
    expect(out).toHaveLength(3)
    expect(out[1]).toContain('2026-11-01T00:00:00Z')
    expect(out[1]).toContain('"{""team"":""data""}"')
  })
  it('recognises the export and refuses other JSON', () => {
    expect(looksLikeGoogle({ billing_account_id: 'A', cost: 1, service: {} })).toBe(true)
    expect(looksLikeGoogle({ cost: 1 })).toBe(false)
    expect(googleJsonToCsv('{"a":1}\n')).toBeNull()
    expect(googleJsonToCsv('not json')).toBeNull()
    expect(looksLikeJson(new TextEncoder().encode('  {"a":1}'))).toBe(true)
    expect(looksLikeJson(new TextEncoder().encode('a,b\n1,2'))).toBe(false)
  })
})
