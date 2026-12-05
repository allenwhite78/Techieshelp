import { describe, expect, it } from 'vitest'
import { calculate } from './PowerCooling.logic'

const base = { items: [{ name: '2U server', qty: 10, watts: 500 }], loadPct: 100, pf: 1, supply: 'uk1' as const, pduAmps: 32, redundant: false, growthPct: 0 }

describe('Power & cooling', () => {
  it('converts watts to BTU/h, tons and amps', () => {
    const r = calculate(base)
    expect(r.watts).toBe(5000)
    expect(r.btu).toBeCloseTo(17060)
    expect(r.tons).toBeCloseTo(1.42, 2)
    expect(r.amps).toBeCloseTo(21.74, 2)
    expect(r.va).toBe(5000)
  })
  it('applies load %, power factor and growth', () => {
    const r = calculate({ ...base, loadPct: 60, pf: 0.95, growthPct: 20 })
    expect(r.withGrowth).toBeCloseTo(3600)
    expect(r.va).toBeCloseTo(3600 / 0.95)
  })
  it('three-phase line current', () => {
    expect(calculate({ ...base, supply: 'uk3' }).amps).toBeCloseTo(5000 / (Math.sqrt(3) * 400), 3)
  })
  it('sizes PDUs at 80% and doubles them for A+B', () => {
    const r = calculate({ ...base, items: [{ name: 'x', qty: 1, watts: 9000 }], pduAmps: 16 })
    expect(r.pduCapacityW).toBeCloseTo(230 * 16 * 0.8)
    expect(r.pdus).toBe(Math.ceil(9000 / 2944))
    expect(calculate({ ...base, items: [{ name: 'x', qty: 1, watts: 9000 }], pduAmps: 16, redundant: true }).pdus).toBe(2 * Math.ceil(9000 / 2944))
  })
})
