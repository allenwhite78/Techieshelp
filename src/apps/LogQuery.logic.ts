/**
 * Build a log query once and write it for five platforms: KQL (Log Analytics / Sentinel),
 * Splunk SPL, Grafana Loki LogQL, CloudWatch Logs Insights and Elasticsearch ES|QL.
 */
export type Op = '=' | '!=' | 'contains' | 'startswith' | 'regex' | '>' | '>=' | '<' | '<=' | 'in' | 'exists'
export const OPS: { op: Op; label: string }[] = [
  { op: '=', label: 'equals' }, { op: '!=', label: 'not equal' }, { op: 'contains', label: 'contains' }, { op: 'startswith', label: 'starts with' },
  { op: 'regex', label: 'matches regex' }, { op: '>', label: '>' }, { op: '>=', label: '≥' }, { op: '<', label: '<' }, { op: '<=', label: '≤' },
  { op: 'in', label: 'is one of (comma-separated)' }, { op: 'exists', label: 'has a value' },
]
export type Filter = { field: string; op: Op; value: string }
export type AggFn = 'count' | 'dcount' | 'sum' | 'avg' | 'min' | 'max' | 'p95' | 'p99'
export type Query = {
  source: string; range: string; text: string; filters: Filter[]
  mode: 'raw' | 'agg'; fields: string
  agg: AggFn; aggField: string; by: string; bin: string
  sortDesc: boolean; limit: number; json: boolean
}
export const RANGES = ['15m', '1h', '4h', '24h', '7d', '30d']
export const BINS = ['', '1m', '5m', '15m', '1h', '1d']

export const PRESETS: { key: string; label: string; q: Query }[] = [
  { key: '5xx', label: 'HTTP 5xx errors every 5 minutes, by host', q: { source: 'web_access', range: '24h', text: '', filters: [{ field: 'status', op: '>=', value: '500' }], mode: 'agg', fields: '', agg: 'count', aggField: '', by: 'host', bin: '5m', sortDesc: true, limit: 100, json: true } },
  { key: 'signin', label: 'Failed sign-ins by user', q: { source: 'SigninLogs', range: '24h', text: '', filters: [{ field: 'ResultType', op: '!=', value: '0' }, { field: 'AppDisplayName', op: 'contains', value: 'Office' }], mode: 'agg', fields: '', agg: 'count', aggField: '', by: 'UserPrincipalName', bin: '', sortDesc: true, limit: 50, json: true } },
  { key: 'latency', label: 'p95 latency by endpoint', q: { source: 'api_requests', range: '1h', text: '', filters: [{ field: 'method', op: 'in', value: 'GET, POST' }], mode: 'agg', fields: '', agg: 'p95', aggField: 'duration_ms', by: 'path', bin: '', sortDesc: true, limit: 20, json: true } },
  { key: 'errors', label: 'Recent errors mentioning a timeout', q: { source: 'app_logs', range: '4h', text: 'timeout', filters: [{ field: 'level', op: '=', value: 'error' }], mode: 'raw', fields: 'level, service, message', agg: 'count', aggField: '', by: '', bin: '', sortDesc: true, limit: 200, json: true } },
]
export const DEFAULT_QUERY: Query = PRESETS[0].q

const isNum = (v: string) => /^-?\d+(\.\d+)?$/.test(v.trim())
const q2 = (v: string) => `"${v.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
const list = (v: string) => v.split(',').map((x) => x.trim()).filter(Boolean)
const fieldsOf = (s: string) => list(s)
const byList = (q: Query) => list(q.by)
const val = (v: string, numeric: boolean) => (numeric && isNum(v) ? v.trim() : q2(v))
const reEsc = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
const rangeParts = (r: string) => { const m = r.match(/^(\d+)([mhd])$/); return m ? { n: Number(m[1]), u: m[2] as 'm' | 'h' | 'd' } : { n: 1, u: 'h' as const } }

export function validate(q: Query): string[] {
  const w: string[] = []
  if (!q.source.trim()) w.push('Add a source: the table, index, log group or stream to search.')
  q.filters.forEach((f, i) => {
    if (!f.field.trim()) w.push(`Filter ${i + 1} has no field.`)
    if (['>', '>=', '<', '<='].includes(f.op) && !isNum(f.value)) w.push(`Filter ${i + 1} compares “${f.field}” with a value that isn’t a number.`)
    if (f.op === 'regex') { try { new RegExp(f.value) } catch { w.push(`Filter ${i + 1}: “${f.value}” isn’t a valid regular expression.`) } }
  })
  if (q.mode === 'agg' && q.agg !== 'count' && !q.aggField.trim()) w.push(`${q.agg} needs a field to aggregate.`)
  return w
}

// ---------- KQL ----------
export function kql(q: Query): string {
  const out = [q.source || 'Table', `| where TimeGenerated > ago(${q.range})`]
  for (const f of q.filters) {
    const F = f.field || 'Field'
    const w: Record<Op, string> = {
      '=': `${F} == ${val(f.value, true)}`, '!=': `${F} != ${val(f.value, true)}`, contains: `${F} contains ${q2(f.value)}`, startswith: `${F} startswith ${q2(f.value)}`,
      regex: `${F} matches regex ${q2(f.value)}`, '>': `${F} > ${val(f.value, true)}`, '>=': `${F} >= ${val(f.value, true)}`, '<': `${F} < ${val(f.value, true)}`, '<=': `${F} <= ${val(f.value, true)}`,
      in: `${F} in (${list(f.value).map((v) => val(v, true)).join(', ')})`, exists: `isnotempty(${F})`,
    }
    out.push(`| where ${w[f.op]}`)
  }
  if (q.text) out.push(`| where * has ${q2(q.text)}`)
  if (q.mode === 'raw') {
    const fs = fieldsOf(q.fields)
    if (fs.length) out.push(`| project TimeGenerated, ${fs.join(', ')}`)
    out.push(`| order by TimeGenerated ${q.sortDesc ? 'desc' : 'asc'}`, `| take ${q.limit}`)
  } else {
    const fn: Record<AggFn, string> = { count: 'count()', dcount: `dcount(${q.aggField})`, sum: `sum(${q.aggField})`, avg: `avg(${q.aggField})`, min: `min(${q.aggField})`, max: `max(${q.aggField})`, p95: `percentile(${q.aggField}, 95)`, p99: `percentile(${q.aggField}, 99)` }
    const by = [...(q.bin ? [`bin(TimeGenerated, ${q.bin})`] : []), ...byList(q)]
    out.push(`| summarize Result = ${fn[q.agg]}${by.length ? ` by ${by.join(', ')}` : ''}`)
    if (q.bin) out.push('| order by TimeGenerated asc', `| render timechart`)
    else out.push(`| order by Result ${q.sortDesc ? 'desc' : 'asc'}`, `| take ${q.limit}`)
  }
  return out.join('\n') + '\n'
}

// ---------- SPL ----------
export function spl(q: Query): string {
  const r = rangeParts(q.range)
  const terms: string[] = [`index=${q.source || 'main'}`, `earliest=-${r.n}${r.u}`]
  const pipes: string[] = []
  if (q.text) terms.push(q2(q.text))
  for (const f of q.filters) {
    const F = f.field || 'field'
    switch (f.op) {
      case '=': terms.push(`${F}=${q2(f.value)}`); break
      case '!=': terms.push(`${F}!=${q2(f.value)}`); break
      case 'contains': terms.push(`${F}=${q2(`*${f.value}*`)}`); break
      case 'startswith': terms.push(`${F}=${q2(`${f.value}*`)}`); break
      case 'regex': pipes.push(`| regex ${F}=${q2(f.value)}`); break
      case 'in': terms.push(`${F} IN (${list(f.value).map(q2).join(', ')})`); break
      case 'exists': terms.push(`${F}=*`); break
      default: pipes.push(`| where ${F}${f.op}${val(f.value, true)}`)
    }
  }
  const out = [terms.join(' '), ...pipes]
  if (q.mode === 'raw') {
    const fs = fieldsOf(q.fields)
    if (fs.length) out.push(`| table _time, ${fs.join(', ')}`)
    out.push(`| sort ${q.sortDesc ? '-' : '+'} _time`, `| head ${q.limit}`)
  } else {
    const fn: Record<AggFn, string> = { count: 'count', dcount: `dc(${q.aggField})`, sum: `sum(${q.aggField})`, avg: `avg(${q.aggField})`, min: `min(${q.aggField})`, max: `max(${q.aggField})`, p95: `perc95(${q.aggField})`, p99: `perc99(${q.aggField})` }
    const by = byList(q)
    if (q.bin) out.push(`| timechart span=${q.bin} ${fn[q.agg]} AS result${by.length ? ` by ${by[0]}` : ''}`)
    else out.push(`| stats ${fn[q.agg]} AS result${by.length ? ` by ${by.join(', ')}` : ''}`, `| sort ${q.sortDesc ? '-' : '+'} result`, `| head ${q.limit}`)
  }
  return out.join('\n') + '\n'
}

// ---------- LogQL (Loki) ----------
export function logql(q: Query): string {
  const sel = q.source.trim().startsWith('{') ? q.source.trim() : `{job=${q2(q.source || 'app')}}`
  const parts = [sel]
  if (q.text) parts.push(`|= ${q2(q.text)}`)
  if (q.json) parts.push('| json')
  for (const f of q.filters) {
    const F = (f.field || 'field').replace(/[^A-Za-z0-9_]/g, '_')
    switch (f.op) {
      case '=': parts.push(isNum(f.value) ? `| ${F} == ${f.value}` : `| ${F} = ${q2(f.value)}`); break
      case '!=': parts.push(`| ${F} != ${isNum(f.value) ? f.value : q2(f.value)}`); break
      case 'contains': parts.push(`| ${F} =~ ${q2(`.*${reEsc(f.value)}.*`)}`); break
      case 'startswith': parts.push(`| ${F} =~ ${q2(`${reEsc(f.value)}.*`)}`); break
      case 'regex': parts.push(`| ${F} =~ ${q2(f.value)}`); break
      case 'in': parts.push(`| ${F} =~ ${q2(list(f.value).map(reEsc).join('|'))}`); break
      case 'exists': parts.push(`| ${F} != ""`); break
      default: parts.push(`| ${F} ${f.op} ${f.value}`)
    }
  }
  const stream = parts.join(' ')
  if (q.mode === 'raw') {
    const fs = fieldsOf(q.fields)
    return `${stream}${fs.length ? ` | line_format ${q2(fs.map((f) => `{{.${f.replace(/[^A-Za-z0-9_]/g, '_')}}}`).join(' '))}` : ''}\n# Time range and line limit (${q.limit}) are set in Grafana Explore or with logcli --since=${q.range} --limit=${q.limit}.\n`
  }
  const win = q.bin || q.range
  const by = byList(q).map((b) => b.replace(/[^A-Za-z0-9_]/g, '_'))
  const grp = by.length ? ` by (${by.join(', ')})` : ''
  const F = q.aggField.replace(/[^A-Za-z0-9_]/g, '_')
  const unwrap = `${stream} | unwrap ${F} [${win}]`
  const inner: Record<AggFn, string> = {
    count: `sum${grp} (count_over_time(${stream} [${win}]))`,
    dcount: `count${grp} (sum by (${[...by, F].join(', ')}) (count_over_time(${stream} [${win}])))`,
    sum: `sum${grp} (sum_over_time(${unwrap}))`, avg: `avg${grp} (avg_over_time(${unwrap}))`, min: `min${grp} (min_over_time(${unwrap}))`, max: `max${grp} (max_over_time(${unwrap}))`,
    p95: `max${grp} (quantile_over_time(0.95, ${unwrap}))`, p99: `max${grp} (quantile_over_time(0.99, ${unwrap}))`,
  }
  const expr = q.bin ? inner[q.agg] : `${q.sortDesc ? 'topk' : 'bottomk'}(${q.limit}, ${inner[q.agg]})`
  return `${expr}\n# ${q.bin ? `Run as a range query over ${q.range} (step ${q.bin}) to chart it.` : `Run as an instant query; the window [${q.range}] covers the whole time range.`}\n`
}

// ---------- CloudWatch Logs Insights ----------
/** Rows for a query split by time: a chart needs every bucket, so it gets the platforms' 10,000-row maximum. */
const CHART_ROWS = 10_000

export function cloudwatch(q: Query): string {
  const fs = fieldsOf(q.fields)
  const out = [q.mode === 'raw' ? `fields @timestamp${fs.length ? `, ${fs.join(', ')}` : ', @message'}` : 'fields @timestamp, @message']
  const conds = q.filters.map((f) => {
    const F = f.field || 'field'
    switch (f.op) {
      case '=': return `${F} = ${val(f.value, true)}`
      case '!=': return `${F} != ${val(f.value, true)}`
      case 'contains': return `${F} like /${reEsc(f.value)}/`
      case 'startswith': return `${F} like /^${reEsc(f.value)}/`
      case 'regex': return `${F} like /${f.value.replace(/\//g, '\\/')}/`
      case 'in': return `${F} in [${list(f.value).map((v) => val(v, true)).join(', ')}]`
      case 'exists': return `ispresent(${F})`
      default: return `${F} ${f.op} ${val(f.value, true)}`
    }
  })
  if (q.text) conds.push(`@message like /${reEsc(q.text)}/`)
  if (conds.length) out.push(`| filter ${conds.join(' and ')}`)
  if (q.mode === 'raw') out.push(`| sort @timestamp ${q.sortDesc ? 'desc' : 'asc'}`, `| limit ${q.limit}`)
  else {
    const fn: Record<AggFn, string> = { count: 'count(*)', dcount: `count_distinct(${q.aggField})`, sum: `sum(${q.aggField})`, avg: `avg(${q.aggField})`, min: `min(${q.aggField})`, max: `max(${q.aggField})`, p95: `pct(${q.aggField}, 95)`, p99: `pct(${q.aggField}, 99)` }
    // After stats only its own fields exist, so the bin is named and sorted by that name.
    const by = [...(q.bin ? [`bin(${q.bin}) as time`] : []), ...byList(q)]
    out.push(`| stats ${fn[q.agg]} as result${by.length ? ` by ${by.join(', ')}` : ''}`)
    out.push(q.bin ? '| sort time asc' : `| sort result ${q.sortDesc ? 'desc' : 'asc'}`, `| limit ${q.bin ? CHART_ROWS : q.limit}`)
  }
  return `${out.join('\n')}\n# Choose the log group (${q.source || 'your log group'}) and the time range (last ${q.range}) in the console or with --start-time.\n`
}

// ---------- ES|QL ----------
const esRange: Record<string, string> = { m: 'minutes', h: 'hours', d: 'days' }
export function esql(q: Query): string {
  const r = rangeParts(q.range)
  const out = [`FROM ${q.source || 'logs-*'}`, `| WHERE @timestamp > NOW() - ${r.n} ${esRange[r.u]}`]
  for (const f of q.filters) {
    const F = f.field || 'field'
    const w: Record<Op, string> = {
      '=': `${F} == ${val(f.value, true)}`, '!=': `${F} != ${val(f.value, true)}`, contains: `${F} LIKE ${q2(`*${f.value}*`)}`, startswith: `${F} LIKE ${q2(`${f.value}*`)}`,
      regex: `${F} RLIKE ${q2(f.value)}`, '>': `${F} > ${val(f.value, true)}`, '>=': `${F} >= ${val(f.value, true)}`, '<': `${F} < ${val(f.value, true)}`, '<=': `${F} <= ${val(f.value, true)}`,
      in: `${F} IN (${list(f.value).map((v) => val(v, true)).join(', ')})`, exists: `${F} IS NOT NULL`,
    }
    out.push(`| WHERE ${w[f.op]}`)
  }
  if (q.text) out.push(`| WHERE message LIKE ${q2(`*${q.text}*`)}`)
  if (q.mode === 'raw') {
    const fs = fieldsOf(q.fields)
    if (fs.length) out.push(`| KEEP @timestamp, ${fs.join(', ')}`)
    out.push(`| SORT @timestamp ${q.sortDesc ? 'DESC' : 'ASC'}`, `| LIMIT ${q.limit}`)
  } else {
    const fn: Record<AggFn, string> = { count: 'COUNT(*)', dcount: `COUNT_DISTINCT(${q.aggField})`, sum: `SUM(${q.aggField})`, avg: `AVG(${q.aggField})`, min: `MIN(${q.aggField})`, max: `MAX(${q.aggField})`, p95: `PERCENTILE(${q.aggField}, 95)`, p99: `PERCENTILE(${q.aggField}, 99)` }
    const binMap: Record<string, string> = { '1m': '1 minute', '5m': '5 minutes', '15m': '15 minutes', '1h': '1 hour', '1d': '1 day' }
    const by = [...(q.bin ? [`bucket = BUCKET(@timestamp, ${binMap[q.bin]})`] : []), ...byList(q)]
    out.push(`| STATS result = ${fn[q.agg]}${by.length ? ` BY ${by.join(', ')}` : ''}`)
    out.push(q.bin ? '| SORT bucket ASC' : `| SORT result ${q.sortDesc ? 'DESC' : 'ASC'}`, `| LIMIT ${q.bin ? CHART_ROWS : q.limit}`)
  }
  return out.join('\n') + '\n'
}

export const PLATFORMS = [
  { key: 'kql', label: 'KQL', sub: 'Log Analytics, Sentinel, ADX', fn: kql },
  { key: 'spl', label: 'SPL', sub: 'Splunk', fn: spl },
  { key: 'logql', label: 'LogQL', sub: 'Grafana Loki', fn: logql },
  { key: 'cw', label: 'Logs Insights', sub: 'Amazon CloudWatch', fn: cloudwatch },
  { key: 'esql', label: 'ES|QL', sub: 'Elasticsearch, Kibana', fn: esql },
] as const
