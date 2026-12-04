import { describe, expect, it } from 'vitest'
import { allowedDowntime, availabilityFrom, composite, decodeComponents, encodeComponents, fmtPct, formatDuration, parsePercent } from './SlaCalculator.logic'

describe('allowedDowntime', () => {
  it('99.9% is about 8h 45m 57s a year and 43m 50s a month', () => {
    const d = Object.fromEntries(allowedDowntime(99.9).map((p) => [p.key, p.downtime]))
    expect(formatDuration(d.year)).toBe('8h 45m 58s')
    expect(formatDuration(d.month)).toBe('43m 50s')
    expect(formatDuration(d.day)).toBe('1m 26s')
  })
  it('five nines is about 5 minutes a year', () => {
    const y = allowedDowntime(99.999).find((p) => p.key === 'year')!.downtime
    expect(Math.round(y)).toBe(316)
  })
})

describe('reverse and composite', () => {
  it('converts downtime back to availability', () => {
    expect(availabilityFrom(3600, 'day')).toBeCloseTo(95.8333, 3)
  })
  it('multiplies components in series', () => {
    expect(composite([{ name: 'app', sla: 99.95, copies: 1 }, { name: 'db', sla: 99.99, copies: 1 }])).toBeCloseTo(99.94005, 4)
  })
  it('redundant copies raise availability', () => {
    expect(composite([{ name: 'vm', sla: 99.9, copies: 2 }])).toBeCloseTo(99.9999, 4)
  })
  it('round-trips URL encoding', () => {
    const cs = [{ name: 'Front Door', sla: 99.99, copies: 1 }, { name: 'App Service', sla: 99.95, copies: 2 }]
    expect(decodeComponents(encodeComponents(cs))).toEqual(cs)
  })
})

describe('formatting & validation', () => {
  it('formats durations', () => {
    expect(formatDuration(0.5)).toBe('500ms')
    expect(formatDuration(90061)).toBe('1d 1h 1m')
  })
  it('formats percentages with meaningful precision', () => {
    expect(fmtPct(99.94005)).toBe('99.94%')
    expect(fmtPct(99.9999)).toBe('99.9999%')
  })
  it('validates', () => {
    expect(parsePercent('abc')).toMatch(/Enter/)
    expect(parsePercent('101')).toMatch(/at most 100/)
    expect(parsePercent('99.9%')).toBe(99.9)
  })
})
