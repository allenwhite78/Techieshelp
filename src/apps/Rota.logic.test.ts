import { describe, expect, it } from 'vitest'
import { EMPTY, SAMPLE, awayDays, build, checks, csv, ics, kindOf, markdown } from './Rota.logic'

describe('on-call rota', () => {
  it('parses leave', () => {
    expect(awayDays('2027-01-04..2027-01-06, 2027-02-01').days.size).toBe(4)
    expect(awayDays('nonsense').errors).toHaveLength(1)
    expect(kindOf(new Date('2027-03-26T00:00:00Z'))).toBe('bank')
    expect(kindOf(new Date('2027-01-09T00:00:00Z'))).toBe('weekend')
  })
  it('builds a fair rota around leave', () => {
    const { shifts, stats, gaps } = build(SAMPLE)
    expect(shifts).toHaveLength(13)
    expect(gaps).toBe(0)
    expect(shifts[0].primary).not.toBe('Dev') // Dev is away week 1
    for (const s of shifts) expect(s.primary).not.toBe(s.secondary)
    const chloe = shifts.find((s) => s.from === '2027-03-29')!
    expect(chloe.primary).not.toBe('Chloe')
    expect(chloe.secondary).not.toBe('Chloe')
    expect(stats.reduce((a, s) => a + s.primary, 0)).toBe(13)
    const ps = stats.map((s) => s.primary)
    expect(Math.max(...ps) - Math.min(...ps)).toBeLessThanOrEqual(1)
    expect(stats.reduce((a, s) => a + s.bank, 0)).toBe(2) // Good Friday and Easter Monday 2027
    expect(stats.every((s) => s.backToBack === 0)).toBe(true)
  })
  it('flags small teams, gaps and back-to-back shifts', () => {
    const small = { ...SAMPLE, people: SAMPLE.people.slice(0, 2) }
    const t = checks(small).map((a) => a.text).join('\n')
    expect(t).toMatch(/2 people/)
    expect(build({ ...small, people: [{ name: 'Solo', away: '2027-01-04..2027-01-10' }] }).gaps).toBeGreaterThan(0)
    expect(checks(EMPTY)[0].level).toBe('info')
    expect(checks(SAMPLE)[0].level).toBe('ok')
  })
  it('exports CSV, Markdown and ICS', () => {
    expect(csv(SAMPLE).split('\n')[0]).toBe('From,To,Primary,Secondary,Weekend days,Bank holidays')
    expect(markdown(SAMPLE)).toContain('## Fairness')
    const c = ics(SAMPLE, new Date('2026-12-07T10:00:00Z'))
    expect(c.match(/BEGIN:VEVENT/g)).toHaveLength(26)
    expect(c).toContain('DTSTART;TZID=Europe/London:20270104T090000')
    expect(c).toContain('DTEND;TZID=Europe/London:20270111T090000')
    expect(c).toContain('\r\n')
  })
})
