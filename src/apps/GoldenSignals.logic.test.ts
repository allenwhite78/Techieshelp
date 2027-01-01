import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { DEFAULTS, alerts, checks, dashboard, promql, queries } from './GoldenSignals.logic'

describe('golden signals', () => {
  it('builds PromQL per source', () => {
    const q = queries(DEFAULTS)
    expect(q.traffic).toBe('sum(rate(http_server_request_duration_seconds_count{service_name="checkout"}[5m]))')
    expect(q.errors).toContain('http_response_status_code=~"5.."')
    expect(q.p95).toBe('histogram_quantile(0.95, sum by (le) (rate(http_server_request_duration_seconds_bucket{service_name="checkout"}[5m])))')
    expect(q.sat!.cpu).toContain('kube_pod_container_resource_limits{namespace="shop", resource="cpu"}')
    expect(queries({ ...DEFAULTS, source: 'classic', label: 'job' }).errors).toContain('http_requests_total{job="checkout", code=~"5.."}')
    expect(queries({ ...DEFAULTS, sat: 'none' }).sat).toBeNull()
  })
  it('writes a valid Grafana dashboard', () => {
    const d = JSON.parse(dashboard(DEFAULTS))
    expect(d.schemaVersion).toBe(39)
    expect(d.panels).toHaveLength(8)
    expect(d.panels[1].fieldConfig.defaults.thresholds.steps[2]).toEqual({ color: 'red', value: 0.01 })
    expect(d.panels[0].targets[0].datasource.uid).toBe('${datasource}')
    expect(new Set(d.panels.map((p: { id: number }) => p.id)).size).toBe(8)
    expect(JSON.parse(dashboard({ ...DEFAULTS, sat: 'none' })).panels).toHaveLength(7)
  })
  it('writes burn-rate alerts', () => {
    const a = alerts(DEFAULTS)
    expect(a).toContain('alert: checkoutErrorBudgetBurnFast')
    expect(a).toContain('> (14.4 * 0.00100)')
    expect(a).toContain('[1h]')
    expect(a).toContain('[5m]')
    expect(a).toContain('> (6 * 0.00100)')
    expect(a).toContain('runs out in 50 hours')
    expect(a).toContain('> 0.5')
    expect(promql(DEFAULTS)).toContain('# Saturation: memory')
  })
  it('checks windows and selectors', () => {
    expect(checks(DEFAULTS)[0].level).toBe('ok')
    expect(checks({ ...DEFAULTS, window: '1m', scrape: 30 }).some((a) => /fewer than four samples/.test(a.text))).toBe(true)
    expect(checks({ ...DEFAULTS, window: 'five' }).some((a) => /isn’t a Prometheus duration/.test(a.text))).toBe(true)
  })
  it('stays valid YAML with an awkward service name, and fires when there are no metrics at all', () => {
    const y = parse(alerts({ ...DEFAULTS, service: 'a b: "c"' })) as { groups: { rules: { labels: { service: string } }[] }[] }
    expect(y.groups[0].rules[0].labels.service).toBe('a b: c')
    expect(alerts(DEFAULTS)).toContain('or vector(0)) == 0')
  })
})
