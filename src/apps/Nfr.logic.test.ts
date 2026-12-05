import { describe, expect, it } from 'vitest'
import { ATTRS, VAGUE, build, initial, markdown, toCsv } from './Nfr.logic'

describe('NFR builder', () => {
  it('builds numbered requirements for selected attributes', () => {
    const rows = build(initial())
    expect(rows.map((r) => r.id)).toEqual(['NFR-AV-01', 'NFR-PF-01', 'NFR-RC-01', 'NFR-RC-02', 'NFR-SE-01', 'NFR-SE-02', 'NFR-SE-03', 'NFR-OB-01'])
    expect(rows[0].measure).toContain('44 min')
  })
  it('uses the values entered', () => {
    const s = initial(['availability', 'scalability'])
    s.sel.availability.values.pct = '99.99'
    s.sel.scalability.values = { users: '1000', growth: '100', scaleMins: '5' }
    const rows = build(s)
    expect(rows[0].req).toContain('99.99%')
    expect(rows[0].measure).toContain('4.4 min')
    expect(rows[1].req).toContain('8,000')
  })
  it('every attribute generates statements with defaults', () => {
    const s = initial(ATTRS.map((a) => a.id))
    expect(build(s).length).toBeGreaterThanOrEqual(ATTRS.length)
    expect(markdown(s)).toContain('| ID | Attribute |')
    expect(toCsv(s).split('\n')[0]).toBe('ID,Attribute,Requirement,Measure,Acceptance test')
  })
  it('flags vague wording', () => {
    expect(VAGUE.test('The system must be fast and user-friendly')).toBe(true)
    expect(VAGUE.test('95% of requests complete within 500 ms')).toBe(false)
  })
})
