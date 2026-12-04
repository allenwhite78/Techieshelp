import { describe, expect, it } from 'vitest'
import { DEFAULTS, estimate, fmtHours } from './Backup.logic'

describe('backup calculator', () => {
  it('sizes simple retention', () => {
    const r = estimate({ ...DEFAULTS, scheme: 'simple', dataTB: 10, changePct: 5, reduction: 2, days: 30, offsite: false })
    expect(r.fullTB).toBe(5)
    expect(r.incTB).toBe(0.25)
    expect(r.totalTB).toBeCloseTo(5 + 29 * 0.25, 9)
  })
  it('GFS with full copies costs more than block-clone', () => {
    const base = { ...DEFAULTS, dataTB: 10, changePct: 2, reduction: 2, daily: 7, weekly: 4, monthly: 12, yearly: 0, offsite: false }
    const full = estimate({ ...base, storage: 'full-copies' })
    const clone = estimate({ ...base, storage: 'block-clone' })
    expect(full.totalTB).toBeCloseTo(5 + 6 * 0.1 + 16 * 5, 9)
    expect(clone.totalTB).toBeCloseTo(5 + 6 * 0.1 + 4 * 5 * (1 - 0.98 ** 7) + 12 * 5 * (1 - 0.98 ** 30), 9)
    expect(clone.totalTB).toBeLessThan(full.totalTB)
  })
  it('caps a point at one full and doubles for off-site', () => {
    const r = estimate({ ...DEFAULTS, dataTB: 10, changePct: 10, reduction: 1, daily: 1, weekly: 0, monthly: 0, yearly: 2, offsite: true, storage: 'block-clone' })
    expect(r.breakdown.find((b) => b.label.includes('yearly'))!.tb).toBeCloseTo(20, 6)
    expect(r.totalTB).toBeCloseTo(2 * (10 + 20), 6)
  })
  it('works out transfer windows', () => {
    const r = estimate({ ...DEFAULTS, dataTB: 1, reduction: 1, mbps: 1000, linkEfficiency: 100 })
    expect(r.fullHours).toBeCloseTo(1e12 / (125e6 * 3600), 6)
    expect(fmtHours(2.22)).toBe('2.2 h')
    expect(fmtHours(72)).toBe('3.0 days')
  })
})
