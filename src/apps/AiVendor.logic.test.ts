import { describe, expect, it } from 'vitest'
import { DEFAULTS, QUESTIONS, SAMPLE, assess, build, report, tier, toCsv, toMarkdown } from './AiVendor.logic'

describe('AI vendor questionnaire', () => {
  it('sizes the review to the risk', () => {
    expect(tier({ ...DEFAULTS, data: 'none', output: 'internal', kind: 'assistant' }).tier).toBe(1)
    expect(tier({ ...DEFAULTS, data: 'internal', output: 'customer', kind: 'feature' }).tier).toBe(2)
    expect(tier(SAMPLE).tier).toBe(3)
    expect(tier({ ...DEFAULTS, output: 'decisions' }).why).toContain('its output affects decisions about people')
  })
  it('includes agent questions only for agents', () => {
    expect(build(SAMPLE).some((q) => q.id === 'agent-approve')).toBe(true)
    expect(build({ ...DEFAULTS, actions: false, kind: 'assistant' }).some((q) => q.id === 'agent-approve')).toBe(false)
  })
  it('includes EU AI Act questions only with EU users', () => {
    expect(build(SAMPLE).some((q) => q.id === 'aiact')).toBe(true)
    expect(build({ ...SAMPLE, euUsers: false }).some((q) => q.id === 'aiact')).toBe(false)
  })
  it('light reviews are shorter', () => {
    expect(build({ ...DEFAULTS, data: 'none', output: 'internal', kind: 'assistant' }).length).toBeLessThan(build(SAMPLE).length)
  })
  it('has unique IDs', () => {
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length)
  })
  it('scores answers and flags critical gaps', () => {
    const all = Object.fromEntries(build(SAMPLE).map((q) => [q.id, 'good' as const]))
    expect(assess(SAMPLE, all).verdict).toBe('Acceptable')
    const a = assess(SAMPLE, { ...all, train: 'poor' })
    expect(a.verdict).toMatch(/Don’t proceed/)
    expect(assess(SAMPLE, {}).verdict).toBe('Not assessed yet')
  })
  it('exports a questionnaire and a report', () => {
    expect(toCsv(SAMPLE).split('\n')).toHaveLength(build(SAMPLE).length + 1)
    expect(toMarkdown(SAMPLE)).toMatch(/Review level 3/)
    expect(report(SAMPLE, { train: 'poor' }, { train: 'Uses data unless opted out' })).toMatch(/Uses data unless opted out \*\*\(critical\)\*\*/)
  })
})
