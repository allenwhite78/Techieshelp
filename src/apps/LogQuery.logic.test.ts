import { describe, expect, it } from 'vitest'
import { PRESETS, cloudwatch, esql, kql, logql, spl, validate, type Query } from './LogQuery.logic'

const p = (k: string) => PRESETS.find((x) => x.key === k)!.q

describe('KQL', () => {
  it('filters and summarises over time', () => {
    expect(kql(p('5xx'))).toBe('web_access\n| where TimeGenerated > ago(24h)\n| where status >= 500\n| summarize Result = count() by bin(TimeGenerated, 5m), host\n| order by TimeGenerated asc\n| render timechart\n')
  })
  it('handles operators, text and raw results', () => {
    const k = kql(p('errors'))
    expect(k).toContain('| where level == "error"')
    expect(k).toContain('| where * has "timeout"')
    expect(k).toContain('| project TimeGenerated, level, service, message')
    expect(kql(p('latency'))).toContain('| where method in ("GET", "POST")')
    expect(kql(p('latency'))).toContain('percentile(duration_ms, 95) by path')
  })
})

describe('other platforms', () => {
  it('writes SPL', () => {
    expect(spl(p('signin'))).toBe('index=SigninLogs earliest=-24h ResultType!="0" AppDisplayName="*Office*"\n| stats count AS result by UserPrincipalName\n| sort - result\n| head 50\n')
    expect(spl(p('5xx'))).toContain('| where status>=500')
    expect(spl(p('5xx'))).toContain('| timechart span=5m count AS result by host')
  })
  it('writes LogQL metric and log queries', () => {
    expect(logql(p('5xx'))).toMatch(/^sum by \(host\) \(count_over_time\(\{job="web_access"\} \| json \| status >= 500 \[5m\]\)\)/)
    expect(logql(p('latency'))).toContain('quantile_over_time(0.95, {job="api_requests"} | json | method =~ "GET|POST" | unwrap duration_ms [1h])')
    expect(logql(p('errors'))).toMatch(/^\{job="app_logs"\} \|= "timeout" \| json \| level = "error" \| line_format/)
    expect(logql({ ...p('errors'), source: '{app="checkout", env="prod"}' })).toMatch(/^\{app="checkout", env="prod"\}/)
  })
  it('writes CloudWatch Logs Insights', () => {
    const c = cloudwatch(p('5xx'))
    expect(c).toContain('| filter status >= 500')
    expect(c).toContain('| stats count(*) as result by bin(5m) as time, host\n| sort time asc\n| limit 10000')
    expect(c).not.toContain('sort @timestamp')
    expect(cloudwatch(p('signin'))).toContain('| sort result desc\n| limit 50')
    expect(cloudwatch(p('errors'))).toContain('@message like /timeout/')
  })
  it('writes ES|QL', () => {
    const e = esql(p('5xx'))
    expect(e).toContain('FROM web_access\n| WHERE @timestamp > NOW() - 24 hours')
    expect(e).toContain('| STATS result = COUNT(*) BY bucket = BUCKET(@timestamp, 5 minutes), host\n| SORT bucket ASC\n| LIMIT 10000')
    expect(esql(p('signin'))).toContain('| WHERE AppDisplayName LIKE "*Office*"')
  })
  it('escapes quotes and validates', () => {
    const q: Query = { ...p('errors'), filters: [{ field: 'msg', op: '=', value: 'say "hi"' }] }
    expect(kql(q)).toContain('msg == "say \\"hi\\""')
    expect(validate({ ...q, source: '', filters: [{ field: 'x', op: '>', value: 'abc' }, { field: 'y', op: 'regex', value: '(' }], mode: 'agg', agg: 'avg', aggField: '' }).length).toBe(4)
  })
})
