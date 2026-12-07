import { describe, expect, it } from 'vitest'
import { ALERTS, DEFAULTS, alertBurn, budget, burnRate, detection, fmtMinutes, hoursToExhaust, policyMarkdown, prometheusRules, status } from './SloBudget.logic'

describe('error budget', () => {
  it('gives the classic numbers', () => {
    expect(budget({ slo: 99.9, window: 30, requests: 1_000_000 })).toMatchObject({ requests: 1000 })
    expect(budget({ slo: 99.9, window: 30, requests: 0 }).minutes).toBeCloseTo(43.2, 5)
    expect(budget({ slo: 99.99, window: 30, requests: 0 }).minutes).toBeCloseTo(4.32, 5)
    expect(fmtMinutes(43.2)).toBe('43.2 min')
    expect(fmtMinutes(0.5)).toBe('30 s')
  })
  it('tracks the budget part-way through the window', () => {
    const s = status(DEFAULTS) // 21,000 of 50,000 after 12 of 30 days
    expect(s.usedPct).toBeCloseTo(42, 5)
    expect(s.expectedPct).toBeCloseTo(40, 5)
    expect(s.verdict).toBe('watch')
    expect(s.exhaustDays).toBeCloseTo(16.57, 1)
    expect(status({ ...DEFAULTS, badSoFar: 5000 }).verdict).toBe('healthy')
    expect(status({ ...DEFAULTS, badSoFar: 60000 }).verdict).toBe('freeze')
  })
})

describe('burn-rate alerts', () => {
  it('uses the SRE workbook thresholds for 30 days', () => {
    expect(ALERTS.map((a) => +alertBurn(a, 30).toFixed(2))).toEqual([14.4, 6, 1])
    expect(+alertBurn(ALERTS[0], 28).toFixed(2)).toBe(13.44)
  })
  it('works out what fires and when', () => {
    expect(burnRate(1.44, 99.9)).toBeCloseTo(14.4, 5)
    expect(hoursToExhaust(14.4, 30)).toBeCloseTo(50, 5)
    const d = detection(2, { slo: 99.9, window: 30 }) // burn 20
    expect(d.map((x) => x.fires)).toEqual([true, true, true])
    expect(d[0].afterH! * 60).toBeCloseTo(43.2, 1)
    expect(d[0].budgetSpentPct).toBeCloseTo(2, 5)
    expect(detection(0.2, { slo: 99.9, window: 30 }).map((x) => x.fires)).toEqual([false, false, true])
  })
  it('writes Prometheus rules and a policy', () => {
    const y = prometheusRules(DEFAULTS)
    expect(y).toContain('record: slo:sli_error:ratio_rate5m')
    expect(y).toContain('record: slo:sli_error:ratio_rate3d')
    expect(y).toContain('slo:sli_error:ratio_rate1h{service="checkout-api"} > (14.4 * 0.001)')
    expect(y).toContain('alert: checkout_api_ErrorBudgetBurn_fast')
    expect(y).toContain('severity: ticket')
    expect(policyMarkdown(DEFAULTS)).toContain('50,000')
  })
})
