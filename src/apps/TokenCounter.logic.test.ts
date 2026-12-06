import { describe, expect, it } from 'vitest'
import { DEFAULTS, SAMPLE, advice, budget, estimate, fits, pieces, stats } from './TokenCounter.logic'

const PROSE = 'The quick brown fox jumps over the lazy dog. Context windows are measured in tokens, not words, and a token is roughly three quarters of an English word. Long documents can fill a window faster than you expect, especially when they include tables, code or numbers.'

describe('token estimate', () => {
  it('lands in the normal range for English prose (3.5–5 chars per token)', () => {
    const s = stats(PROSE)
    expect(s.charsPerToken).toBeGreaterThan(3.5)
    expect(s.charsPerToken).toBeLessThan(5)
  })
  it('counts short common words as one token each', () => {
    expect(estimate('the cat sat')).toBe(3)
  })
  it('splits digits into groups of up to three', () => {
    expect(estimate('1234567')).toBe(3)
  })
  it('costs emoji and CJK more than Latin letters', () => {
    expect(estimate('🙂🙂')).toBeGreaterThanOrEqual(4)
    expect(estimate('東京都')).toBeGreaterThanOrEqual(2)
  })
  it('splits camelCase identifiers', () => {
    const p = pieces('getUserName').map((x) => x.text)
    expect(p).toEqual(['get', 'User', 'Name'])
  })
  it('keeps every character in the pieces', () => {
    const t = 'Line one\n\n  indented `code();` 42 🙂\tend'
    expect(pieces(t).map((p) => p.text).join('')).toBe(t)
  })
  it('is zero for empty text', () => expect(estimate('')).toBe(0))
})

describe('budget', () => {
  it('adds segments, overhead and output reserve', () => {
    const b = budget([{ name: 'a', text: 'the cat sat' }], { ...DEFAULTS, overhead: 100, output: 1000 })
    expect(b.input).toBe(103)
    expect(b.used).toBe(1103)
  })
  it('applies the model-family factor', () => {
    const a = budget(SAMPLE, { ...DEFAULTS, family: 'openai' }).input
    const c = budget(SAMPLE, { ...DEFAULTS, family: 'claude' }).input
    expect(c).toBeGreaterThan(a)
  })
  it('prices a call from input and output rates per million', () => {
    const b = budget([{ name: 'a', text: '' }], { ...DEFAULTS, overhead: 1_000_000, output: 1_000_000, inPrice: 3, outPrice: 15, calls: 10 })
    expect(b.perCall).toBe(18)
    expect(b.perBatch).toBe(180)
  })
  it('warns when it does not fit', () => {
    const s = { ...DEFAULTS, window: 8000, overhead: 9000 }
    expect(advice(budget([], s), s)[0]).toMatch(/doesn’t fit/)
    expect(fits(9000).find((w) => w.k === 8000)!.ok).toBe(false)
  })
})
