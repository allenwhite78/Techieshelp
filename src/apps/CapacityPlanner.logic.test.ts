import { describe, expect, it } from 'vitest'
import { DEFAULTS, calculate, scaling } from './CapacityPlanner.logic'

describe('Capacity planner', () => {
  it('turns users into requests per second', () => {
    const r = calculate(DEFAULTS)
    expect(r.activeUsers).toBe(5000)
    expect(r.avgRps).toBeCloseTo(250) // 5000 × 60 × 3 / 3600
    expect(r.peakRps).toBeCloseTo(500)
    expect(r.concurrency).toBeCloseTo(60) // Little's law: 500 × 0.12
  })
  it('sizes instances from CPU per request, with spares spread evenly across zones', () => {
    const r = calculate(DEFAULTS)
    expect(r.rpsPerInstance).toBeCloseTo(48) // 2 vCPU × 1000 ms × 60% / 25 ms
    expect(r.instancesForLoad).toBe(11)
    expect(r.instances).toBe(12) // 11 + 1 spare, rounded to a multiple of 2 zones
    expect(r.perAz).toBe(6)
  })
  it('warns when losing a zone overloads the rest', () => {
    const r = calculate(DEFAULTS)
    expect(r.afterLoss).toBeGreaterThan(90)
    expect(r.warnings[0]).toMatch(/If a zone fails/)
    expect(calculate({ ...DEFAULTS, azs: 3, nPlus: 3 }).warnings.some((w) => /zone fails/.test(w))).toBe(false)
  })
  it('suggests autoscaling limits', () => {
    expect(scaling(DEFAULTS, calculate(DEFAULTS))).toMatch(/min instances: \d+\nmax instances: 18/)
  })
})
