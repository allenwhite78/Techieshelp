import { describe, expect, it } from 'vitest'
import { MODELS, compareAll, estimate, estimateTokens, formatTokens, formatUsd, type Usage } from './LlmCost.logic'

const m = (k: string) => MODELS.find((x) => x.key === k)!
const base: Usage = { inputTokens: 1_000_000, outputTokens: 1_000_000, cachedPct: 0, requestsPerDay: 1, daysPerMonth: 30, batch: false }

describe('LLM cost estimator', () => {
  it('prices a million in and out at the list rate', () => {
    expect(estimate(m('claude-sonnet-5-6'), { ...base, inputTokens: 50_000 }).perRequest).toBeCloseTo(0.1 + 10, 6)
  })
  it('applies cache-hit pricing to the cached share', () => {
    const e = estimate(m('claude-sonnet-5-6'), { ...base, inputTokens: 1000, outputTokens: 0, cachedPct: 50 })
    expect(e.perRequest).toBeCloseTo((500 * 2 + 500 * 0.1) / 1e6, 12)
  })
  it('halves everything with batch', () => {
    const a = estimate(m('gpt-6.2-sol'), { ...base, inputTokens: 10_000 })
    const b = estimate(m('gpt-6.2-sol'), { ...base, inputTokens: 10_000, batch: true })
    expect(b.perRequest).toBeCloseTo(a.perRequest / 2, 9)
  })
  it('switches to long-context rates over the threshold', () => {
    const e = estimate(m('claude-haiku-5-5'), { ...base, inputTokens: 150_000, outputTokens: 0 })
    expect(e.longContext).toBe(true)
    expect(e.perRequest).toBeCloseTo(0.15 * 0.5, 9)
    expect(estimate(m('gpt-6.2-sol'), { ...base, inputTokens: 272_000 }).longContext).toBe(false)
    expect(estimate(m('gpt-6.2-sol'), { ...base, inputTokens: 272_001 }).longContext).toBe(true)
  })
  it('follows a published price change from its date', () => {
    const u = { ...base, inputTokens: 1_000_000, outputTokens: 0 }
    expect(estimate(m('gemini-3.8-flash'), u, '2026-12-31').perRequest).toBeCloseTo(0.75, 9)
    expect(estimate(m('gemini-3.8-flash'), u, '2027-01-01').perRequest).toBeCloseTo(1.5, 9)
    expect(estimate(m('gemini-3.8-flash'), { ...u, batch: true }, '2027-01-01').perRequest).toBeCloseTo(0.75, 9)
  })
  it('has unique keys, and cached input never costs more than fresh input', () => {
    expect(new Set(MODELS.map((x) => x.key)).size).toBe(MODELS.length)
    for (const x of MODELS) for (const r of [x, x.long, x.next]) if (r) expect(r.cached).toBeLessThanOrEqual(r.input)
  })
  it('scales to monthly and annual', () => {
    const e = estimate(m('gemini-helium'), { ...base, inputTokens: 1000, outputTokens: 100, requestsPerDay: 100, daysPerMonth: 30 })
    expect(e.monthly).toBeCloseTo(e.perRequest * 3000, 9)
    expect(e.annual).toBeCloseTo(e.monthly * 12, 9)
    expect(e.monthlyTokens.input).toBe(3_000_000)
  })
  it('sorts cheapest first and clamps bad input', () => {
    const r = compareAll(MODELS, { ...base, inputTokens: 2000, outputTokens: 200 })
    expect(r[0].monthly).toBeLessThanOrEqual(r[r.length - 1].monthly)
    expect(estimate(m('gpt-6-luna'), { ...base, inputTokens: -5, outputTokens: NaN, cachedPct: 400 }).perRequest).toBe(0)
  })
  it('estimates tokens and formats numbers', () => {
    expect(estimateTokens('abcdefgh')).toBe(2)
    expect(formatUsd(0)).toBe('$0.00')
    expect(formatUsd(0.0042)).toBe('$0.0042')
    expect(formatUsd(1234.5)).toBe('$1,235')
    expect(formatTokens(1_500_000)).toBe('1.5M')
    expect(formatTokens(950)).toBe('950')
  })
})
