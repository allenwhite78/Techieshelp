// Data lake partitioning planner: data volume, retention and query patterns → partition granularity,
// an optional second key (or clustering instead), file-size targets, path layout and DDL for
// Hive-style tables with Athena partition projection, Apache Iceberg and Delta Lake.

export type Format = 'hive' | 'iceberg' | 'delta'
export type Grain = 'hour' | 'day' | 'month' | 'year' | 'none'

export type Inputs = {
  table: string; bucket: string; tsCol: string; format: Format
  gbPerDay: number; retentionDays: number; ingestPerDay: number
  queryDays: number; dateFilterPct: number
  key2: string; key2Card: number; key2FilterPct: number
}
export const DEFAULTS: Inputs = { table: 'web_events', bucket: 's3://contoso-datalake/curated', tsCol: 'event_ts', format: 'hive', gbPerDay: 12, retentionDays: 730, ingestPerDay: 24, queryDays: 7, dateFilterPct: 90, key2: 'region', key2Card: 6, key2FilterPct: 60 }

const GRAIN_DAYS: Record<Exclude<Grain, 'none'>, number> = { hour: 1 / 24, day: 1, month: 30.44, year: 365.25 }
const MIN_PART_GB = 0.25 // below this, partitions mostly hold tiny files
const MAX_PARTS = 20_000 // past this, metadata listing slows down without projection or a table format

export function grainFor(s: Inputs): Grain {
  if (s.dateFilterPct < 20) return 'none'
  const order: Exclude<Grain, 'none'>[] = ['hour', 'day', 'month', 'year']
  for (const g of order) {
    const per = s.gbPerDay * GRAIN_DAYS[g]
    const parts = s.retentionDays / GRAIN_DAYS[g]
    if (g === 'hour' && (s.queryDays >= 1 || s.gbPerDay < 24 * 2)) continue // hourly only when data is huge and queries are sub-day
    if (per >= MIN_PART_GB && parts <= MAX_PARTS) return g
  }
  return 'year'
}

export function plan(s: Inputs) {
  const grain = grainFor(s)
  const perPartGb = grain === 'none' ? s.gbPerDay * s.retentionDays : s.gbPerDay * GRAIN_DAYS[grain]
  const parts = grain === 'none' ? 1 : Math.ceil(s.retentionDays / GRAIN_DAYS[grain])
  const totalGb = s.gbPerDay * s.retentionDays
  // A second key is worth it if it's filtered often, has low cardinality, and leaves partitions big enough.
  const key2PartGb = perPartGb / Math.max(1, s.key2Card)
  let key2: 'partition' | 'cluster' | 'none' = 'none'
  let key2Why = ''
  if (s.key2 && s.key2FilterPct >= 30) {
    if (s.key2Card <= 100 && key2PartGb >= MIN_PART_GB && parts * s.key2Card <= MAX_PARTS && s.format !== 'delta') { key2 = 'partition'; key2Why = `${s.key2} has ${s.key2Card} values and is filtered in ${s.key2FilterPct}% of queries, and each sub-partition still holds ${fmtGb(key2PartGb)}.` }
    else { key2 = 'cluster'; key2Why = s.key2Card > 100 ? `${s.key2} has ${s.key2Card.toLocaleString('en-GB')} values: too many partitions. Sort or cluster by it instead so file statistics skip unneeded files.` : s.format === 'delta' ? `On Delta, cluster by ${s.key2} rather than adding a partition level.` : `Partitioning by ${s.key2} too would make partitions of only ${fmtGb(key2PartGb)}. Sort or cluster by it instead.` }
  }
  // Scan fraction for a typical query.
  const dateFrac = grain === 'none' ? 1 : Math.min(1, Math.max(s.queryDays, GRAIN_DAYS[grain]) / s.retentionDays)
  const k2Frac = key2 === 'partition' ? 1 / Math.max(1, s.key2Card) : key2 === 'cluster' ? Math.min(1, 3 / Math.max(1, s.key2Card)) : 1
  const typical = s.dateFilterPct / 100 * dateFrac * (s.key2FilterPct / 100 * k2Frac + (1 - s.key2FilterPct / 100)) + (1 - s.dateFilterPct / 100)
  // Files: target 128 MB–1 GB; ingestion writes a file per batch unless compacted.
  const targetMb = perPartGb >= 50 ? 1024 : perPartGb >= 5 ? 512 : 256
  const perIngestMb = (s.gbPerDay * 1024) / Math.max(1, s.ingestPerDay) / (key2 === 'partition' ? s.key2Card : 1)
  const smallFiles = perIngestMb < 64
  const filesPerPart = Math.max(1, Math.ceil((perPartGb / (key2 === 'partition' ? s.key2Card : 1)) * 1024 / targetMb))
  return { grain, perPartGb, parts, totalGb, key2, key2Why, typical, targetMb, perIngestMb, smallFiles, filesPerPart, partitionsTotal: key2 === 'partition' ? parts * s.key2Card : parts }
}

const pathPart = (g: Grain) => (g === 'hour' ? 'event_date=2026-12-07/event_hour=09' : g === 'day' ? 'event_date=2026-12-07' : g === 'month' ? 'event_month=2026-12' : g === 'year' ? 'event_year=2026' : '')
export function layout(s: Inputs) {
  const p = plan(s)
  const base = `${s.bucket.replace(/\/$/, '')}/${s.table}`
  if (s.format !== 'hive') return `${base}/\n  data/            (files; the table format tracks partitions in metadata)\n  metadata/        ${s.format === 'iceberg' ? '(Iceberg manifests and snapshots)' : '(_delta_log transaction log)'}`
  const seg = [pathPart(p.grain), p.key2 === 'partition' ? `${s.key2}=eu` : ''].filter(Boolean).join('/')
  return `${base}/${seg ? `${seg}/` : ''}part-00000.snappy.parquet`
}

export function ddl(s: Inputs): string {
  const p = plan(s)
  const loc = `${s.bucket.replace(/\/$/, '')}/${s.table}/`
  const cols = `  ${s.tsCol} timestamp,\n  ${s.key2 || 'region'} string,\n  -- your other columns`
  if (s.format === 'iceberg') {
    const spec = [p.grain === 'none' ? '' : `${p.grain === 'hour' ? 'hour' : p.grain === 'day' ? 'day' : p.grain === 'month' ? 'month' : 'year'}(${s.tsCol})`, p.key2 === 'partition' ? s.key2 : p.key2 === 'cluster' && s.key2Card > 100 ? `bucket(16, ${s.key2})` : ''].filter(Boolean)
    return `-- Amazon Athena (Iceberg)\nCREATE TABLE ${s.table} (\n${cols}\n)${spec.length ? `\nPARTITIONED BY (${spec.join(', ')})` : ''}\nLOCATION '${loc}'\nTBLPROPERTIES ('table_type' = 'ICEBERG', 'format' = 'parquet', 'write_target_data_file_size_bytes' = '${p.targetMb * 1024 * 1024}');\n\n-- Spark SQL uses plural transforms: PARTITIONED BY (${spec.map((x) => x.replace(/^(hour|day|month|year)\(/, '$1s(')).join(', ') || '…'})${p.key2 === 'cluster' && s.key2Card <= 100 ? `\n-- Sort files by ${s.key2}: ALTER TABLE ${s.table} WRITE ORDERED BY ${s.key2}, ${s.tsCol};` : ''}`
  }
  if (s.format === 'delta') {
    const clusterCols = [s.key2 && p.key2 !== 'none' ? s.key2 : '', p.grain !== 'none' ? s.tsCol : ''].filter(Boolean)
    const bigEnough = p.totalGb >= 1024
    return `-- Databricks (Delta Lake)\nCREATE TABLE ${s.table} (\n${cols}\n)\nUSING DELTA\n${bigEnough && p.grain !== 'none' && p.grain !== 'hour' ? `-- Over 1 TB: date partitions are reasonable, but liquid clustering is the default recommendation\n` : ''}CLUSTER BY (${clusterCols.join(', ') || s.tsCol})\nLOCATION '${loc}';\n\n-- Compact and recluster regularly (or enable predictive optimisation)\nOPTIMIZE ${s.table};`
  }
  // Hive-style with Athena partition projection.
  const keys: string[] = []
  const props: string[] = ["'projection.enabled' = 'true'"]
  const tpl: string[] = []
  if (p.grain === 'day' || p.grain === 'hour') {
    keys.push('event_date string')
    props.push("'projection.event_date.type' = 'date'", "'projection.event_date.format' = 'yyyy-MM-dd'", `'projection.event_date.range' = 'NOW-${Math.ceil(s.retentionDays / 365)}YEARS,NOW'`, "'projection.event_date.interval' = '1'", "'projection.event_date.interval.unit' = 'DAYS'")
    tpl.push('event_date=${event_date}')
    if (p.grain === 'hour') { keys.push('event_hour string'); props.push("'projection.event_hour.type' = 'integer'", "'projection.event_hour.range' = '0,23'", "'projection.event_hour.digits' = '2'"); tpl.push('event_hour=${event_hour}') }
  } else if (p.grain === 'month') {
    keys.push('event_month string'); props.push("'projection.event_month.type' = 'date'", "'projection.event_month.format' = 'yyyy-MM'", `'projection.event_month.range' = 'NOW-${Math.ceil(s.retentionDays / 365)}YEARS,NOW'`, "'projection.event_month.interval' = '1'", "'projection.event_month.interval.unit' = 'MONTHS'"); tpl.push('event_month=${event_month}')
  } else if (p.grain === 'year') {
    keys.push('event_year string'); props.push("'projection.event_year.type' = 'integer'", "'projection.event_year.range' = '2020,2035'"); tpl.push('event_year=${event_year}')
  }
  if (p.key2 === 'partition') { keys.push(`${s.key2} string`); props.push(`'projection.${s.key2}.type' = 'enum'`, `'projection.${s.key2}.values' = 'value1,value2'  -- list the ${s.key2Card} values`); tpl.push(`${s.key2}=\${${s.key2}}`) }
  props.push(`'storage.location.template' = '${loc}${tpl.join('/')}${tpl.length ? '/' : ''}'`)
  return `-- Amazon Athena (Hive-style Parquet with partition projection)\nCREATE EXTERNAL TABLE ${s.table} (\n${cols.replace(`  ${s.key2 || 'region'} string,\n`, p.key2 === 'partition' ? '' : `  ${s.key2 || 'region'} string,\n`)}\n)${keys.length ? `\nPARTITIONED BY (${keys.join(', ')})` : ''}\nSTORED AS PARQUET\nLOCATION '${loc}'${keys.length ? `\nTBLPROPERTIES (\n  ${props.join(',\n  ')}\n)` : ''};`
}

export function advice(s: Inputs): string[] {
  const p = plan(s)
  const out: string[] = []
  if (p.grain === 'none') out.push('Most queries don’t filter by date, so a date partition wouldn’t prune anything. Partition by what queries do filter on, or rely on file statistics and clustering.')
  if (p.grain !== 'none' && p.perPartGb < MIN_PART_GB) out.push(`Even yearly partitions hold only ${fmtGb(p.perPartGb)}; at this size, don’t partition. One table of well-sized files is faster.`)
  if (p.smallFiles) out.push(`Each load writes about ${p.perIngestMb < 1 ? '<1' : Math.round(p.perIngestMb)} MB${p.key2 === 'partition' ? ` per ${s.key2}` : ''}, far below the ${p.targetMb} MB target. Compact daily (Iceberg rewrite_data_files, Delta OPTIMIZE, or a Glue job) or load less often.`)
  if (s.format === 'hive' && p.partitionsTotal > 1000) out.push(`${p.partitionsTotal.toLocaleString('en-GB')} partitions: use Athena partition projection (included in the DDL) instead of MSCK REPAIR or crawlers, which get slow and costly.`)
  if (s.format === 'delta' && p.totalGb < 1024) out.push(`At ${fmtGb(p.totalGb)}, Databricks recommends not partitioning Delta tables under 1 TB; liquid clustering (CLUSTER BY) gives the pruning without small partitions.`)
  if (s.format === 'iceberg') out.push('Iceberg’s hidden partitioning means queries filter on the timestamp itself; nobody needs to know the partition columns. You can change the partition spec later without rewriting old data.')
  if (s.format === 'hive') out.push(`Queries must filter on the partition column (e.g. WHERE event_date >= '2026-12-01'), not just ${s.tsCol}, or Athena scans every partition.`)
  if (s.queryDays < GRAIN_DAYS[p.grain === 'none' ? 'day' : p.grain] && p.grain !== 'none') out.push(`Typical queries read ${s.queryDays} day(s) but partitions are ${p.grain}ly, so each query reads a whole ${p.grain}. Sorting by ${s.tsCol} within files helps statistics skip the rest.`)
  return out
}

export function fmtGb(gb: number) {
  if (gb >= 1024 * 1024) return `${(gb / 1024 / 1024).toFixed(1)} PB`
  if (gb >= 1024) return `${(gb / 1024).toFixed(gb >= 10240 ? 0 : 1)} TB`
  if (gb >= 1) return `${gb.toFixed(gb >= 10 ? 0 : 1)} GB`
  return `${Math.max(1, Math.round(gb * 1024))} MB`
}
