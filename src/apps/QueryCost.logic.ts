// Query scan cost estimator: a workload of tables and recurring queries → bytes scanned and monthly
// cost on Athena, BigQuery on-demand and Redshift Spectrum, plus what partitioning, columnar formats
// and reading fewer columns would save.

import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
/** Where the example prices and minimums come from (checked 15 Dec 2026). */
export const SOURCES: Source[] = [
  { label: 'Amazon Athena pricing (AWS)', url: 'https://aws.amazon.com/athena/pricing/' },
  { label: 'BigQuery pricing, on-demand compute (Google Cloud)', url: 'https://cloud.google.com/bigquery/pricing' },
  { label: 'Amazon Redshift pricing, Redshift Spectrum (AWS)', url: 'https://aws.amazon.com/redshift/pricing/' },
]
const TB = 1e12
const TIB = 2 ** 40
const MB10 = 10 * 1e6
const DAYS_MONTH = 30.44

export const ENGINES = [
  { key: 'athena', label: 'Amazon Athena', price: 5, unit: 'TB', note: '$5 per TB scanned, rounded up per MB, 10 MB minimum per query' },
  { key: 'bigquery', label: 'BigQuery on-demand', price: 6.25, unit: 'TiB', note: '$6.25 per TiB, first 1 TiB a month free, 10 MB minimum per table referenced' },
  { key: 'spectrum', label: 'Redshift Spectrum', price: 5, unit: 'TB', note: '$5 per TB scanned in S3, 10 MB minimum per query' },
] as const
export type EngineKey = (typeof ENGINES)[number]['key']

export const FORMATS = [
  { key: 'csv', label: 'CSV', columnar: false, logical: 1.0 },
  { key: 'csv-gz', label: 'CSV + gzip', columnar: false, logical: 4.5 },
  { key: 'json', label: 'JSON lines', columnar: false, logical: 0.6 },
  { key: 'json-gz', label: 'JSON lines + gzip', columnar: false, logical: 3.0 },
  { key: 'avro', label: 'Avro + Snappy', columnar: false, logical: 1.8 },
  { key: 'parquet', label: 'Parquet + Snappy', columnar: true, logical: 3.0 },
  { key: 'parquet-zstd', label: 'Parquet + zstd', columnar: true, logical: 4.0 },
  { key: 'orc', label: 'ORC + zstd', columnar: true, logical: 4.0 },
] as const
export type FormatKey = (typeof FORMATS)[number]['key']

export type Table = { name: string; gb: number; format: FormatKey; columns: number; partitioned: boolean; days: number }
export type Query = { name: string; table: number; cols: number; star: boolean; days: number; perDay: number }
export type Workload = { tables: Table[]; queries: Query[]; prices: Record<EngineKey, number>; free: boolean }

export const DEFAULT_PRICES: Record<EngineKey, number> = { athena: 5, bigquery: 6.25, spectrum: 5 }
export const EMPTY: Workload = { tables: [], queries: [], prices: DEFAULT_PRICES, free: true }

export const SAMPLE: Workload = {
  tables: [
    { name: 'web_events', gb: 1800, format: 'json-gz', columns: 40, partitioned: false, days: 365 },
    { name: 'orders', gb: 120, format: 'csv', columns: 24, partitioned: false, days: 1095 },
    { name: 'sensor_readings', gb: 900, format: 'parquet', columns: 12, partitioned: true, days: 730 },
  ],
  queries: [
    { name: 'Hourly dashboard: events last 24 hours', table: 0, cols: 5, star: false, days: 1, perDay: 24 },
    { name: 'Analysts exploring events (SELECT *)', table: 0, cols: 40, star: true, days: 30, perDay: 6 },
    { name: 'Daily sales report', table: 1, cols: 6, star: false, days: 1, perDay: 1 },
    { name: 'Finance month-to-date', table: 1, cols: 8, star: false, days: 31, perDay: 4 },
    { name: 'Sensor anomaly job', table: 2, cols: 4, star: false, days: 7, perDay: 24 },
  ],
  prices: DEFAULT_PRICES, free: true,
}

const fmt = (k: FormatKey) => FORMATS.find((f) => f.key === k)!

/** Bytes scanned by one run of a query on an engine. */
export function scanned(t: Table, q: Query, engine: EngineKey): number {
  const f = fmt(t.format)
  const cols = q.star ? t.columns : Math.min(t.columns, Math.max(1, q.cols))
  const share = cols / Math.max(1, t.columns)
  const frac = t.partitioned ? Math.min(1, Math.max(1, q.days) / Math.max(1, t.days)) : 1
  const stored = t.gb * 1e9
  let b: number
  if (engine === 'bigquery') b = stored * f.logical * share * frac // native tables bill uncompressed logical bytes of the columns read
  else b = (f.columnar ? stored * share * 1.03 : stored) * frac // row formats are read whole; columnar reads only the columns (+ footers)
  return Math.max(MB10, b)
}

export type QueryCost = { q: Query; t: Table; perRun: Record<EngineKey, number>; monthly: Record<EngineKey, number>; bytesMonth: Record<EngineKey, number> }

export function cost(w: Workload) {
  const rows: QueryCost[] = []
  for (const q of w.queries) {
    const t = w.tables[q.table]
    if (!t) continue
    const perRun = {} as Record<EngineKey, number>, monthly = {} as Record<EngineKey, number>, bytesMonth = {} as Record<EngineKey, number>
    for (const e of ENGINES) {
      const b = scanned(t, q, e.key)
      const runs = q.perDay * DAYS_MONTH
      bytesMonth[e.key] = b * runs
      perRun[e.key] = (b / (e.unit === 'TiB' ? TIB : TB)) * w.prices[e.key]
      monthly[e.key] = perRun[e.key] * runs
    }
    rows.push({ q, t, perRun, monthly, bytesMonth })
  }
  const totals = {} as Record<EngineKey, number>
  const bytes = {} as Record<EngineKey, number>
  for (const e of ENGINES) {
    bytes[e.key] = rows.reduce((a, r) => a + r.bytesMonth[e.key], 0)
    let c = rows.reduce((a, r) => a + r.monthly[e.key], 0)
    if (e.key === 'bigquery' && w.free) c = Math.max(0, c - w.prices.bigquery) // first TiB free
    totals[e.key] = c
  }
  return { rows, totals, bytes }
}

export type Saving = { title: string; detail: string; before: number; after: number; apply: (w: Workload) => Workload }

/** Improvements, each measured on its own against the Athena cost (S3-based engines scan files as stored). */
export function savings(w: Workload, engine: EngineKey = 'athena'): Saving[] {
  const base = cost(w).totals[engine]
  const out: Saving[] = []
  const measure = (title: string, detail: string, apply: (w: Workload) => Workload) => {
    const after = cost(apply(w)).totals[engine]
    if (base - after > 0.005 * Math.max(1, base) && base - after >= 1) out.push({ title, detail, before: base, after, apply })
  }
  const rowTables = w.tables.map((t, i) => (!fmt(t.format).columnar ? i : -1)).filter((i) => i >= 0)
  if (rowTables.length && engine !== 'bigquery') measure(`Convert ${rowTables.map((i) => w.tables[i].name).join(', ')} to Parquet`, 'Columnar files let queries read only the columns they use, and compress well. A one-off CTAS or Glue job does it.', (x) => ({ ...x, tables: x.tables.map((t, i) => (rowTables.includes(i) ? { ...t, gb: t.gb * fmt(t.format).logical / 3, format: 'parquet' as FormatKey } : t)) }))
  const unpart = w.tables.map((t, i) => (!t.partitioned && w.queries.some((q) => q.table === i && q.days < t.days) ? i : -1)).filter((i) => i >= 0)
  if (unpart.length) measure(`Partition ${unpart.map((i) => w.tables[i].name).join(', ')} by date`, 'Queries that filter on a date range then skip every other day’s files. Filter on the partition column in every query.', (x) => ({ ...x, tables: x.tables.map((t, i) => (unpart.includes(i) ? { ...t, partitioned: true } : t)) }))
  const stars = w.queries.filter((q) => q.star && (w.tables[q.table]?.columns ?? 0) > 10)
  if (stars.length) measure(`Replace SELECT * in ${stars.length} quer${stars.length === 1 ? 'y' : 'ies'}`, 'Name the columns you need (assumed 8 here). On columnar formats and BigQuery you pay only for columns read.', (x) => ({ ...x, queries: x.queries.map((q) => (q.star && (x.tables[q.table]?.columns ?? 0) > 10 ? { ...q, star: false, cols: 8 } : q)) }))
  const frequent = w.queries.filter((q) => q.perDay >= 24)
  if (frequent.length) measure(`Cache or pre-aggregate ${frequent.length} frequent quer${frequent.length === 1 ? 'y' : 'ies'}`, 'Dashboards that refresh hourly can read a small summary table instead. Modelled as 4 runs a day.', (x) => ({ ...x, queries: x.queries.map((q) => (q.perDay >= 24 ? { ...q, perDay: 4 } : q)) }))
  return out.sort((a, b) => b.before - b.after - (a.before - a.after))
}

export function allApplied(w: Workload, engine: EngineKey = 'athena') {
  let x = w
  for (const s of savings(w, engine)) x = s.apply(x)
  return x
}

export function money(v: number) {
  if (!Number.isFinite(v)) return '–'
  return v >= 1000 ? `$${Math.round(v).toLocaleString('en-US')}` : v >= 1 ? `$${v.toFixed(2)}` : v > 0 ? `$${v.toFixed(v < 0.01 ? 4 : 3)}` : '$0'
}
export function bytes(v: number) {
  const u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']
  let i = 0
  while (v >= 1000 && i < u.length - 1) { v /= 1000; i++ }
  return `${v < 10 && i ? v.toFixed(2) : v < 100 && i ? v.toFixed(1) : Math.round(v)} ${u[i]}`
}
