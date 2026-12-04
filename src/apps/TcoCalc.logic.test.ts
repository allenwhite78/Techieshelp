import { describe, expect, it } from 'vitest'
import { DEFAULTS, crossover, project } from './TcoCalc.logic'

const zero = { ...DEFAULTS, growthPct: 0, watts: 0, rackPerServerYear: 0, hwSupportPct: 0, storageTbOnPrem: 0, onPremLicencesYear: 0, networkYear: 0, onPremFte: 0, computeMonth: 0, cloudStorageTb: 0, egressTbMonth: 0, supportPct: 0, cloudLicencesYear: 0, migrationOneOff: 0, cloudFte: 0 }

describe('Cloud vs on-prem TCO', () => {
  it('buys hardware in year 1 and again at refresh', () => {
    const ys = project({ ...zero, years: 6, servers: 2, serverCost: 1000, refreshYears: 3 })
    expect(ys.map((y) => y.onPremCapex)).toEqual([2000, 0, 0, 2000, 0, 0])
  })
  it('defers capex when keeping existing hardware', () => {
    const ys = project({ ...zero, years: 4, servers: 2, serverCost: 1000, refreshYears: 5, buyNow: false, firstRefreshYear: 3 })
    expect(ys.map((y) => y.onPremCapex)).toEqual([0, 0, 2000, 0])
  })
  it('works out power with PUE', () => {
    const y = project({ ...zero, years: 1, servers: 1, serverCost: 0, watts: 1000, kwhPrice: 0.1, pue: 2 })[0]
    expect(y.onPrem).toBeCloseTo(8760 * 0.1 * 2, 6)
  })
  it('applies reservations, support and migration to cloud', () => {
    const ys = project({ ...zero, years: 2, servers: 0, computeMonth: 1000, commitDiscountPct: 50, supportPct: 10, migrationOneOff: 5000 })
    expect(ys[0].cloud).toBeCloseTo(1000 * 12 * 0.5 * 1.1 + 5000, 6)
    expect(ys[1].cloud).toBeCloseTo(1000 * 12 * 0.5 * 1.1, 6)
  })
  it('grows both sides and finds the crossover', () => {
    const ys = project({ ...zero, years: 5, servers: 10, serverCost: 5000, refreshYears: 5, computeMonth: 2000 })
    expect(ys[0].onPremCum).toBe(50000)
    const c = crossover(ys)
    expect(c).toEqual({ year: 3, cheaper: 'onprem' }) // cloud 24k/yr overtakes 50k capex in year 3
  })
})
