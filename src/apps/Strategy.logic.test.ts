import { describe, expect, it } from 'vitest'
import { EMPTY, SAMPLE, checks, load, markdown, onePage, qIndex, qLabel, quarters } from './Strategy.logic'

describe('IT strategy on a page', () => {
  it('handles quarters', () => {
    expect(qIndex('2027 Q3')).toBe(2027 * 4 + 2)
    expect(qLabel(qIndex('2028 Q1')!)).toBe('2028 Q1')
    expect(qIndex('soon')).toBeNull()
    const q = quarters(SAMPLE)
    expect(qLabel(q[0])).toBe('2027 Q1')
    expect(qLabel(q[q.length - 1])).toBe('2029 Q2')
    expect(Math.max(...load(SAMPLE).map((x) => x.count))).toBe(4)
  })
  it('passes the sample', () => { expect(checks(SAMPLE)[0].level).toBe('ok') })
  it('catches weak strategies', () => {
    expect(checks(EMPTY)[0].level).toBe('info')
    const s = { ...SAMPLE, vision: 'Be an innovative, best-in-class digital transformation partner', stop: '', objectives: [...SAMPLE.objectives, { name: 'Happier users', measure: '', target: '', by: '' }], initiatives: [...SAMPLE.initiatives, { name: 'Shiny project', objective: 9, start: '2027 Q1', end: '2027 Q4', owner: '', cost: 0 }] }
    const t = checks(s).map((a) => a.text).join('\n')
    expect(t).toMatch(/innovat/)
    expect(t).toMatch(/No measure or target for: Happier users/)
    expect(t).toMatch(/No initiatives deliver: Happier users/)
    expect(t).toMatch(/Shiny project isn’t linked/)
    expect(t).toMatch(/No owner for Shiny project/)
    expect(t).toMatch(/initiatives run at once/)
    expect(t).toMatch(/stop doing/)
  })
  it('writes Markdown and a one-page HTML', () => {
    const md = markdown(SAMPLE)
    expect(md).toContain('# Contoso IT strategy, 2027 to 2029')
    expect(md).toContain('| Faster delivery to customers | Lead time from idea to production | Under 2 weeks | 2028 Q4 |')
    expect(md).toContain('Total investment: £1,260,000')
    const h = onePage({ ...SAMPLE, org: 'A & B' })
    expect(h).toContain('A &amp; B IT strategy')
    expect(h).toContain('size: A4 landscape')
    expect((h.match(/class="on o/g) ?? []).length).toBeGreaterThan(20)
  })
})
