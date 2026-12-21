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
    expect(q.cloudwatch.lines[2].cost).toBe(4499) // 10 free, then 10k × 0.30 + 14,990 × 0.10
    expect(q.newrelic.lines[1].cost).toBe(4 * PRICES.nrUser)
    for (const x of Object.values(q)) expect(x.total).toBeCloseTo(x.lines.reduce((s, l) => s + l.cost, 0), 1)
  })
  it('uses the right Datadog retention tier', () => {
    expect(quotes({ ...DEFAULTS, logRetentionDays: 7 })[0].lines[3].item).toBe('Log indexing (7-day)')
  })
  it('applies Datadog’s included spans', () => {
    const line = (u: Partial<typeof DEFAULTS>, item: string) => quotes({ ...DEFAULTS, ...u })[0].lines.find((l) => l.item.startsWith(item))!.cost
    expect(line({ apmHosts: 25 }, 'Indexed spans')).toBe(0) // 24.3M spans, 25M included
    expect(line({ apmHosts: 0 }, 'Indexed spans')).toBeCloseTo(24.336 * 1.7, 1)
    expect(line({}, 'Ingested spans')).toBe(0) // 97 GB, 2,250 GB included
    expect(line({ apmHosts: 0 }, 'Ingested spans')).toBeCloseTo(9.73, 1)
  })
  it('bills Grafana for processing, writing, each 30 days kept and extra users', () => {
    const g = (u: Partial<typeof DEFAULTS>) => Object.fromEntries(quotes({ ...DEFAULTS, ...u })[2].lines.map((l) => [l.item, l.cost]))
    expect(g({}).Logs).toBeCloseTo(608.4 * 0.05 + 558.4 * 0.4, 1)
    expect(g({})['Log retention']).toBeCloseTo(60.84, 1)
    expect(g({ logRetentionDays: 90 })['Log retention']).toBeCloseTo(182.52, 1)
    expect(g({ fullUsers: 5 })['Active users']).toBe(16)
    expect(g({ fullUsers: 2 })['Active users']).toBe(0)
  })
  it('keeps Application Insights traces free for 90 days on Azure', () => {
    const az = (d: number) => quotes({ ...DEFAULTS, logsGbDay: 0, logRetentionDays: d })[4].lines[1].cost
    expect(az(90)).toBe(0)
    expect(az(120)).toBeGreaterThan(0)
  })
  it('says so when retention is past Datadog’s price list', () => {
    expect(quotes({ ...DEFAULTS, logRetentionDays: 60 })[0].note).toMatch(/stops at 30 days/)
    expect(quotes(DEFAULTS)[0].note).not.toMatch(/stops at 30 days/)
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
