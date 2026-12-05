import { describe, expect, it } from 'vitest'
import { SAMPLE, check, margin, score, sensitivity, toCsv, toMarkdown, winner } from './DecisionMatrix.logic'

describe('weighted decision matrix', () => {
  it('scores to 100% when every score is the maximum', () => {
    const m = { ...SAMPLE, scores: SAMPLE.scores.map((r) => r.map(() => 5)) }
    expect(score(m).every((x) => Math.abs(x.pct - 100) < 1e-9)).toBe(true)
    expect(score(m).every((x) => x.rank === 1)).toBe(true)
  })
  it('picks the SaaS option in the sample, and contributions add up', () => {
    expect(winner(SAMPLE).option).toBe('Contoso ServiceHub (SaaS)')
    const r = score(SAMPLE)[1]
    expect(r.contributions.reduce((a, b) => a + b, 0)).toBeCloseTo(r.pct)
    expect(margin(SAMPLE)).toBeGreaterThan(0)
  })
  it('sensitivity flags a weight that would flip the decision', () => {
    const m = { title: '', criteria: [{ name: 'Cost', weight: 5 }, { name: 'Fit', weight: 5 }], options: ['A', 'B'], scores: [[5, 1], [1, 4]] }
    expect(winner(m).option).toBe('A')
    const s = sensitivity(m)
    expect(s[0].ifRemoved).toBe('B')
    expect(s[1].ifDoubled).toBe('B')
  })
  it('clamps bad scores and handles zero weights', () => {
    const m = { title: '', criteria: [{ name: 'X', weight: 0 }], options: ['A', 'B'], scores: [[99], [-3]] }
    expect(check(m)).toContain('Give at least one criterion a weight above 0.')
    expect(score(m).every((x) => Number.isFinite(x.pct))).toBe(true)
  })
  it('exports Markdown and CSV safely', () => {
    const m = { ...SAMPLE, options: ['A | B', 'C, "D"', 'E'] }
    expect(toMarkdown(m)).toContain('A \\| B')
    expect(toCsv(m).split('\n')[0]).toBe('Criterion,Weight,A | B,"C, ""D""",E')
    expect(check({ ...SAMPLE, options: ['A', 'a'] })).toContain('Two options have the same name.')
  })
})
