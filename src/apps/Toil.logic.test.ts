import { describe, expect, it } from 'vitest'
import { EMPTY, SAMPLE, analyse, checks, csv, markdown, months, summary } from './Toil.logic'

describe('toil ROI', () => {
  it('works out time and money per task', () => {
    const r = analyse(SAMPLE)
    const print = r.find((x) => x.name.startsWith('Restarting'))!
    expect(print.hoursNow).toBeCloseTo((40 * 25) / 60, 5) // 10 min + 15 switching
    expect(print.hoursAfter).toBeCloseTo(0.5, 5)
    expect(print.paybackMonths).toBeCloseTo((6 * 45) / ((40 * 25 / 60 - 0.5) * 45), 5)
    const starters = r.find((x) => x.name.startsWith('New starter'))!
    expect(starters.hoursNow).toBeCloseTo((25 * (45 + 0.08 * 60)) / 60, 5)
    expect(r[0].score).toBeGreaterThanOrEqual(r[1].score)
  })
  it('summarises the team', () => {
    const s = summary(SAMPLE)
    expect(Math.round(s.capacity)).toBe(813)
    expect(s.toilPct).toBeGreaterThan(0)
    expect(s.saved).toBeLessThan(s.toil)
  })
  it('advises', () => {
    expect(checks(EMPTY)[0].level).toBe('info')
    expect(checks(SAMPLE).some((a) => /Quick wins/.test(a.text))).toBe(true)
    const heavy = { ...SAMPLE, teamSize: 1, hoursPerWeek: 10 }
    expect(checks(heavy).some((a) => /caps it at 50%/.test(a.text))).toBe(true)
    expect(months(null)).toBe('never')
    expect(months(0.4)).toBe('under a month')
  })
  it('exports', () => {
    expect(csv(SAMPLE).split('\n')).toHaveLength(8)
    expect(markdown(SAMPLE)).toContain('# Automation business case')
  })
})
