import { describe, expect, it } from 'vitest'
import { DEFAULTS, calc, rate, setup } from './SpotSavings.logic'

describe('spot savings', () => {
  it('rates workloads', () => {
    expect(rate(DEFAULTS.workloads[0]).rating).toBe('good')
    expect(rate(DEFAULTS.workloads[2]).rating).toBe('possible')
    expect(rate(DEFAULTS.workloads[4]).rating).toBe('avoid')
    expect(rate({ ...DEFAULTS.workloads[2], instances: 1 }).rating).toBe('avoid')
  })
  it('savings exclude unsuitable workloads and subtract rework', () => {
    const r = calc(DEFAULTS)
    const etl = r.rows[0]
    expect(etl.onDemand).toBeCloseTo(8 * 0.384 * 200)
    expect(etl.spot).toBeCloseTo(etl.onDemand * 0.3)
    expect(etl.rework).toBeGreaterThan(0)
    expect(r.saving).toBeLessThan(r.savingIfAll)
  })
  it('clamps the discount and has setup commands', () => {
    expect(calc({ ...DEFAULTS, discount: 150 }).rows[0].spot).toBeGreaterThan(0)
    expect(setup()).toContain('--priority Spot')
  })
})
