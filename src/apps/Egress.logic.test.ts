import { describe, expect, it } from 'vitest'
import { INTERNET, monthly, tiered } from './Egress.logic'

describe('egress estimator', () => {
  it('applies the free allowance and tiers', () => {
    expect(tiered(100, INTERNET.aws).cost).toBe(0)
    expect(tiered(1100, INTERNET.aws).cost).toBeCloseTo(90, 6)
    expect(tiered(60_000, INTERNET.aws).cost).toBeCloseTo(9900 * 0.09 + 40000 * 0.085 + 10000 * 0.07, 6)
  })
  it('charges AWS cross-AZ both ways, Azure not at all', () => {
    const f = { internetTB: 0, crossZoneTB: 10, interRegionTB: 0, otherContinent: false, natTB: 0 }
    expect(monthly('aws', f).crossZone).toBe(200)
    expect(monthly('azure', f).crossZone).toBe(0)
  })
  it('prices inter-region by continent on Azure', () => {
    const f = { internetTB: 0, crossZoneTB: 0, interRegionTB: 1, otherContinent: true, natTB: 0 }
    expect(monthly('azure', f).interRegion).toBe(50)
    expect(monthly('azure', { ...f, otherContinent: false }).interRegion).toBe(20)
  })
})
