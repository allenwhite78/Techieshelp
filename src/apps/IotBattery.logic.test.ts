import { describe, expect, it } from 'vitest'
import { DEFAULTS, advice, byCell, byInterval, calculate, fmtInterval, fmtLife, intervalFor } from './IotBattery.logic'

describe('IoT battery life', () => {
  it('averages current over the cycle', () => {
    // 10 µA sleep, 10 mA for 1 s every 100 s → (10 × 99 + 10,000 × 1) / 100 = 109.9 µA
    const r = calculate({ ...DEFAULTS, sleepUa: 10, activeMa: 10, activeMs: 1000, txMa: 0, txMs: 0, rxMa: 0, rxMs: 0, intervalMin: 100 / 60 })
    expect(r.avgUa).toBeCloseTo(109.9, 5)
  })
  it('works out life with derating and self-discharge', () => {
    const i = { ...DEFAULTS, mAh: 1000, derate: 0, selfPctYear: 0, sleepUa: 100, activeMa: 0, activeMs: 0, txMa: 0, txMs: 0, rxMa: 0, rxMs: 0 }
    expect(calculate(i).lifeYears).toBeCloseTo(1000 / (0.1 * 8760), 5) // 100 µA continuous
    expect(calculate({ ...i, derate: 20 }).lifeYears).toBeCloseTo(800 / 876, 5)
    expect(calculate({ ...i, selfPctYear: 10 }).lifeYears).toBeCloseTo(1000 / (876 + 100), 5)
    expect(calculate({ ...i, count: 2 }).lifeYears).toBeCloseTo(2000 / 876, 5)
  })
  it('gives a sensible life for the LoRaWAN default', () => {
    const r = calculate(DEFAULTS)
    expect(r.lifeYears).toBeGreaterThan(4)
    expect(r.lifeYears).toBeLessThan(15)
    expect(r.share.tx + r.share.rx + r.share.active + r.share.sleep).toBeCloseTo(1, 6)
  })
  it('gets longer with longer intervals', () => {
    const lives = byInterval(DEFAULTS).map((x) => x.r.lifeYears)
    expect([...lives].sort((a, b) => a - b)).toEqual(lives)
  })
  it('warns when radio peaks exceed a coin cell', () => {
    const r = calculate({ ...DEFAULTS, cell: 'cr2032', mAh: 225 })
    expect(r.pulseWarn).toBe(true)
    expect(advice({ ...DEFAULTS, cell: 'cr2032', mAh: 225 }, r).join(' ')).toMatch(/Peak current of 120 mA/)
    expect(byCell(DEFAULTS).find((x) => x.c.key === '2aa-li')!.r.pulseWarn).toBe(false)
  })
  it('finds the interval needed for a target life', () => {
    const m = intervalFor(DEFAULTS, 5)!
    expect(calculate({ ...DEFAULTS, intervalMin: m }).lifeYears).toBeCloseTo(5, 2)
    expect(intervalFor({ ...DEFAULTS, sleepUa: 500 }, 5)).toBeNull()
  })
  it('formats', () => {
    expect(fmtLife(0.05)).toBe('18.3 days')
    expect(fmtLife(0.5)).toBe('6.0 months')
    expect(fmtLife(500)).toBe('100+ years')
    expect(fmtInterval(1 / 60)).toBe('1 s')
    expect(fmtInterval(90)).toBe('1.5 h')
  })
})
