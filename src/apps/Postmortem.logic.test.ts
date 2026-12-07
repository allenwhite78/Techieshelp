import { describe, expect, it } from 'vitest'
import { BLANK, SAMPLE, checks, dur, languageCheck, markdown, metrics } from './Postmortem.logic'

describe('postmortem', () => {
  it('measures detect, mitigate and resolve times', () => {
    const m = metrics(SAMPLE)
    expect([m.ttd, m.ttm, m.ttr]).toEqual([14, 44, 47])
    expect(dur(47)).toBe('47 min'); expect(dur(125)).toBe('2 h 5 min'); expect(dur(null)).toBe('–')
  })
  it('passes the sample and flags gaps', () => {
    expect(checks(SAMPLE)).toEqual([])
    const w = checks({ ...BLANK, actions: [{ text: 'x', type: 'Process', owner: '', due: '', priority: 'P2', ticket: '' }] }).join(' ')
    expect(w).toMatch(/impact started/)
    expect(w).toMatch(/contributing factors/)
    expect(w).toMatch(/prevents a repeat/)
    expect(w).toMatch(/no owner or due date/)
    const late = { ...SAMPLE, events: [...SAMPLE.events].reverse() }
    expect(checks(late).join(' ')).toMatch(/time order/)
  })
  it('spots blaming language', () => {
    expect(languageCheck(SAMPLE)).toEqual([])
    expect(languageCheck({ ...SAMPLE, trigger: 'Human error: the engineer should have checked the date' })).toEqual(['Human error', 'should have checked'])
  })
  it('writes Markdown', () => {
    const md = markdown(SAMPLE)
    expect(md).toContain('# Postmortem: Checkout errors after payment gateway certificate expiry')
    expect(md).toContain('| **Time to detect** | 14 min |')
    expect(md).toContain('| 2026-11-18 09:14 | Detected | Checkout error-rate alert fires (5% threshold) |')
    expect(md).toContain('- **Detection:** Certificate expiry monitoring')
  })
})
