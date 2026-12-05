import { describe, expect, it } from 'vitest'
import { DEFAULTS, applyCommand, calc, check, policy, tierAt } from './StorageTiering.logic'

describe('storage lifecycle tiering', () => {
  it('places data in tiers by age', () => {
    expect(tierAt(10, DEFAULTS)).toBe('hot')
    expect(tierAt(60, DEFAULTS)).toBe('cool')
    expect(tierAt(120, DEFAULTS)).toBe('cold')
    expect(tierAt(400, DEFAULTS)).toBe('archive')
  })
  it('saves most of the cost when most data is old', () => {
    const r = calc(DEFAULTS)
    expect(r.before).toBeCloseTo(200 * 1024 * 0.018)
    expect(r.pct).toBeGreaterThan(60)
    expect(r.byTier.archive).toBeCloseTo(200 * 1024 * 0.6)
  })
  it('deleting removes data from the bill', () => {
    expect(calc({ ...DEFAULTS, deleteAfter: 300 }).byTier.archive).toBe(0)
  })
  it('validates the split and the order', () => {
    expect(check(DEFAULTS)).toEqual([])
    expect(check({ ...DEFAULTS, pct180: 50 })[0].msg).toMatch(/90%/)
    expect(check({ ...DEFAULTS, coldAfter: 45 }).some((x) => /early-deletion/.test(x.msg))).toBe(true)
  })
  it('policy JSON for both clouds', () => {
    const az = JSON.parse(policy(DEFAULTS))
    expect(az.rules[0].definition.actions.baseBlob.tierToArchive.daysAfterModificationGreaterThan).toBe(180)
    expect(az.rules[0].definition.filters.prefixMatch).toEqual(['logs/'])
    const aws = JSON.parse(policy({ ...DEFAULTS, cloud: 'aws', deleteAfter: 2555 }))
    expect(aws.Rules[0].Transitions.map((t: { StorageClass: string }) => t.StorageClass)).toEqual(['STANDARD_IA', 'GLACIER_IR', 'DEEP_ARCHIVE'])
    expect(aws.Rules[0].Expiration.Days).toBe(2555)
    expect(applyCommand({ ...DEFAULTS, cloud: 'aws' })).toContain('put-bucket-lifecycle-configuration')
  })
})
