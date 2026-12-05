import { describe, expect, it } from 'vitest'
import { SAMPLE, counts, priority, quadrant, ranked, toCsv, toMarkdown } from './TechDebt.logic'

const it0 = { title: 'x', area: '', impact: 3, risk: 3, effort: 3, owner: '', notes: '' }

describe('tech debt register', () => {
  it('scores and classifies', () => {
    expect(priority({ ...it0, impact: 2, risk: 5, effort: 1 })).toBe(7)
    expect(quadrant({ ...it0, impact: 2, risk: 5, effort: 1 })).toBe('quick-win')
    expect(quadrant({ ...it0, impact: 4, risk: 4, effort: 4 })).toBe('major')
    expect(quadrant({ ...it0, impact: 1, risk: 2, effort: 2 })).toBe('fill-in')
    expect(quadrant({ ...it0, impact: 1, risk: 2, effort: 5 })).toBe('reconsider')
  })
  it('ranks the sample with the connection strings first and the VB6 rewrite last', () => {
    const r = ranked(SAMPLE)
    expect(r[0].title).toMatch(/connection strings/)
    expect(r[r.length - 1].title).toMatch(/VB6/)
    expect(counts(SAMPLE)['quick-win']).toBe(2)
  })
  it('clamps silly scores and skips blank rows', () => {
    expect(priority({ ...it0, impact: 99, risk: -3, effort: 0 })).toBe(6)
    expect(ranked([{ ...it0, title: ' ' }])).toEqual([])
  })
  it('exports', () => {
    expect(toCsv(SAMPLE).split('\n')).toHaveLength(SAMPLE.length + 1)
    expect(toMarkdown([{ ...it0, title: 'a | b' }])).toContain('a \\| b')
  })
})
