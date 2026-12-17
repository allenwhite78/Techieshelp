/**
 * Parquet → CSV text, in JavaScript (hyparquet, MIT), because DuckDB's own Parquet reader is an extension it would
 * have to download. Maps and structs (CUR 2.0's product and tags) become JSON text, dates ISO strings.
 */
import { parquetReadObjects } from 'hyparquet'
import { compressors } from 'hyparquet-compressors'

export const isParquet = (b: Uint8Array) => b.length > 8 && b[0] === 0x50 && b[1] === 0x41 && b[2] === 0x52 && b[3] === 0x31

const cell = (v: unknown): string => {
  if (v === null || v === undefined) return ''
  if (v instanceof Date) return v.toISOString().replace('.000Z', 'Z')
  if (typeof v === 'bigint') return v.toString()
  if (typeof v === 'object') return JSON.stringify(v, (_k, x) => (typeof x === 'bigint' ? x.toString() : x instanceof Map ? Object.fromEntries(x) : x))
  return String(v)
}
const quote = (s: string) => (/[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)

export async function parquetObjects(bytes: Uint8Array): Promise<Record<string, unknown>[]> {
  const file = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
  return (await parquetReadObjects({ file, compressors })) as Record<string, unknown>[]
}

export async function parquetToCsv(bytes: Uint8Array, rows?: Record<string, unknown>[]): Promise<Uint8Array> {
  rows ??= await parquetObjects(bytes)
  const cols = rows.length ? Object.keys(rows[0]!) : []
  const lines = [cols.map(quote).join(',')]
  for (const r of rows) lines.push(cols.map((c) => quote(cell(r[c]))).join(','))
  return new TextEncoder().encode(lines.join('\n') + '\n')
}
