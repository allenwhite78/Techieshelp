/**
 * SLO error budgets and multi-window, multi-burn-rate alerts (Google SRE Workbook, chapter 5).
 */
export type Inputs = { slo: number; window: number; requests: number; badSoFar: number; elapsedDays: number; errorRate: number; service: string; errSel: string; totalSel: string }
export const DEFAULTS: Inputs = { slo: 99.9, window: 30, requests: 50_000_000, badSoFar: 21_000, elapsedDays: 12, errorRate: 0.5, service: 'checkout-api', errSel: 'http_requests_total{job="checkout-api",code=~"5.."}', totalSel: 'http_requests_total{job="checkout-api"}' }

export type Budget = { fraction: number; minutes: number; perDay: number; perWeek: number; requests: number }
export function budget(i: Pick<Inputs, 'slo' | 'window' | 'requests'>): Budget {
  const fraction = Math.max(0, Math.round((100 - i.slo) * 1e9) / 1e11) // avoid 0.000999… for 99.9
  const minutes = fraction * i.window * 24 * 60
  return { fraction, minutes, perDay: fraction * 24 * 60, perWeek: fraction * 7 * 24 * 60, requests: Math.floor(fraction * i.requests) }
}

export type Status = { usedPct: number; remainingReq: number; expectedPct: number; burnSoFar: number; projectedPct: number; exhaustDays: number | null; verdict: 'healthy' | 'watch' | 'freeze' }
/** Where the budget stands part-way through the window. */
export function status(i: Inputs): Status {
  const b = budget(i)
  const usedPct = b.requests ? (i.badSoFar / b.requests) * 100 : 0
  const expectedPct = (i.elapsedDays / i.window) * 100
  const burnSoFar = expectedPct ? usedPct / expectedPct : 0
  const projectedPct = burnSoFar * 100
  const perDay = i.elapsedDays ? i.badSoFar / i.elapsedDays : 0
  const left = b.requests - i.badSoFar
  const exhaustDays = perDay > 0 ? Math.max(0, left / perDay) : null
  const verdict = usedPct >= 100 ? 'freeze' : projectedPct > 100 ? 'watch' : 'healthy'
  return { usedPct, remainingReq: Math.max(0, left), expectedPct, burnSoFar, projectedPct, exhaustDays, verdict }
}

/** Burn rate of a given error rate (%). 1 = spending the budget exactly over the window. */
export const burnRate = (errorRatePct: number, slo: number) => errorRatePct / Math.max(1e-9, 100 - slo)
/** Hours until the whole budget is gone at this burn rate. */
export const hoursToExhaust = (burn: number, windowDays: number) => (burn > 0 ? (windowDays * 24) / burn : Infinity)

export type AlertWin = { name: string; severity: 'page' | 'ticket'; budgetPct: number; long: string; short: string; longH: number }
/** The workbook's recommended set: 2% in 1 h and 5% in 6 h page; 10% in 3 days opens a ticket. */
export const ALERTS: AlertWin[] = [
  { name: 'fast', severity: 'page', budgetPct: 2, long: '1h', short: '5m', longH: 1 },
  { name: 'medium', severity: 'page', budgetPct: 5, long: '6h', short: '30m', longH: 6 },
  { name: 'slow', severity: 'ticket', budgetPct: 10, long: '3d', short: '6h', longH: 72 },
]
export function alertBurn(a: AlertWin, windowDays: number): number {
  return (a.budgetPct / 100) * (windowDays * 24) / a.longH
}
/** For a given error rate: which alerts fire and how long until they do (long window fills first). */
export function detection(errorRatePct: number, i: Pick<Inputs, 'slo' | 'window'>) {
  const burn = burnRate(errorRatePct, i.slo)
  return ALERTS.map((a) => {
    const threshold = alertBurn(a, i.window)
    const fires = burn >= threshold
    // With a sudden step to this error rate, the long-window average reaches the threshold after longH × threshold / burn hours.
    const afterH = fires ? (a.longH * threshold) / burn : null
    const budgetSpentPct = afterH !== null ? (burn * afterH * 100) / (i.window * 24) : null
    return { ...a, threshold, fires, afterH, budgetSpentPct }
  })
}

export const NINES = [99, 99.5, 99.9, 99.95, 99.99, 99.999]

export function fmtMinutes(m: number): string {
  if (!Number.isFinite(m)) return 'never'
  if (m < 1) return `${Math.round(m * 60)} s`
  if (m < 60) return `${+m.toFixed(1)} min`
  const h = m / 60
  if (h < 48) return `${+h.toFixed(1)} h`
  return `${+(h / 24).toFixed(1)} days`
}

const ruleName = (s: string) => s.replace(/[^a-zA-Z0-9_:]/g, '_')
const promWindow = (h: number) => (h >= 24 && h % 24 === 0 ? `${h / 24}d` : `${h}h`)

/** Prometheus recording and alerting rules for the multi-window, multi-burn-rate alerts. */
export function prometheusRules(i: Inputs): string {
  const svc = ruleName(i.service || 'service')
  const windows = [...new Set(ALERTS.flatMap((a) => [a.short, a.long]))]
  const rec = windows.map((w) => `      - record: slo:sli_error:ratio_rate${w}
        expr: |
          sum(rate(${i.errSel}[${w}]))
          /
          sum(rate(${i.totalSel}[${w}]))
        labels:
          service: ${i.service}`).join('\n')
  const err = (1 - i.slo / 100).toPrecision(6).replace(/0+$/, '').replace(/\.$/, '')
  const alerts = ALERTS.map((a) => {
    const b = +alertBurn(a, i.window).toFixed(2)
    return `      - alert: ${svc}_ErrorBudgetBurn_${a.name}
        expr: |
          slo:sli_error:ratio_rate${a.long}{service="${i.service}"} > (${b} * ${err})
          and
          slo:sli_error:ratio_rate${a.short}{service="${i.service}"} > (${b} * ${err})
        for: ${a.severity === 'page' ? '2m' : '15m'}
        labels:
          severity: ${a.severity}
          service: ${i.service}
        annotations:
          summary: "${i.service} is burning its error budget ${b}× too fast"
          description: "At this rate ${a.budgetPct}% of the ${i.window}-day budget (SLO ${i.slo}%) is gone within ${promWindow(a.longH)}."
          runbook_url: "https://runbooks.example.com/${i.service}/error-budget"`
  }).join('\n')
  return `groups:\n  - name: ${svc}-slo-recording\n    rules:\n${rec}\n  - name: ${svc}-slo-alerts\n    rules:\n${alerts}\n`
}

export function policyMarkdown(i: Inputs): string {
  const b = budget(i)
  return `# Error budget policy: ${i.service}

- **SLO:** ${i.slo}% of requests succeed over a rolling ${i.window} days.
- **Error budget:** ${(b.fraction * 100).toFixed(3).replace(/0+$/, '')}% of requests (about ${b.requests.toLocaleString('en-GB')} at current traffic), or ${fmtMinutes(b.minutes)} of full downtime.

## When the budget is healthy
Ship features at the normal pace. Planned risky work (migrations, chaos tests) can use the budget.

## When more than 50% is used
Prioritise reliability work in the next sprint. Review recent incidents and changes.

## When the budget is exhausted
Freeze non-urgent releases until the SLO is back within target over the window. Exceptions: security fixes and changes that improve reliability. The service owner and SRE lead agree when to lift the freeze.

## Alerts
${ALERTS.map((a) => `- **${a.severity === 'page' ? 'Page' : 'Ticket'}** when ${a.budgetPct}% of the budget would be spent in ${promWindow(a.longH)} (burn rate ${+alertBurn(a, i.window).toFixed(1)}×, checked over ${a.long} and ${a.short}).`).join('\n')}
`
}
