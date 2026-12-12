import type { Source } from './kit/sources'
/**
 * Estimated file size and query scan cost for CSV, JSON, Avro, Parquet and ORC. These are
 * engineering estimates from typical encodings and compression ratios, not exact figures.
 */
export const LAST_CHECKED = 'December 2026'

/** Official sources for the dated facts (APP_PRINCIPLES 4.3), shown with the "last checked" note. */
export const SOURCES: Source[] = [
  { label: 'Amazon Athena pricing (AWS)', url: 'https://aws.amazon.com/athena/pricing/' },
  { label: 'BigQuery pricing (Google Cloud)', url: 'https://cloud.google.com/bigquery/pricing' },
  { label: 'Amazon Redshift pricing, Redshift Spectrum (AWS)', url: 'https://aws.amazon.com/redshift/pricing/' },
]

export type Inputs = {
  rows: number
  ints: number; floats: number; strings: number; timestamps: number; bools: number
  strLen: number; distinctPct: number; nullPct: number; keyLen: number
  colsRead: number; partitionPct: number
  queries: number; pricePerTb: number
}
export const DEFAULTS: Inputs = { rows: 500_000_000, ints: 6, floats: 4, strings: 8, timestamps: 2, bools: 2, strLen: 12, distinctPct: 2, nullPct: 5, keyLen: 12, colsRead: 4, partitionPct: 100, queries: 3000, pricePerTb: 5 }
export const PRICES = [
  { label: 'Amazon Athena', perTb: 5, note: '$5 per TB scanned, 10 MB minimum per query' },
  { label: 'BigQuery on-demand', perTb: +(6.25 / 1.0995).toFixed(2), note: '$6.25 per TiB scanned (shown per TB)' },
  { label: 'Redshift Spectrum', perTb: 5, note: '$5 per TB scanned' },
]

export type Codec = 'none' | 'snappy' | 'gzip' | 'zstd'
export type Format = 'csv' | 'json' | 'avro' | 'parquet' | 'orc'
/** Typical compression ratios: text compresses far more than already-encoded columns. */
const RATIO: Record<'text' | 'row' | 'columnar', Record<Codec, number>> = {
  text: { none: 1, snappy: 2.2, gzip: 4.5, zstd: 5 },
  row: { none: 1, snappy: 1.6, gzip: 2.4, zstd: 2.6 },
  columnar: { none: 1, snappy: 1.4, gzip: 1.8, zstd: 1.9 },
}
export const COMBOS: { format: Format; codec: Codec; label: string }[] = [
  { format: 'csv', codec: 'none', label: 'CSV' },
  { format: 'csv', codec: 'gzip', label: 'CSV + gzip' },
  { format: 'json', codec: 'none', label: 'JSON lines' },
  { format: 'json', codec: 'gzip', label: 'JSON lines + gzip' },
  { format: 'avro', codec: 'snappy', label: 'Avro + Snappy' },
  { format: 'avro', codec: 'zstd', label: 'Avro + zstd' },
  { format: 'parquet', codec: 'snappy', label: 'Parquet + Snappy' },
  { format: 'parquet', codec: 'zstd', label: 'Parquet + zstd' },
  { format: 'orc', codec: 'zstd', label: 'ORC + zstd' },
]

const cols = (i: Inputs) => i.ints + i.floats + i.strings + i.timestamps + i.bools

/** Uncompressed bytes per row for each format. */
export function rowBytes(i: Inputs, f: Format): number {
  const live = 1 - i.nullPct / 100
  const log2 = (n: number) => Math.max(1, Math.ceil(Math.log2(Math.max(2, n))))
  switch (f) {
    case 'csv': {
      const v = i.ints * 6 + i.floats * 10 + i.strings * (i.strLen + 2) + i.timestamps * 20 + i.bools * 5
      return v * live + cols(i) // delimiters and newline
    }
    case 'json': {
      const v = i.ints * 6 + i.floats * 10 + i.strings * (i.strLen + 2) + i.timestamps * 22 + i.bools * 5
      return v * live + cols(i) * (i.keyLen + 4) + 2 // "key": , braces
    }
    case 'avro': {
      const v = i.ints * 4 + i.floats * 8 + i.strings * (i.strLen + 1) + i.timestamps * 6 + i.bools
      return v * live + cols(i) * (i.nullPct > 0 ? 1 : 0) // union index for nullable fields
    }
    case 'parquet': case 'orc': {
      const distinct = Math.max(1, (i.rows * i.distinctPct) / 100)
      // Dictionary encoding when values repeat; otherwise plain with a length prefix.
      const str = i.distinctPct <= 50 ? log2(distinct) / 8 + (distinct * (i.strLen + 4)) / Math.max(1, i.rows) : i.strLen + 4
      const v = i.ints * 3 + i.floats * 8 + i.strings * str + i.timestamps * 3 + i.bools / 8
      return v * live + cols(i) * 0.125 * (i.nullPct > 0 ? 1 : 0) // definition levels
    }
  }
}

export type Row = { label: string; format: Format; codec: Codec; bytes: number; vsCsv: number; scannedPerQuery: number; monthly: number; splittable: boolean; columnar: boolean }

export function compare(i: Inputs): Row[] {
  const csv = rowBytes(i, 'csv') * i.rows
  const readShare = Math.min(1, i.colsRead / Math.max(1, cols(i)))
  return COMBOS.map((c) => {
    const kind = c.format === 'csv' || c.format === 'json' ? 'text' : c.format === 'avro' ? 'row' : 'columnar'
    const bytes = (rowBytes(i, c.format) * i.rows) / RATIO[kind][c.codec]
    const columnar = kind === 'columnar'
    // Row formats are read in full; columnar formats only read the columns a query needs.
    const scanned = bytes * (columnar ? readShare : 1) * (i.partitionPct / 100)
    return {
      label: c.label, format: c.format, codec: c.codec, bytes, vsCsv: csv / bytes,
      scannedPerQuery: scanned, monthly: (scanned / 1e12) * i.pricePerTb * i.queries,
      splittable: !(c.codec === 'gzip' && kind === 'text'), columnar,
    }
  })
}

export function advice(i: Inputs, rows: Row[]): string[] {
  const out: string[] = []
  const csv = rows[0], pq = rows.find((r) => r.format === 'parquet' && r.codec === 'snappy')!
  if (pq.monthly < csv.monthly * 0.5) out.push(`Parquet scans ${Math.round(csv.scannedPerQuery / pq.scannedPerQuery)}× less than CSV for these queries, cutting the monthly bill from ${money(csv.monthly)} to ${money(pq.monthly)}.`)
  if (i.partitionPct === 100) out.push('Every query reads every file. Partition by the column most queries filter on (usually a date) so engines skip whole folders.')
  if (i.colsRead / Math.max(1, cols(i)) > 0.7) out.push('Queries read most columns, so columnar formats save less on scanning; their compression still helps.')
  const files = pq.bytes / 256e6
  if (files > 1) out.push(`Aim for files of 128 MB–1 GB: about ${Math.max(1, Math.round(files))} Parquet files of 256 MB for this dataset. Thousands of tiny files slow every query.`)
  out.push('gzip-compressed CSV and JSON can’t be split, so one large file is read by one worker. Prefer several files, or a splittable format.')
  return out
}

export const money = (v: number) => (v >= 100 ? `$${Math.round(v).toLocaleString('en-GB')}` : `$${v.toFixed(2)}`)
export function bytes(v: number): string {
  const u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']
  let k = 0
  while (v >= 1000 && k < u.length - 1) { v /= 1000; k++ }
  return `${v >= 100 ? v.toFixed(0) : v.toFixed(1)} ${u[k]}`
}
