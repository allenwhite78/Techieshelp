import { describe, expect, it } from 'vitest'
import { batteryWh, runtimeMinutes, sizeUps, totalWatts } from './Ups.logic'

describe('UPS estimator', () => {
  it('totals the load', () => {
    expect(totalWatts([{ name: 'a', watts: 200, qty: 2 }, { name: 'b', watts: 50, qty: 1 }])).toBe(450)
  })
  it('sizes with headroom and power factor', () => {
    expect(sizeUps(800, 0.9, 25)).toMatchObject({ minW: 1000, suggestedVA: 1500 })
    expect(sizeUps(100000).suggestedVA).toBeNull()
  })
  it('estimates runtime, worse at high load', () => {
    const wh = batteryWh(12, 9, 4) // 432 Wh
    expect(wh).toBe(432)
    const light = runtimeMinutes(100, wh)
    const heavy = runtimeMinutes(800, wh)
    expect(light).toBeGreaterThan(heavy * 8) // more than linear
    expect(runtimeMinutes(100, wh, { peukert: 1 })).toBeCloseTo((432 * 0.8 * 0.9 / 100) * 60, 6)
    expect(runtimeMinutes(0, wh)).toBe(0)
  })
})
