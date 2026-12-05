import { describe, expect, it } from 'vitest'
import { DEFAULTS, calc, verdict } from './LinkBudget.logic'

describe('fibre link budget', () => {
  it('10GBASE-SR over 250 m of OM4 with 4 connectors', () => {
    const r = calc(DEFAULTS)
    expect(r.cable).toBeCloseTo(0.75)
    expect(r.total).toBeCloseTo(2.75)
    expect(r.budget).toBe(2.9)
    expect(r.ok).toBe(true)
    expect(verdict(r, DEFAULTS)).toMatch(/only 0\.15 dB/)
  })
  it('too far for SR on OM3', () => {
    const i = { ...DEFAULTS, fibre: 'OM3' as const, metres: 350 }
    expect(calc(i).withinReach).toBe(false)
    expect(verdict(calc(i), i)).toMatch(/beyond 10GBASE-SR’s 300 m reach/)
  })
  it('single-mode optic on multimode fibre is flagged', () => {
    const i = { ...DEFAULTS, optic: '10g-lr' }
    expect(calc(i).compatible).toBe(false)
  })
  it('LR over 8 km of OS2', () => {
    const i = { ...DEFAULTS, optic: '10g-lr', fibre: 'OS2' as const, metres: 8000, connectors: 2, splices: 4, spliceLoss: 0.1 }
    const r = calc(i)
    expect(r.total).toBeCloseTo(3.2 + 1.0 + 0.4)
    expect(r.ok).toBe(true)
  })
})
