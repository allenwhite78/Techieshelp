import type { Source } from './kit/sources'

/**
 * Observability cost estimator: hosts, logs, metrics, traces and users priced
 * across Datadog, New Relic, Grafana Cloud, CloudWatch and Azure Monitor.
 * List prices in USD, last checked December 2026; all editable.
 */
export const LAST_CHECKED = 'December 2026'
export const SOURCES: Source[] = [
  { label: 'Datadog price list', url: 'https://www.datadoghq.com/pricing/list/' },
  { label: 'Datadog allotments', url: 'https://www.datadoghq.com/pricing/allotments/' },
  { label: 'New Relic pricing', url: 'https://newrelic.com/info/pricing' },
  { label: 'Grafana pricing', url: 'https://grafana.com/pricing/' },
  { label: 'How Grafana Cloud bills logs', url: 'https://grafana.com/docs/grafana-cloud/cost-management-and-billing/manage-invoices/understand-your-invoice/logs-invoice/' },
  { label: 'Amazon CloudWatch pricing', url: 'https://aws.amazon.com/cloudwatch/pricing/' },
  { label: 'Azure Monitor pricing', url: 'https://azure.microsoft.com/en-us/pricing/details/monitor/' },
  { label: 'Azure Monitor log retention', url: 'https://learn.microsoft.com/en-us/azure/azure-monitor/logs/data-retention-configure' },
]

export type Usage = {
  hosts: number; apmHosts: number
  logsGbDay: number; indexedPct: number; avgLogBytes: number; logRetentionDays: number
  series: number; tracesPerDay: number; avgTraceKb: number; sampledPct: number
  fullUsers: number
}
export type Prices = {
  ddInfra: number; ddApm: number; ddIngest: number; ddIndex: Record<'3' | '7' | '15' | '30', number>; ddCustomMetric: number; ddMetricsPerHost: number; ddSpansIndexed: number; ddFreeSpansM: number; ddSpanGb: number; ddFreeSpanGb: number
  nrPerGb: number; nrFreeGb: number; nrUser: number
  gcPlatform: number; gcSeries: number; gcFreeSeries: number; gcProcessGb: number; gcWriteGb: number; gcFreeGb: number; gcRetainGb: number; gcUser: number; gcFreeUsers: number
  cwLogGb: number; cwFreeGb: number; cwStoreGb: number; cwFreeMetrics: number; cwMetricTiers: [number, number][]; cwTraceM: number; cwFreeTraces: number
  azLogGb: number; azFreeGb: number; azRetainGb: number; azIncludedDays: number; azAppIncludedDays: number; azMetricPer10M: number
}

export const PRICES: Prices = {
  ddInfra: 15, ddApm: 31, ddIngest: 0.1, ddIndex: { '3': 1.06, '7': 1.27, '15': 1.7, '30': 2.5 }, ddCustomMetric: 0.05, ddMetricsPerHost: 100, ddSpansIndexed: 1.7, ddFreeSpansM: 1, ddSpanGb: 0.1, ddFreeSpanGb: 150,
  nrPerGb: 0.4, nrFreeGb: 100, nrUser: 349,
  gcPlatform: 19, gcSeries: 6.5, gcFreeSeries: 10000, gcProcessGb: 0.05, gcWriteGb: 0.4, gcFreeGb: 50, gcRetainGb: 0.1, gcUser: 8, gcFreeUsers: 3,
  cwLogGb: 0.5, cwFreeGb: 5, cwStoreGb: 0.03, cwFreeMetrics: 10, cwMetricTiers: [[10000, 0.3], [240000, 0.1], [750000, 0.05], [Infinity, 0.02]], cwTraceM: 5, cwFreeTraces: 100000,
  azLogGb: 2.3, azFreeGb: 5, azRetainGb: 0.1, azIncludedDays: 31, azAppIncludedDays: 90, azMetricPer10M: 0.16,
}

export const DEFAULTS: Usage = { hosts: 40, apmHosts: 15, logsGbDay: 20, indexedPct: 30, avgLogBytes: 600, logRetentionDays: 30, series: 25000, tracesPerDay: 2000000, avgTraceKb: 8, sampledPct: 20, fullUsers: 5 }

const DAYS = 30.42
export type Line = { item: string; detail: string; cost: number }
export type Quote = { key: string; name: string; total: number; lines: Line[]; note: string }

const r2 = (n: number) => Math.round(n * 100) / 100
export const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`

export function volumes(u: Usage) {
  const logGbMonth = u.logsGbDay * DAYS
  const logEventsM = (logGbMonth * 1e9) / Math.max(50, u.avgLogBytes) / 1e6
  const keptTraces = u.tracesPerDay * (u.sampledPct / 100) * DAYS
  const traceGbMonth = (keptTraces * u.avgTraceKb * 1000) / 1e9
  const metricGbMonth = (u.series * 60 * 24 * DAYS * 2) / 1e9 // ~2 bytes a sample compressed; OTLP raw is far larger, used only for per-GB vendors below
  const metricGbRaw = (u.series * 60 * 24 * DAYS * 120) / 1e9 // ~120 bytes a data point as sent over OTLP
  return { logGbMonth, logEventsM, keptTraces, traceGbMonth, metricGbMonth, metricGbRaw }
}

function ddTier(days: number): '3' | '7' | '15' | '30' { return days <= 3 ? '3' : days <= 7 ? '7' : days <= 15 ? '15' : '30' }

/** A unit price, with at least two decimals: $0.10, $6.50, $15. */
const rate = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(Math.max(2, (String(n).split('.')[1] ?? '').length))}`

export function quotes(u: Usage, p: Prices = PRICES): Quote[] {
  const v = volumes(u)
  const out: Quote[] = []
  // Datadog
  {
    const tier = ddTier(u.logRetentionDays)
    const extraMetrics = Math.max(0, u.series - u.hosts * p.ddMetricsPerHost)
    const spansM = v.keptTraces * 20 / 1e6 * 0.1 // assume ~20 spans a trace, 10% of kept spans indexed
    const extraSpansM = Math.max(0, spansM - u.apmHosts * p.ddFreeSpansM)
    const extraSpanGb = Math.max(0, v.traceGbMonth - u.apmHosts * p.ddFreeSpanGb)
    const lines: Line[] = [
      { item: 'Infrastructure hosts', detail: `${u.hosts} × ${rate(p.ddInfra)}`, cost: u.hosts * p.ddInfra },
      { item: 'APM hosts', detail: `${u.apmHosts} × ${rate(p.ddApm)}`, cost: u.apmHosts * p.ddApm },
      { item: 'Log ingest', detail: `${Math.round(v.logGbMonth).toLocaleString()} GB × ${rate(p.ddIngest)}`, cost: v.logGbMonth * p.ddIngest },
      { item: `Log indexing (${tier}-day)`, detail: `${Math.round(v.logEventsM * u.indexedPct / 100).toLocaleString()}M events × ${rate(p.ddIndex[tier])}`, cost: (v.logEventsM * u.indexedPct / 100) * p.ddIndex[tier] },
      { item: 'Custom metrics', detail: `${extraMetrics.toLocaleString()} above ${p.ddMetricsPerHost}/host × ${rate(p.ddCustomMetric)}`, cost: extraMetrics * p.ddCustomMetric },
      { item: 'Indexed spans (15-day)', detail: `${spansM.toFixed(1)}M, ${u.apmHosts * p.ddFreeSpansM}M included, × ${rate(p.ddSpansIndexed)}`, cost: extraSpansM * p.ddSpansIndexed },
      { item: 'Ingested spans', detail: `${Math.round(v.traceGbMonth).toLocaleString()} GB, ${(u.apmHosts * p.ddFreeSpanGb).toLocaleString()} GB included, × ${rate(p.ddSpanGb)}`, cost: extraSpanGb * p.ddSpanGb },
    ]
    out.push({ key: 'datadog', name: 'Datadog', lines, total: lines.reduce((s, l) => s + l.cost, 0), note: `Annual-commit list prices. On demand, hosts cost about 20% more, and indexed logs and spans 50% more. Assumes 20 spans a trace, with 10% of them indexed.${u.logRetentionDays > 30 ? ' The price list stops at 30 days of indexed logs, so longer retention is priced as 30 days here.' : ''}` })
  }
  // New Relic
  {
    const gb = v.logGbMonth + v.traceGbMonth + v.metricGbRaw * 0.3
    const billable = Math.max(0, gb - p.nrFreeGb)
    const users = Math.max(0, u.fullUsers - 1)
    const lines: Line[] = [
      { item: 'Data ingest', detail: `${Math.round(gb).toLocaleString()} GB, ${p.nrFreeGb} GB free, × ${rate(p.nrPerGb)}`, cost: billable * p.nrPerGb },
      { item: 'Full platform users', detail: `${users} paid (1 free) × ${rate(p.nrUser)}`, cost: users * p.nrUser },
    ]
    out.push({ key: 'newrelic', name: 'New Relic', lines, total: lines.reduce((s, l) => s + l.cost, 0), note: 'Pro edition user price; basic users free. No per-host charge.' })
  }
  // Grafana Cloud
  {
    const periods = Math.max(1, Math.ceil(u.logRetentionDays / 30))
    const users = Math.max(0, u.fullUsers - p.gcFreeUsers)
    const written = (gb: number) => gb * p.gcProcessGb + Math.max(0, gb - p.gcFreeGb) * p.gcWriteGb
    const gbDetail = (gb: number) => `${Math.round(gb).toLocaleString()} GB × ${rate(p.gcProcessGb)} processed, + ${rate(p.gcWriteGb)} written after ${p.gcFreeGb} GB`
    const lines: Line[] = [
      { item: 'Platform fee', detail: 'Pro', cost: p.gcPlatform },
      { item: 'Metrics', detail: `${Math.max(0, u.series - p.gcFreeSeries).toLocaleString()} series above ${p.gcFreeSeries.toLocaleString()} × ${rate(p.gcSeries)}/1k`, cost: Math.max(0, u.series - p.gcFreeSeries) / 1000 * p.gcSeries },
      { item: 'Logs', detail: gbDetail(v.logGbMonth), cost: written(v.logGbMonth) },
      { item: 'Log retention', detail: `${Math.round(v.logGbMonth).toLocaleString()} GB × ${rate(p.gcRetainGb)} × ${periods} (each 30 days)`, cost: v.logGbMonth * p.gcRetainGb * periods },
      { item: 'Traces', detail: gbDetail(v.traceGbMonth), cost: written(v.traceGbMonth) },
      { item: 'Trace retention', detail: `${Math.round(v.traceGbMonth).toLocaleString()} GB × ${rate(p.gcRetainGb)} (30 days)`, cost: v.traceGbMonth * p.gcRetainGb },
      { item: 'Active users', detail: `${users} above ${p.gcFreeUsers} × ${rate(p.gcUser)}`, cost: users * p.gcUser },
    ]
    out.push({ key: 'grafana', name: 'Grafana Cloud', lines, total: lines.reduce((s, l) => s + l.cost, 0), note: 'Pro list rates before volume discounts. Retention is charged for each 30 days, including the first, as Grafana’s billing pages describe; some of its other pages say the first 30 days are free.' })
  }
  // CloudWatch
  {
    let left = Math.max(0, u.series - p.cwFreeMetrics), metric = 0
    for (const [n, price] of p.cwMetricTiers) { const take = Math.min(left, n); metric += take * price; left -= take; if (left <= 0) break }
    const stored = v.logGbMonth * 0.2 * Math.max(1, u.logRetentionDays / 30) // AWS's own pricing example compresses 30 GB to 6 GB
    const traces = Math.max(0, v.keptTraces - p.cwFreeTraces)
    const lines: Line[] = [
      { item: 'Log ingest (Standard)', detail: `${Math.round(v.logGbMonth).toLocaleString()} GB, ${p.cwFreeGb} GB free, × ${rate(p.cwLogGb)}`, cost: Math.max(0, v.logGbMonth - p.cwFreeGb) * p.cwLogGb },
      { item: 'Log storage', detail: `~${Math.round(stored).toLocaleString()} GB compressed, ${p.cwFreeGb} GB free, × ${rate(p.cwStoreGb)}`, cost: Math.max(0, stored - p.cwFreeGb) * p.cwStoreGb },
      { item: 'Custom metrics', detail: `${u.series.toLocaleString()} metrics, tiered from $0.30`, cost: metric },
      { item: 'X-Ray traces', detail: `${(traces / 1e6).toFixed(1)}M × ${rate(p.cwTraceM)}/M`, cost: (traces / 1e6) * p.cwTraceM },
    ]
    out.push({ key: 'cloudwatch', name: 'Amazon CloudWatch', lines, total: lines.reduce((s, l) => s + l.cost, 0), note: 'US East rates. The Essentials log class (formerly Infrequent Access) costs half as much to ingest. Metrics sent through OpenTelemetry are billed at $0.50 per GB instead of per metric, which can be far cheaper. Dashboards, alarms and Logs Insights queries are extra.' })
  }
  // Azure Monitor
  {
    const logGb = v.logGbMonth + v.traceGbMonth
    const retainMonths = Math.max(0, u.logRetentionDays - p.azIncludedDays) / 30
    const appRetainMonths = Math.max(0, u.logRetentionDays - p.azAppIncludedDays) / 30
    const retainCost = (v.logGbMonth * retainMonths + v.traceGbMonth * appRetainMonths) * p.azRetainGb
    const samples = u.series * 60 * 24 * DAYS
    const lines: Line[] = [
      { item: 'Analytics logs and Application Insights', detail: `${Math.round(logGb).toLocaleString()} GB, ${p.azFreeGb} GB free, × ${rate(p.azLogGb)}`, cost: Math.max(0, logGb - p.azFreeGb) * p.azLogGb },
{ item: 'Retention beyond the free period', detail: retainMonths ? `Logs ${retainMonths.toFixed(1)} months past ${p.azIncludedDays} days${appRetainMonths ? `, traces ${appRetainMonths.toFixed(1)} past ${p.azAppIncludedDays}` : ''}, × ${rate(p.azRetainGb)}/GB` : 'Included', cost: retainCost },
      { item: 'Prometheus metrics', detail: `${Math.round(samples / 1e6).toLocaleString()}M samples × $${p.azMetricPer10M}/10M`, cost: (samples / 1e7) * p.azMetricPer10M },
    ]
    out.push({ key: 'azure', name: 'Azure Monitor', lines, total: lines.reduce((s, l) => s + l.cost, 0), note: 'Pay-as-you-go Analytics Logs; Basic Logs are much cheaper for verbose tables, and commitment tiers cost less per GB. Application Insights traces are kept free for 90 days, other logs for 31. Metrics are priced as Prometheus samples in an Azure Monitor workspace, one a minute. Region-dependent.' })
  }
  for (const q of out) { q.total = r2(q.total); for (const l of q.lines) l.cost = r2(l.cost) }
  return out
}

export type Advice = { level: 'ok' | 'warn' | 'info'; text: string }

export function tips(u: Usage): Advice[] {
  const out: Advice[] = []
  const perHostGb = u.hosts ? u.logsGbDay / u.hosts : 0
  if (perHostGb > 1) out.push({ level: 'warn', text: `${perHostGb.toFixed(1)} GB of logs per host a day is high. Debug logging left on, health-check access logs and stack traces repeated per request are the usual culprits; drop them at the agent or pipeline.` })
  if (u.indexedPct > 50) out.push({ level: 'warn', text: `${u.indexedPct}% of logs indexed. Index errors and audit events; send the rest to cheap archive or a flex tier, and rehydrate when needed.` })
  const perHostSeries = u.hosts ? u.series / u.hosts : 0
  if (perHostSeries > 1000) out.push({ level: 'warn', text: `${Math.round(perHostSeries)} metric series per host suggests high-cardinality labels (user IDs, request IDs, full URLs). Remove them or aggregate before sending.` })
  if (u.sampledPct > 50) out.push({ level: 'info', text: `${u.sampledPct}% of traces kept. Tail-based sampling that keeps all errors and slow requests plus a few per cent of the rest usually gives the same insight for far less.` })
  if (u.logRetentionDays > 30) out.push({ level: 'info', text: `${u.logRetentionDays} days of searchable logs. Most investigations look at the last week; keep 7 to 15 days hot and archive the rest to object storage for compliance.` })
  if (u.avgLogBytes > 1500) out.push({ level: 'info', text: 'Large log lines: check for full request bodies or headers in logs. They cost money and often contain personal data.' })
  out.push({ level: 'info', text: 'Cost scales with what you send, not what you look at. Measure ingest per service each month and give each team its own budget.' })
  if (!out.some((a) => a.level === 'warn')) out.unshift({ level: 'ok', text: 'Volumes look proportionate to the estate.' })
  return out
}

export function csv(u: Usage, p: Prices = PRICES): string {
  const rows = [['Platform', 'Item', 'Detail', 'USD a month'], ...quotes(u, p).flatMap((q) => [...q.lines.map((l) => [q.name, l.item, l.detail, l.cost.toFixed(2)]), [q.name, 'Total', '', q.total.toFixed(2)]])]
  return rows.map((r) => r.map((x) => (/[",]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x)).join(',')).join('\n') + '\n'
}
