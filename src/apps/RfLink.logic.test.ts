import { describe, expect, it } from 'vitest'
import { DEFAULTS, advice, budget, byDistance, byPreset, fspl, pathLoss } from './RfLink.logic'

describe('RF link budget', () => {
  it('free-space path loss matches the textbook value', () => {
    expect(fspl(1000, 2400)).toBeCloseTo(100.04, 1) // 1 km at 2.4 GHz ≈ 100 dB
    expect(fspl(1000, 868)).toBeCloseTo(91.21, 1)
  })
  it('log-distance with n=2 equals free space', () => {
    const s = { ...DEFAULTS, env: 'free', brick: 0 }
    expect(pathLoss(s, 1000)).toBeCloseTo(fspl(1000, s.freq), 6)
  })
  it('works out EIRP, MAPL and margin', () => {
    const b = budget({ ...DEFAULTS, brick: 0 })
    expect(b.eirp).toBeCloseTo(15.5)
    expect(b.mapl).toBeCloseTo(15.5 + 5 - 1 + 132)
    expect(b.rx - DEFAULTS.sens).toBeCloseTo(b.linkMargin)
  })
  it('range at the margin gives exactly the requested margin', () => {
    const b = budget(DEFAULTS)
    const at = budget({ ...DEFAULTS, distance: b.range })
    expect(at.linkMargin).toBeCloseTo(DEFAULTS.margin, 6)
    expect(b.rangeNoMargin).toBeGreaterThan(b.range)
  })
  it('walls shorten range', () => {
    expect(budget({ ...DEFAULTS, concrete: 2 }).range).toBeLessThan(budget(DEFAULTS).range)
  })
  it('slower LoRa spreading factors reach further', () => {
    const r = byPreset(DEFAULTS)
    const sf7 = r.find((x) => x.p.key === 'lora7')!.r.range, sf12 = r.find((x) => x.p.key === 'lora12')!.r.range
    expect(sf12).toBeGreaterThan(sf7 * 2)
    expect(r.every((x) => x.p.freq === 868)).toBe(true)
  })
  it('lists distances with margins including the chosen one', () => {
    expect(byDistance(DEFAULTS).some((x) => x.d === DEFAULTS.distance)).toBe(true)
  })
  it('warns about EIRP limits and failing links', () => {
    expect(advice({ ...DEFAULTS, tx: 20 }).join(' ')).toMatch(/over the 16.15 dBm/)
    expect(advice({ ...DEFAULTS, distance: 50000 }).join(' ')).toMatch(/won’t work/)
  })
})
