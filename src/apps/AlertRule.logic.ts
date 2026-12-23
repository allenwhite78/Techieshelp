/**
 * One alert definition written as a Prometheus rule, a CloudWatch alarm and an Azure Monitor
 * metric alert, with checks for the usual causes of noisy or useless alerts.
 */
export type Platform = 'prometheus' | 'cloudwatch' | 'azure'
type PM = { expr?: string; namespace?: string; metric?: string; stat?: string; dims?: string; azMetric?: string; azAgg?: string; unit: string; note?: string }
export type Preset = { key: string; label: string; op: '>' | '<' | '>=' | '<=' | '=='; threshold: number; forMin: number; severity: Sev; summary: string; symptom: boolean; p: Record<Platform, PM> }
export type Sev = 'critical' | 'warning' | 'info'

export const PRESETS: Preset[] = [
  { key: 'http5xx', label: 'HTTP 5xx error rate', op: '>', threshold: 2, forMin: 5, severity: 'critical', symptom: true, summary: 'More than {t}% of requests are failing', p: {
    prometheus: { expr: '100 * sum(rate(http_requests_total{job="{job}",code=~"5.."}[5m])) / sum(rate(http_requests_total{job="{job}"}[5m]))', unit: '%' },
    cloudwatch: { namespace: 'AWS/ApplicationELB', metric: 'HTTPCode_Target_5XX_Count', stat: 'Sum', dims: 'Name=LoadBalancer,Value=app/{job}/0123456789abcdef', unit: 'count per period', note: 'CloudWatch has no ready-made error percentage for ALBs; this alarms on the count. Use metric math (5XX ÷ RequestCount × 100) for a rate.' },
    azure: { azMetric: 'Http5xx', azAgg: 'total', unit: 'count', note: 'App Service exposes the 5xx count, not a percentage.' },
  } },
  { key: 'latency', label: 'p95 latency', op: '>', threshold: 0.5, forMin: 10, severity: 'warning', symptom: true, summary: '95th percentile latency is over {t} s', p: {
    prometheus: { expr: 'histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket{job="{job}"}[5m])))', unit: 's' },
    cloudwatch: { namespace: 'AWS/ApplicationELB', metric: 'TargetResponseTime', stat: 'p95', dims: 'Name=LoadBalancer,Value=app/{job}/0123456789abcdef', unit: 's' },
    azure: { azMetric: 'HttpResponseTime', azAgg: 'avg', unit: 's', note: 'App Service only offers average response time as a metric alert; use a log alert on requests for percentiles.' },
  } },
  { key: 'down', label: 'Target down', op: '==', threshold: 0, forMin: 2, severity: 'critical', symptom: true, summary: '{job} is not responding', p: {
    prometheus: { expr: 'up{job="{job}"}', unit: '' },
    cloudwatch: { namespace: 'AWS/EC2', metric: 'StatusCheckFailed', stat: 'Maximum', dims: 'Name=InstanceId,Value=i-0123456789abcdef0', unit: 'count', note: 'Alarms when the instance status check fails (threshold becomes ≥ 1).' },
    azure: { azMetric: 'VmAvailabilityMetric', azAgg: 'avg', unit: '', note: 'VM availability is 1 when up, 0 when down (threshold becomes < 1).' },
  } },
  { key: 'cpu', label: 'CPU high', op: '>', threshold: 90, forMin: 15, severity: 'warning', symptom: false, summary: 'CPU above {t}% for {for} minutes', p: {
    prometheus: { expr: '100 - (avg by (instance) (rate(node_cpu_seconds_total{job="{job}",mode="idle"}[5m])) * 100)', unit: '%' },
    cloudwatch: { namespace: 'AWS/EC2', metric: 'CPUUtilization', stat: 'Average', dims: 'Name=InstanceId,Value=i-0123456789abcdef0', unit: '%' },
    azure: { azMetric: 'Percentage CPU', azAgg: 'avg', unit: '%' },
  } },
  { key: 'disk', label: 'Disk filling up', op: '>', threshold: 85, forMin: 10, severity: 'warning', symptom: false, summary: 'Disk more than {t}% full', p: {
    prometheus: { expr: '100 * (1 - node_filesystem_avail_bytes{job="{job}",fstype!~"tmpfs|overlay"} / node_filesystem_size_bytes{job="{job}",fstype!~"tmpfs|overlay"})', unit: '%' },
    cloudwatch: { namespace: 'CWAgent', metric: 'disk_used_percent', stat: 'Maximum', dims: 'Name=InstanceId,Value=i-0123456789abcdef0 Name=path,Value=/', unit: '%', note: 'Needs the CloudWatch agent collecting disk metrics.' },
    azure: { unit: '%', note: 'VMs have no platform metric for disk space, so this is a log search alert on VM insights data (the Azure Monitor agent must be installed).' },
  } },
  { key: 'memory', label: 'Memory high', op: '>', threshold: 90, forMin: 15, severity: 'warning', symptom: false, summary: 'Memory above {t}% used', p: {
    prometheus: { expr: '100 * (1 - node_memory_MemAvailable_bytes{job="{job}"} / node_memory_MemTotal_bytes{job="{job}"})', unit: '%' },
    cloudwatch: { namespace: 'CWAgent', metric: 'mem_used_percent', stat: 'Average', dims: 'Name=InstanceId,Value=i-0123456789abcdef0', unit: '%', note: 'Needs the CloudWatch agent: EC2 doesn’t report memory by itself.' },
    azure: { azMetric: 'Available Memory Percentage', azAgg: 'avg', unit: '%', note: 'Alerts on available memory, so the threshold becomes 100 − value and the comparison flips.' },
  } },
]

export type Rule = { preset: string; name: string; job: string; op: Preset['op']; threshold: number; forMin: number; evalMin: number; severity: Sev; team: string; runbook: string; summary: string; resource: string; actionGroup: string; snsTopic: string; missing: 'notBreaching' | 'breaching' | 'missing' | 'ignore' }
export const DEFAULT_RULE: Rule = { preset: 'http5xx', name: 'CheckoutHighErrorRate', job: 'checkout-api', op: '>', threshold: 2, forMin: 5, evalMin: 1, severity: 'critical', team: 'payments', runbook: 'https://runbooks.example.com/checkout/high-error-rate', summary: 'More than {t}% of requests are failing', resource: '/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/rg-shop-prod/providers/Microsoft.Web/sites/app-checkout-prod', actionGroup: 'ag-payments-oncall', snsTopic: 'arn:aws:sns:eu-west-2:123456789012:payments-oncall', missing: 'notBreaching' }

const preset = (k: string) => PRESETS.find((p) => p.key === k) ?? PRESETS[0]
const fill = (s: string, r: Rule) => s.replace(/\{job\}/g, r.job || 'service').replace(/\{t\}/g, String(r.threshold)).replace(/\{for\}/g, String(r.forMin))
/** Metric alerts take only these windows and frequencies, in minutes (Microsoft's metric alert schema). */
const AZ_WINDOWS = [1, 5, 15, 30, 60, 360, 720, 1440], AZ_EVERY = [1, 5, 15, 30, 60]
const upTo = (list: number[], v: number) => list.find((x) => x >= v) ?? list[list.length - 1]
/** The nearest window at least as long as asked for, and how often to check: never less often than the window. */
export const azureTiming = (r: Pick<Rule, 'forMin' | 'evalMin'>) => { const window = upTo(AZ_WINDOWS, r.forMin); return { window, every: Math.min(upTo(AZ_EVERY, r.evalMin), window) } }
const AZ_SEV: Record<Sev, number> = { critical: 0, warning: 2, info: 3 }

export function prometheus(r: Rule): string {
  const p = preset(r.preset).p.prometheus
  const expr = `${fill(p.expr!, r)} ${r.op} ${r.threshold}`
  return `groups:
  - name: ${(r.job || 'service').replace(/[^a-zA-Z0-9_-]/g, '-')}-alerts
    rules:
      - alert: ${r.name || 'Alert'}
        expr: ${expr}
        for: ${r.forMin}m
        labels:
          severity: ${r.severity}
          team: ${r.team || 'unassigned'}
        annotations:
          summary: "${fill(r.summary, r).replace(/"/g, '\\"')}"
          description: "${(r.job || 'service')}: value is {{ $value | humanize }}${p.unit ? ` ${p.unit}` : ''} (threshold ${r.threshold}${p.unit ? ` ${p.unit}` : ''}) for ${r.forMin} minutes."
          runbook_url: "${r.runbook}"
`
}

const CW_OP: Record<Preset['op'], string> = { '>': 'GreaterThanThreshold', '>=': 'GreaterThanOrEqualToThreshold', '<': 'LessThanThreshold', '<=': 'LessThanOrEqualToThreshold', '==': 'LessThanOrEqualToThreshold' }
export function cloudwatch(r: Rule): string {
  const pr = preset(r.preset), p = pr.p.cloudwatch
  let op: Preset['op'] = r.op, threshold = r.threshold
  if (pr.key === 'down') { op = '>='; threshold = 1 }
  const period = Math.max(60, r.evalMin * 60)
  const periods = Math.max(1, Math.round((r.forMin * 60) / period))
  const stat = /^p\d+/.test(p.stat!) ? `--extended-statistic ${p.stat}` : `--statistic ${p.stat}`
  return `aws cloudwatch put-metric-alarm \\
  --alarm-name "${r.name}" \\
  --alarm-description "${fill(r.summary, r).replace(/"/g, '\\"')}. Runbook: ${r.runbook}" \\
  --namespace ${p.namespace} --metric-name ${p.metric} \\
  --dimensions ${fill(p.dims!, r)} \\
  ${stat} --period ${period} \\
  --evaluation-periods ${periods} --datapoints-to-alarm ${periods} \\
  --threshold ${threshold} --comparison-operator ${CW_OP[op]} \\
  --treat-missing-data ${r.missing} \\
  --alarm-actions ${r.snsTopic} --ok-actions ${r.snsTopic} \\
  --tags Key=severity,Value=${r.severity} Key=team,Value=${r.team || 'unassigned'}
`
}

export function azure(r: Rule): string {
  const pr = preset(r.preset), p = pr.p.azure
  let op: string = r.op === '==' ? '<' : r.op, threshold = r.threshold
  if (pr.key === 'down') { op = '<'; threshold = 1 }
  if (pr.key === 'memory') { op = r.op.startsWith('>') ? '<' : '>'; threshold = 100 - r.threshold }
  const rg = r.resource.match(/resourceGroups\/([^/]+)/i)?.[1] ?? '<resource-group>'
  if (pr.key === 'disk') {
    const kql = `InsightsMetrics | where Namespace == 'LogicalDisk' and Name == 'FreeSpacePercentage' | summarize FreePct = avg(Val) by Computer, Disk = tostring(parse_json(Tags)['vm.azm.ms/mountId']) | where FreePct < ${100 - r.threshold}`
    return `az monitor scheduled-query create \\
  --name "${r.name}" \\
  --resource-group ${rg} \\
  --scopes "<log-analytics-workspace-resource-id>" \\
  --condition "count 'DiskFull' > 0" \\
  --condition-query DiskFull="${kql}" \\
  --window-size ${r.forMin}m --evaluation-frequency ${Math.max(5, r.evalMin)}m \\
  --severity ${AZ_SEV[r.severity]} \\
  --action-groups ${r.actionGroup} \\
  --description "${fill(r.summary, r).replace(/"/g, '\\"')}. Runbook: ${r.runbook}"
`
  }
  const metric = /\s/.test(p.azMetric!) ? `'${p.azMetric}'` : p.azMetric
  return `az monitor metrics alert create \\
  --name "${r.name}" \\
  --resource-group ${rg} \\
  --scopes "${r.resource}" \\
  --condition "${p.azAgg} ${metric} ${op} ${threshold}" \\
  --window-size ${azureTiming(r).window}m --evaluation-frequency ${azureTiming(r).every}m \\
  --severity ${AZ_SEV[r.severity]} \\
  --action ${r.actionGroup} \\
  --description "${fill(r.summary, r).replace(/"/g, '\\"')}. Runbook: ${r.runbook}" \\
  --tags team=${r.team || 'unassigned'}
`
}

export function checks(r: Rule): { level: 'warn' | 'info'; msg: string }[] {
  const w: { level: 'warn' | 'info'; msg: string }[] = []
  const pr = preset(r.preset)
  if (r.forMin < 2 && r.preset !== 'down') w.push({ level: 'warn', msg: `Firing after ${r.forMin} minute${r.forMin === 1 ? '' : 's'} will page on brief blips. Most alerts need 5–15 minutes, or a burn-rate alert for SLOs.` })
  if (!r.runbook.trim()) w.push({ level: 'warn', msg: 'Add a runbook link: whoever is paged at 3am needs to know what to check first.' })
  if (r.severity === 'critical' && !pr.symptom) w.push({ level: 'warn', msg: `${pr.label} is a cause, not a symptom users feel. Page on errors, latency and availability; send resource alerts like this as tickets (severity warning).` })
  if (pr.p.prometheus.unit === '%' && (r.threshold > 100 || r.threshold < 0)) w.push({ level: 'warn', msg: 'A percentage threshold should be between 0 and 100.' })
  if (r.preset === 'disk' && r.threshold > 95) w.push({ level: 'info', msg: 'At 95%+ there may be minutes left. Consider predict_linear(node_filesystem_avail_bytes[6h], 24*3600) < 0 to alert a day before the disk fills.' })
  if (!r.team.trim()) w.push({ level: 'info', msg: 'Add a team label so the alert routes to an owner.' })
  if (r.evalMin > r.forMin) w.push({ level: 'warn', msg: 'The evaluation interval is longer than the alert window.' })
  if (r.preset !== 'disk' && azureTiming(r).window !== r.forMin) w.push({ level: 'info', msg: `Azure Monitor: metric alerts have fixed windows, so this uses ${azureTiming(r).window} minutes instead of ${r.forMin}.` })
  for (const k of ['cloudwatch', 'azure'] as const) if (pr.p[k].note) w.push({ level: 'info', msg: `${k === 'cloudwatch' ? 'CloudWatch' : 'Azure Monitor'}: ${pr.p[k].note}` })
  return w
}
