import { describe, expect, it } from 'vitest'
import { DEFAULTS, PRICES, csv, quotes, tips, volumes } from './ObsCost.logic'

describe('observability cost', () => {
  it('works out volumes', () => {
    const v = volumes(DEFAULTS)
    expect(Math.round(v.logGbMonth)).toBe(608)
    expect(Math.round(v.logEventsM)).toBe(1014)
    expect(Math.round(v.keptTraces)).toBe(12168000)
  })
  it('prices each platform', () => {
    const q = Object.fromEntries(quotes(DEFAULTS).map((x) => [x.key, x]))
    const dd = q.datadog
    expect(dd.lines[0].cost).toBe(600)
    expect(dd.lines[1].cost).toBe(465)
    expect(dd.lines[3].item).toBe('Log indexing (30-day)')
    expect(dd.lines[4].cost).toBe(1050) // 25,000 − 4,000 included × $0.05
    expect(q.grafana.lines[1].cost).toBe(97.5)
    expect(q.cloudwatch.lines[2].cost).toBe(4500) // 10k × 0.30 + 15k × 0.10
    expect(q.newrelic.lines[1].cost).toBe(4 * PRICES.nrUser)
    for (const x of Object.values(q)) expect(x.total).toBeCloseTo(x.lines.reduce((s, l) => s + l.cost, 0), 1)
  })
  it('uses the right Datadog retention tier', () => {
    expect(quotes({ ...DEFAULTS, logRetentionDays: 7 })[0].lines[3].item).toBe('Log indexing (7-day)')
  })
  it('suggests reductions', () => {
    expect(tips(DEFAULTS)[0].level).toBe('ok')
    const t = tips({ ...DEFAULTS, logsGbDay: 200, indexedPct: 100, series: 200000 }).map((a) => a.text).join('\n')
    expect(t).toMatch(/GB of logs per host/)
    expect(t).toMatch(/100% of logs indexed/)
    expect(t).toMatch(/high-cardinality/)
  })
  it('exports CSV', () => { expect(csv(DEFAULTS).split('\n')[0]).toBe('Platform,Item,Detail,USD a month') })
})
