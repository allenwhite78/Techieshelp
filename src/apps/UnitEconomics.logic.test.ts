import { describe, expect, it } from 'vitest'
import { DEFAULTS, calc, insight, split, toCsv } from './UnitEconomics.logic'

describe('unit economics', () => {
  it('splits fixed and variable', () => {
    const s = split(DEFAULTS)
    expect(s.total).toBe(10250)
    expect(s.fixed).toBeCloseTo(1680 + 1820 + 180 + 65 + 210 + 1200)
  })
  it('unit cost now and falling with growth', () => {
    const r = calc(DEFAULTS)
    expect(r.now).toBeCloseTo(10250 / 4000)
    expect(r.end.unitCost).toBeLessThan(r.now)
    expect(r.proj).toHaveLength(13)
    expect(r.fixedPerUnit + r.varPerUnit).toBeCloseTo(r.now)
  })
  it('break-even volume for a target', () => {
    const r = calc(DEFAULTS)
    expect(r.breakEvenVolume!).toBeCloseTo(r.fixed / (2 - r.varPerUnit))
    expect(calc({ ...DEFAULTS, target: 0.5 }).breakEvenVolume).toBeNull()
    expect(insight({ ...DEFAULTS, target: 0.5 }, calc({ ...DEFAULTS, target: 0.5 })).some((x) => /won’t get you there/.test(x))).toBe(true)
  })
  it('CSV and zero volume safety', () => {
    expect(toCsv(DEFAULTS, calc(DEFAULTS)).split('\n')).toHaveLength(14)
    expect(Number.isFinite(calc({ ...DEFAULTS, volume: 0 }).now)).toBe(true)
  })
})
