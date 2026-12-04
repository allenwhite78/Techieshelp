import { describe, expect, it } from 'vitest'
import { DEFAULTS, compare, monthsToBreakEven } from './Reservation.logic'

describe('reservation break-even', () => {
  it('break-even utilisation equals 1 - discount', () => {
    const [, y1, y3] = compare({ ...DEFAULTS, discount1: 35, discount3: 55 })
    expect(y1.breakEvenUse).toBe(65)
    expect(y3.breakEvenUse).toBeCloseTo(45, 9)
  })
  it('compares over three years at the expected usage', () => {
    const [od, y1, y3] = compare({ hourly: 1, instances: 1, discount1: 30, discount3: 50, upfrontPct: 0, expectedUse: 100 })
    expect(od.costOverTerm).toBe(8760 * 3)
    expect(y1.costOverTerm).toBeCloseTo(0.7 * 8760 * 3, 6)
    expect(y3.savingVsOd).toBeCloseTo(0.5 * 8760 * 3, 6)
    const low = compare({ hourly: 1, instances: 1, discount1: 30, discount3: 50, upfrontPct: 0, expectedUse: 40 })
    expect(low[2].savingVsOd).toBeLessThan(0)
  })
  it('works out months to break even with upfront payment', () => {
    expect(monthsToBreakEven(1, 40, 100, 0, 1)).toBe(0)
    expect(monthsToBreakEven(1, 40, 50, 0, 1)).toBeNull()
    const m = monthsToBreakEven(1, 40, 100, 100, 1)!
    expect(m).toBeCloseTo((0.6 * 8760) / 730, 6) // all-upfront pays back in 7.2 months
  })
})
