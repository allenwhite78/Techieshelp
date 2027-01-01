/**
 * Golden signals dashboard generator: latency, traffic, errors and saturation
 * as PromQL, a Grafana dashboard and Prometheus alert rules, including
 * multi-window burn-rate alerts for an availability SLO.
 */
export type Source = 'otel' | 'classic' | 'nginx'
export type Sat = 'k8s' | 'node' | 'none'
export type Spec = {
  service: string; source: Source; label: string; value: string; namespace: string
  window: string; scrape: number; sat: Sat
  latencyMs: number; errorPct: number; slo: number
}

export const SOURCES: Record<Source, { name: string; count: string; bucket: string; status: string; note: string }> = {
  otel: { name: 'OpenTelemetry HTTP metrics', count: 'http_server_request_duration_seconds_count', bucket: 'http_server_request_duration_seconds_bucket', status: 'http_response_status_code', note: 'Stable OpenTelemetry HTTP semantic conventions, exported to Prometheus.' },
  classic: { name: 'Prometheus client (http_requests_total)', count: 'http_requests_total', bucket: 'http_request_duration_seconds_bucket', status: 'code', note: 'The common naming from Prometheus client libraries and many frameworks.' },
  nginx: { name: 'ingress-nginx controller', count: 'nginx_ingress_controller_requests', bucket: 'nginx_ingress_controller_request_duration_seconds_bucket', status: 'status', note: 'Request metrics from the Kubernetes ingress-nginx controller.' },
}

export const DEFAULTS: Spec = { service: 'checkout', source: 'otel', label: 'service_name', value: 'checkout', namespace: 'shop', window: '5m', scrape: 30, sat: 'k8s', latencyMs: 500, errorPct: 1, slo: 99.9 }

const sel = (s: Spec, extra = '') => `{${[`${s.label}=${JSON.stringify(s.value)}`, extra].filter(Boolean).join(', ')}}`
const w = (s: Spec) => s.window || '5m'

export function queries(s: Spec) {
  const src = SOURCES[s.source]
  const req = (win = w(s), extra = '') => `sum(rate(${src.count}${sel(s, extra)}[${win}]))`
  const err = (win = w(s)) => `${req(win, `${src.status}=~"5.."`)}\n/\n${req(win)}`
  const q = (p: number) => `histogram_quantile(${p}, sum by (le) (rate(${src.bucket}${sel(s)}[${w(s)}])))`
  const ns = s.namespace || 'default'
  const sat = s.sat === 'k8s'
    ? { cpu: `sum(rate(container_cpu_usage_seconds_total{namespace="${ns}", container!=""}[${w(s)}]))\n/\nsum(kube_pod_container_resource_limits{namespace="${ns}", resource="cpu"})`, mem: `sum(container_memory_working_set_bytes{namespace="${ns}", container!=""})\n/\nsum(kube_pod_container_resource_limits{namespace="${ns}", resource="memory"})` }
    : s.sat === 'node'
      ? { cpu: `1 - avg(rate(node_cpu_seconds_total{mode="idle", ${s.label}="${s.value}"}[${w(s)}]))`, mem: `1 - sum(node_memory_MemAvailable_bytes{${s.label}="${s.value}"}) / sum(node_memory_MemTotal_bytes{${s.label}="${s.value}"})` }
      : null
  return { traffic: req(), errors: err(), p50: q(0.5), p95: q(0.95), p99: q(0.99), sat, req, err, latencyOver: `${q(0.95)} > ${s.latencyMs / 1000}` }
}

// ---------- Grafana dashboard ----------

type Panel = Record<string, unknown>
let pid = 0
function panel(title: string, targets: { expr: string; legend: string }[], unit: string, x: number, y: number, wdt: number, h: number, extra: Record<string, unknown> = {}, type = 'timeseries'): Panel {
  return {
    id: ++pid, type, title, gridPos: { x, y, w: wdt, h },
    datasource: { type: 'prometheus', uid: '${datasource}' },
    targets: targets.map((t, i) => ({ refId: String.fromCharCode(65 + i), expr: t.expr.replace(/\n/g, ' '), legendFormat: t.legend, datasource: { type: 'prometheus', uid: '${datasource}' } })),
    fieldConfig: { defaults: { unit, ...extra }, overrides: [] },
    options: type === 'stat' ? { reduceOptions: { calcs: ['lastNotNull'], fields: '', values: false }, colorMode: 'background', graphMode: 'area', textMode: 'auto' } : { legend: { displayMode: 'list', placement: 'bottom' }, tooltip: { mode: 'multi' } },
  }
}
const thresholds = (steps: [string, number | null][]) => ({ thresholds: { mode: 'absolute', steps: steps.map(([color, value]) => ({ color, value })) } })

export function dashboard(s: Spec): string {
  pid = 0
  const q = queries(s)
  const lat = s.latencyMs / 1000, err = s.errorPct / 100
  const panels: Panel[] = [
    panel('Requests per second', [{ expr: q.traffic, legend: 'req/s' }], 'reqps', 0, 0, 6, 4, {}, 'stat'),
    panel('Error rate', [{ expr: q.errors, legend: 'errors' }], 'percentunit', 6, 0, 6, 4, thresholds([['green', null], ['orange', err / 2], ['red', err]]), 'stat'),
    panel('p95 latency', [{ expr: q.p95, legend: 'p95' }], 's', 12, 0, 6, 4, thresholds([['green', null], ['orange', lat * 0.8], ['red', lat]]), 'stat'),
    panel(s.sat === 'none' ? 'Availability (30 days)' : 'CPU used of limit', [{ expr: s.sat === 'none' ? `1 - (${q.err('30d').replace(/\n/g, ' ')})` : q.sat!.cpu, legend: s.sat === 'none' ? 'availability' : 'cpu' }], 'percentunit', 18, 0, 6, 4, s.sat === 'none' ? thresholds([['red', null], ['green', s.slo / 100]]) : thresholds([['green', null], ['orange', 0.7], ['red', 0.9]]), 'stat'),
    panel('Latency', [{ expr: q.p50, legend: 'p50' }, { expr: q.p95, legend: 'p95' }, { expr: q.p99, legend: 'p99' }], 's', 0, 4, 12, 8),
    panel('Traffic', [{ expr: q.traffic, legend: 'req/s' }, { expr: q.req(w(s), `${SOURCES[s.source].status}=~"5.."`), legend: '5xx/s' }], 'reqps', 12, 4, 12, 8),
    panel('Errors', [{ expr: q.errors, legend: '5xx ratio' }], 'percentunit', 0, 12, 12, 8, thresholds([['green', null], ['red', err]])),
  ]
  if (q.sat) panels.push(panel('Saturation', [{ expr: q.sat.cpu, legend: 'CPU of limit' }, { expr: q.sat.mem, legend: 'memory of limit' }], 'percentunit', 12, 12, 12, 8, { max: 1, min: 0, ...thresholds([['green', null], ['orange', 0.7], ['red', 0.9]]) }))
  const d = {
    title: `${s.service || 'Service'}: golden signals`, uid: `golden-${(s.service || 'service').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30)}`,
    tags: ['golden-signals', s.service || 'service'], timezone: 'browser', schemaVersion: 39, version: 1, refresh: '30s',
    time: { from: 'now-6h', to: 'now' },
    templating: { list: [{ name: 'datasource', type: 'datasource', query: 'prometheus', label: 'Data source', current: {} }] },
    panels,
  }
  return JSON.stringify(d, null, 2) + '\n'
}

// ---------- Alert rules ----------

const indent = (t: string, n: number) => t.split('\n').map((l, i) => (i ? ' '.repeat(n) + l : l)).join('\n')

export function alerts(s: Spec): string {
  const q = queries(s)
  const budget = 1 - s.slo / 100
  const name = (s.service || 'service').replace(/[^A-Za-z0-9]+/g, '_')
  s = { ...s, service: s.service.replace(/["\\\r\n]/g, '') }
  const label = /^[A-Za-z][\w.-]*$/.test(s.service) ? s.service : JSON.stringify(s.service)
  const burn = (long: string, short: string, factor: number, sev: string, forDur: string) => `      - alert: ${name}ErrorBudgetBurn${factor === 14.4 ? 'Fast' : 'Slow'}
        expr: |
          (${indent(q.err(long), 12)}) > (${factor} * ${budget.toFixed(5)})
          and
          (${indent(q.err(short), 12)}) > (${factor} * ${budget.toFixed(5)})
        for: ${forDur}
        labels:
          severity: ${sev}
          service: ${label}
        annotations:
          summary: "${s.service} is burning its ${s.slo}% error budget ${factor}x too fast"
          description: "At this rate the 30-day error budget runs out in ${Math.round(720 / factor)} hours."`
  return `groups:
  - name: ${name}-golden-signals
    rules:
${burn('1h', '5m', 14.4, 'page', '2m')}
${burn('6h', '30m', 6, 'page', '15m')}
      - alert: ${name}HighLatency
        expr: |
          ${indent(q.latencyOver, 10)}
        for: 10m
        labels:
          severity: ticket
          service: ${label}
        annotations:
          summary: "${s.service} p95 latency above ${s.latencyMs} ms"
      - alert: ${name}HighErrorRate
        expr: |
          (${indent(q.errors, 12)}) > ${s.errorPct / 100}
        for: 10m
        labels:
          severity: ticket
          service: ${label}
        annotations:
          summary: "${s.service} 5xx rate above ${s.errorPct}%"
      - alert: ${name}NoTraffic
        expr: |
          (${q.traffic} or vector(0)) == 0
        for: 15m
        labels:
          severity: ticket
          service: ${label}
        annotations:
          summary: "${s.service} has received no requests for 15 minutes"
`
}

export function promql(s: Spec): string {
  const q = queries(s)
  const L = ['# Traffic (requests per second)', q.traffic, '', '# Errors (share of requests returning 5xx)', q.errors, '', '# Latency', `# p50\n${q.p50}`, `# p95\n${q.p95}`, `# p99\n${q.p99}`, '']
  if (q.sat) L.push('# Saturation: CPU', q.sat.cpu, '', '# Saturation: memory', q.sat.mem, '')
  return L.join('\n')
}

export type Advice = { level: 'ok' | 'warn' | 'info'; text: string }
const secs = (d: string) => { const m = d.match(/^(\d+)(s|m|h)$/); return m ? Number(m[1]) * (m[2] === 'h' ? 3600 : m[2] === 'm' ? 60 : 1) : 0 }

export function checks(s: Spec): Advice[] {
  const out: Advice[] = []
  const ws = secs(w(s))
  if (!ws) out.push({ level: 'warn', text: `Rate window “${s.window}” isn’t a Prometheus duration like 5m.` })
  else if (ws < s.scrape * 4) out.push({ level: 'warn', text: `A ${s.window} rate window with a ${s.scrape}s scrape interval has fewer than four samples, so rate() will be patchy. Use at least ${Math.ceil((s.scrape * 4) / 60)}m.` })
  if (!s.value.trim()) out.push({ level: 'warn', text: 'No label value to select the service, so every query matches everything.' })
  if (s.slo >= 99.99) out.push({ level: 'info', text: `${s.slo}% leaves ${((1 - s.slo / 100) * 30 * 24 * 60).toFixed(1)} minutes of errors a month; most teams start at 99.9% and tighten later.` })
  if (s.errorPct / 100 > (1 - s.slo / 100) * 20) out.push({ level: 'info', text: `The ${s.errorPct}% error-rate alert is far looser than the SLO; the burn-rate alerts will page first, which is usually what you want.` })
  if (s.source === 'nginx' && s.label !== 'ingress' && s.label !== 'service') out.push({ level: 'info', text: 'ingress-nginx metrics label requests by ingress, service and namespace; select one of those.' })
  if (s.source === 'otel' && !/service_name|job/.test(s.label)) out.push({ level: 'info', text: 'OpenTelemetry metrics in Prometheus usually identify the service by job or service_name.' })
  out.push({ level: 'info', text: 'Latency percentiles need histograms (_bucket metrics). Summaries can’t be aggregated across pods.' })
  if (!out.some((a) => a.level === 'warn')) out.unshift({ level: 'ok', text: 'Queries, dashboard and alerts are ready to import.' })
  return out
}
