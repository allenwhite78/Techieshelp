import { describe, expect, it } from 'vitest'
import { DEFAULT_RULE, azure, checks, cloudwatch, prometheus, azureTiming, PRESETS } from './AlertRule.logic'

describe('alert rules', () => {
  it('writes a Prometheus rule', () => {
    const y = prometheus(DEFAULT_RULE)
    expect(y).toContain('- alert: CheckoutHighErrorRate')
    expect(y).toContain('expr: 100 * sum(rate(http_requests_total{job="checkout-api",code=~"5.."}[5m])) / sum(rate(http_requests_total{job="checkout-api"}[5m])) > 2')
    expect(y).toContain('for: 5m')
    expect(y).toContain('summary: "More than 2% of requests are failing"')
    expect(y).toContain('runbook_url: "https://runbooks.example.com/checkout/high-error-rate"')
  })
  it('writes a CloudWatch alarm with periods matching the window', () => {
    const c = cloudwatch({ ...DEFAULT_RULE, preset: 'cpu', threshold: 90, forMin: 15, evalMin: 5 })
    expect(c).toContain('--namespace AWS/EC2 --metric-name CPUUtilization')
    expect(c).toContain('--statistic Average --period 300')
    expect(c).toContain('--evaluation-periods 3 --datapoints-to-alarm 3')
    expect(c).toContain('--comparison-operator GreaterThanThreshold')
    expect(cloudwatch({ ...DEFAULT_RULE, preset: 'latency' })).toContain('--extended-statistic p95')
    expect(cloudwatch({ ...DEFAULT_RULE, preset: 'down', op: '==', threshold: 0 })).toContain('--threshold 1 --comparison-operator GreaterThanOrEqualToThreshold')
  })
  it('writes Azure metric and log alerts', () => {
    const a = azure({ ...DEFAULT_RULE, preset: 'cpu', threshold: 90 })
    expect(a).toContain("--condition \"avg 'Percentage CPU' > 90\"")
    expect(a).toContain('--resource-group rg-shop-prod')
    expect(a).toContain('--severity 0')
    expect(azure({ ...DEFAULT_RULE, preset: 'memory', op: '>', threshold: 90 })).toContain("avg 'Available Memory Percentage' < 10")
    const d = azure({ ...DEFAULT_RULE, preset: 'disk', threshold: 85 })
    expect(d).toContain('az monitor scheduled-query create')
    expect(d).toContain('where FreePct < 15')
  })
  it('flags noisy and unhelpful alerts', () => {
    const w = checks({ ...DEFAULT_RULE, preset: 'cpu', severity: 'critical', forMin: 1, runbook: '', team: '' }).map((x) => x.msg).join(' ')
    expect(w).toMatch(/brief blips/)
    expect(w).toMatch(/runbook/)
    expect(w).toMatch(/cause, not a symptom/)
    expect(w).toMatch(/team label/)
  })
})

describe('Azure Monitor commands', () => {
  it('uses only the aggregations the CLI takes, and windows metric alerts allow', () => {
    for (const p of PRESETS.filter((x) => x.key !== 'disk')) expect(azure({ ...DEFAULT_RULE, preset: p.key, op: p.op, threshold: p.threshold, forMin: p.forMin })).toMatch(/--condition "(avg|min|max|total|count) [\s\S]*--window-size (1|5|15|30|60|360|720|1440)m --evaluation-frequency (1|5|15|30|60)m/)
    expect(azureTiming({ forMin: 10, evalMin: 1 })).toEqual({ window: 15, every: 1 })
    expect(azureTiming({ forMin: 5, evalMin: 10 })).toEqual({ window: 5, every: 5 })
  })
})
