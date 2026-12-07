import { describe, expect, it } from 'vitest'
import { DEFAULTS, checks, csv, grid, hourly, months, summary, tornado } from './AiRoi.logic'

const flat = { ...DEFAULTS, ramp: 0, oneOff: 0, ongoing: 0, horizon: 12, users: 10, price: 20, adoption: 100, hours: 1, realise: 100, rate: 30, weeks: 48 }

describe('AI ROI', () => {
  it('values hours saved per month', () => {
    const m = months(flat)[0]
    expect(m.value).toBeCloseTo(10 * 1 * 4 * 30) // 48/12 weeks a month
    expect(m.cost).toBe(200)
  })
  it('ramps adoption linearly', () => {
    const ms = months({ ...flat, ramp: 4 })
    expect(ms[0].adoption).toBeCloseTo(0.25)
    expect(ms[3].adoption).toBe(1)
    expect(ms[5].adoption).toBe(1)
  })
  it('puts one-off costs in month one and finds payback', () => {
    const s = summary({ ...flat, oneOff: 2000 })
    expect(s.ms[0].cost).toBe(2200)
    // net per month 1200−200=1000, month 1 = −1000, month 2 cum 0 → payback month 2
    expect(s.payback).toBe(2)
  })
  it('works out break-even hours per active user', () => {
    const s = summary({ ...flat, adoption: 50 })
    // yearly cost 2400; active 5; value per hour/week per year = 48×1×30=1440 → 2400/(5×1440)
    expect(s.breakEvenHours).toBeCloseTo(2400 / 7200)
  })
  it('returns no payback when it never pays', () => {
    expect(summary({ ...flat, hours: 0 }).payback).toBeNull()
  })
  it('works out a loaded hourly cost', () => {
    expect(hourly(50000, 25, 1650)).toBeCloseTo(37.88, 2)
  })
  it('grids hours and adoption', () => {
    const g = grid(flat)
    expect(g).toHaveLength(6)
    expect(g[0].cells[0].net).toBeLessThan(g[5].cells[3].net)
  })
  it('ranks sensitivity by swing', () => {
    const t = tornado(DEFAULTS)
    expect(t[0].swing).toBeGreaterThanOrEqual(t[t.length - 1].swing)
  })
  it('flags currency mismatch and optimism', () => {
    const c = checks({ ...DEFAULTS, preset: 'chatgpt', currency: '£', hours: 6, realise: 100 }).map((x) => x.text).join(' ')
    expect(c).toMatch(/US dollars/)
    expect(c).toMatch(/optimistic/)
    expect(c).toMatch(/rarely all becomes value/)
  })
  it('exports a CSV row per month', () => {
    expect(csv({ ...DEFAULTS, horizon: 12 }).split('\n')).toHaveLength(13)
  })
})
