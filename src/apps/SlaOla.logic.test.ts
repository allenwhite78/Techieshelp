import { describe, expect, it } from 'vitest'
import { EMPTY, SAMPLE, chain, checks, csv, downtime, hoursPerWeek, ola, sla } from './SlaOla.logic'

describe('SLA and OLA builder', () => {
  it('works out service hours and downtime', () => {
    expect(hoursPerWeek('24x7', '', '')).toBe(168)
    expect(hoursPerWeek('business', '08:00', '18:00')).toBe(50)
    expect(hoursPerWeek('extended', '07:00', '22:00')).toBe(105)
    const d = downtime(SAMPLE)
    expect(Math.round(d.monthHours)).toBe(455)
    expect(Math.round(d.allowedMin)).toBe(27)
  })
  it('adds up the OLA chain', () => {
    const c = chain(SAMPLE)
    expect(c[0].used).toBeCloseTo(10 / 60 + 0.25 + 15 / 60 + 2.5, 5)
    expect(c.every((x) => x.used <= x.sla)).toBe(true)
  })
  it('passes the sample and flags real problems', () => {
    expect(checks(SAMPLE)[0].level).toBe('ok')
    const bad = { ...SAMPLE, targets: { ...SAMPLE.targets, P1: { ...SAMPLE.targets.P1, resolve: 2 } } }
    expect(checks(bad).some((a) => /P1: the OLAs add up to/.test(a.text))).toBe(true)
    const sup = { ...SAMPLE, teams: SAMPLE.teams.map((t) => (t.kind === 'supplier' ? { ...t, targets: { ...t.targets, P1: { response: 60, resolve: 3 } } } : t)) }
    expect(checks(sup).some((a) => /Fabrikam Hosting \(supplier\): its contract allows longer/.test(a.text))).toBe(true)
    const t = checks({ ...EMPTY, credits: [{ below: 99.9, credit: 60 }], targets: { ...EMPTY.targets, P3: { ...EMPTY.targets.P3, response: 5 } } }).map((a) => a.text).join('\n')
    expect(t).toMatch(/P3 targets are tighter than P2/)
    expect(t).toMatch(/No exclusions/)
    expect(t).toMatch(/pay credits while meeting/)
    expect(t).toMatch(/no internal team works 24×7/)
  })
  it('writes the documents', () => {
    const s = sla(SAMPLE)
    expect(s).toContain('# Service Level Agreement: Customer Portal')
    expect(s).toContain('07:00–22:00 every day')
    expect(s).toContain('| P1 | 15 minutes | 4 hours | 24×7 | 90% of incidents |')
    expect(s).toContain('| 99.9% | 5% |')
    expect(ola(SAMPLE, SAMPLE.teams[0])).toContain('| P1 | 10 minutes | 15 minutes | 4 hours |')
    expect(ola(SAMPLE, SAMPLE.teams[2])).toContain('Underpinning contract')
    expect(csv(SAMPLE).trim().split('\n')).toHaveLength(1 + 4 + 12)
  })
})
