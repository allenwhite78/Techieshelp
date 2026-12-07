/**
 * Infer a schema from sample JSON, NDJSON or CSV, then write it as SQL DDL, Avro, Glue/Hive
 * (Parquet), JSON Schema, Pydantic and TypeScript.
 */
import { csvParse } from './Archi.model'

export type Kind = 'null' | 'boolean' | 'integer' | 'bigint' | 'decimal' | 'float' | 'string' | 'date' | 'timestamp' | 'uuid' | 'object' | 'array'
export type Field = {
  name: string
  kind: Kind
  nullable: boolean
  /** Seen in fewer records than there are records. */
  optional: boolean
  maxLen: number
  /** Digits before and after the point, for decimals. */
  precision: number
  scale: number
  unique: boolean
  samples: string[]
  fields?: Field[] // object
  items?: Field // array
  mixed?: Kind[] // kinds seen when they had to be widened
  count: number // records (or parent objects) the field appeared in
  objects: number // object values seen, for working out optional nested fields
}
export type Inferred = { fields: Field[]; records: number; format: 'json' | 'ndjson' | 'csv'; errors: string[] }

const DATE = /^\d{4}-\d{2}-\d{2}$/
const TS = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const INT = /^-?\d+$/
const DEC = /^-?\d+\.\d+$/
const INT32 = 2 ** 31

/** The kind of one value. Strings from CSV are typed by their content. */
export function kindOf(v: unknown, fromCsv = false): Kind {
  if (v === null || v === undefined || (fromCsv && v === '')) return 'null'
  if (typeof v === 'boolean') return 'boolean'
  if (typeof v === 'number') return Number.isInteger(v) ? (Math.abs(v) >= INT32 ? 'bigint' : 'integer') : 'float'
  if (Array.isArray(v)) return 'array'
  if (typeof v === 'object') return 'object'
  const s = String(v)
  if (fromCsv) {
    if (/^(true|false)$/i.test(s)) return 'boolean'
    if (INT.test(s) && !/^-?0\d/.test(s)) return Math.abs(Number(s)) >= INT32 ? 'bigint' : 'integer'
    if (DEC.test(s)) return 'decimal'
    if (/^-?\d+(\.\d+)?e[+-]?\d+$/i.test(s)) return 'float'
  }
  if (DATE.test(s)) return 'date'
  if (TS.test(s)) return 'timestamp'
  if (UUID.test(s)) return 'uuid'
  return 'string'
}

/** The narrowest kind that holds both. */
function widen(a: Kind, b: Kind): Kind {
  if (a === b) return a
  if (a === 'null') return b
  if (b === 'null') return a
  const nums: Kind[] = ['integer', 'bigint', 'decimal', 'float']
  if (nums.includes(a) && nums.includes(b)) return nums[Math.max(nums.indexOf(a), nums.indexOf(b))]
  if ((a === 'date' && b === 'timestamp') || (a === 'timestamp' && b === 'date')) return 'timestamp'
  return 'string'
}

function blank(name: string): Field { return { name, kind: 'null', nullable: false, optional: false, maxLen: 0, precision: 0, scale: 0, unique: true, samples: [], count: 0, objects: 0 } }

function merge(f: Field, v: unknown, fromCsv: boolean, seen: Set<string> | null) {
  f.count++
  const k = kindOf(v, fromCsv)
  if (k === 'null') { f.nullable = true; return }
  if (f.kind !== 'null' && f.kind !== k && widen(f.kind, k) === 'string' && f.kind !== 'string') f.mixed = [...new Set([...(f.mixed ?? [f.kind]), k])]
  f.kind = widen(f.kind, k)
  const s = typeof v === 'object' ? JSON.stringify(v) : String(v)
  f.maxLen = Math.max(f.maxLen, [...s].length)
  if (k === 'decimal' || k === 'float' || k === 'integer') {
    const [i = '', d = ''] = s.replace('-', '').split('.')
    f.precision = Math.max(f.precision - f.scale, i.length) + Math.max(f.scale, d.length)
    f.scale = Math.max(f.scale, d.length)
  }
  if (f.samples.length < 3 && !f.samples.includes(s)) f.samples.push(s.length > 40 ? `${s.slice(0, 40)}…` : s)
  if (seen) { if (seen.has(s)) f.unique = false; seen.add(s) }
  if (k === 'object') {
    f.fields ??= []
    f.objects++
    const obj = v as Record<string, unknown>
    for (const key of Object.keys(obj)) {
      let sub = f.fields.find((x) => x.name === key)
      if (!sub) { sub = blank(key); f.fields.push(sub) }
      merge(sub, obj[key], false, null)
    }
  }
  if (k === 'array') {
    f.items ??= blank('item')
    for (const x of v as unknown[]) merge(f.items, x, false, null)
  }
}

/** Nested fields missing from some objects are optional (and so nullable). */
function finish(f: Field) {
  for (const sub of f.fields ?? []) { if (sub.count < f.objects) { sub.optional = true; sub.nullable = true } finish(sub) }
  if (f.items) finish(f.items)
}

/** Parse JSON, NDJSON or CSV text into records (CSV values stay strings). */
export function readRecords(text: string): { records: Record<string, unknown>[]; format: Inferred['format']; fromCsv: boolean; errors: string[] } {
  const t = text.trim()
  const errors: string[] = []
  let records: Record<string, unknown>[] = []
  let format: Inferred['format'] = 'json'
  let fromCsv = false
  if (!t) return { records, format, fromCsv, errors }
  if (t.startsWith('[') || (t.startsWith('{') && !/}\s*\n\s*{/.test(t))) {
    try {
      const j = JSON.parse(t)
      const arr = Array.isArray(j) ? j : Array.isArray(Object.values(j).find(Array.isArray)) && Object.keys(j).length === 1 ? (Object.values(j)[0] as unknown[]) : [j]
      records = arr.filter((x) => x && typeof x === 'object' && !Array.isArray(x)) as Record<string, unknown>[]
      if (records.length < arr.length) errors.push(`${arr.length - records.length} items weren’t objects and were skipped`)
    } catch (e) { errors.push(`Invalid JSON: ${(e as Error).message}`) }
  } else if (t.startsWith('{')) {
    format = 'ndjson'
    t.split(/\r?\n/).forEach((line, i) => {
      if (!line.trim()) return
      try { records.push(JSON.parse(line)) } catch { errors.push(`Line ${i + 1} isn’t valid JSON`) }
    })
  } else {
    format = 'csv'; fromCsv = true
    const delim = (t.split('\n')[0].match(/\t/g)?.length ?? 0) > (t.split('\n')[0].match(/,/g)?.length ?? 0) ? '\t' : (t.split('\n')[0].match(/;/g)?.length ?? 0) > (t.split('\n')[0].match(/,/g)?.length ?? 0) ? ';' : ','
    const rows = csvParse(t, delim)
    const [head = [], ...body] = rows
    const names = head.map((h, i) => h.trim() || `column_${i + 1}`)
    records = body.filter((r) => r.some((c) => c !== '')).map((r) => Object.fromEntries(names.map((n, i) => [n, r[i] ?? ''])))
    body.forEach((r, i) => { if (r.length !== head.length && r.some((c) => c)) errors.push(`Row ${i + 2} has ${r.length} columns, the header has ${head.length}`) })
  }
  return { records, format, fromCsv, errors }
}

export function infer(text: string): Inferred {
  const { records, format, fromCsv, errors } = readRecords(text)
  if (!text.trim()) return { fields: [], records: 0, format, errors }
  const fields: Field[] = []
  const seen = new Map<string, Set<string>>()
  records.forEach((rec, ri) => {
    for (const [k, v] of Object.entries(rec)) {
      let f = fields.find((x) => x.name === k)
      if (!f) { f = blank(k); f.optional = ri > 0; fields.push(f); seen.set(k, new Set()) }
      merge(f, v, fromCsv, seen.get(k)!)
    }
    for (const f of fields) if (!(f.name in rec)) f.optional = true
  })
  for (const f of fields) { if (f.optional) f.nullable = true; if (records.length < 2) f.unique = false; finish(f) }
  return { fields, records: records.length, format, errors: errors.slice(0, 8) }
}

// ---------- Naming ----------

export type Opts = { table: string; snake: boolean; varcharSlack: number; dialect?: Dialect }
export const toSnake = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').toLowerCase() || 'col'
const col = (f: Field, o: Opts) => (o.snake ? toSnake(f.name) : f.name)
const pascal = (s: string) => toSnake(s).split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('') || 'Record'
const RESERVED = new Set(['user', 'order', 'group', 'select', 'from', 'where', 'table', 'date', 'time', 'timestamp', 'key', 'value', 'name', 'type', 'desc', 'index', 'default', 'check', 'column', 'limit', 'offset', 'primary', 'references', 'end', 'level', 'size', 'status', 'comment'])

// ---------- SQL ----------

export type Dialect = 'postgres' | 'sqlserver' | 'snowflake' | 'bigquery'
export const DIALECTS: Record<Dialect, string> = { postgres: 'PostgreSQL', sqlserver: 'SQL Server', snowflake: 'Snowflake', bigquery: 'BigQuery' }

const varchar = (f: Field, o: Opts) => Math.max(16, Math.ceil((f.maxLen * (1 + o.varcharSlack / 100)) / 16) * 16)
export function sqlType(f: Field, d: Dialect, o: Opts): string {
  const dec = `(${Math.min(38, Math.max(f.precision + 2, 10))}, ${Math.max(f.scale, 2)})`
  const m: Record<Dialect, Record<Kind, string>> = {
    postgres: { null: 'text', boolean: 'boolean', integer: 'integer', bigint: 'bigint', decimal: `numeric${dec}`, float: 'double precision', string: f.maxLen > 1000 ? 'text' : `varchar(${varchar(f, o)})`, date: 'date', timestamp: 'timestamptz', uuid: 'uuid', object: 'jsonb', array: 'jsonb' },
    sqlserver: { null: 'nvarchar(max)', boolean: 'bit', integer: 'int', bigint: 'bigint', decimal: `decimal${dec}`, float: 'float', string: f.maxLen > 4000 ? 'nvarchar(max)' : `nvarchar(${varchar(f, o)})`, date: 'date', timestamp: 'datetimeoffset', uuid: 'uniqueidentifier', object: 'nvarchar(max)', array: 'nvarchar(max)' },
    snowflake: { null: 'VARCHAR', boolean: 'BOOLEAN', integer: 'NUMBER(10,0)', bigint: 'NUMBER(19,0)', decimal: `NUMBER${dec.replace(' ', '')}`, float: 'FLOAT', string: `VARCHAR(${varchar(f, o)})`, date: 'DATE', timestamp: 'TIMESTAMP_TZ', uuid: 'VARCHAR(36)', object: 'OBJECT', array: 'ARRAY' },
    bigquery: { null: 'STRING', boolean: 'BOOL', integer: 'INT64', bigint: 'INT64', decimal: f.precision - f.scale > 29 || f.scale > 9 ? 'BIGNUMERIC' : 'NUMERIC', float: 'FLOAT64', string: 'STRING', date: 'DATE', timestamp: 'TIMESTAMP', uuid: 'STRING', object: '', array: '' },
  }
  if (d === 'bigquery' && f.kind === 'object') return `STRUCT<${(f.fields ?? []).map((x) => `${col(x, o)} ${sqlType(x, d, o)}`).join(', ')}>`
  if (d === 'bigquery' && f.kind === 'array') return `ARRAY<${f.items && f.items.kind !== 'null' && f.items.kind !== 'array' ? sqlType(f.items, d, o) : 'STRING'}>`
  return m[d][f.kind]
}

export function primaryKey(fields: Field[]): Field | undefined {
  return fields.find((f) => /^(id|.*_id|.*Id)$/.test(f.name) && f.unique && !f.nullable && ['integer', 'bigint', 'uuid', 'string'].includes(f.kind) && (f.name === 'id' || fields.indexOf(f) === 0))
}

export function ddl(inf: Inferred, d: Dialect, o: Opts): string {
  const q = (n: string) => (d === 'sqlserver' ? `[${n}]` : d === 'bigquery' ? `\`${n}\`` : RESERVED.has(n.toLowerCase()) || !/^[a-z_][a-z0-9_]*$/.test(n) ? `"${n}"` : n)
  const pk = primaryKey(inf.fields)
  const lines = inf.fields.map((f) => `  ${q(col(f, o))} ${sqlType(f, d, o)}${f.nullable || f.kind === 'null' ? '' : ' NOT NULL'}`)
  if (pk && d !== 'bigquery') lines.push(`  ${d === 'postgres' || d === 'snowflake' ? 'PRIMARY KEY' : `CONSTRAINT ${q(`pk_${toSnake(o.table)}`)} PRIMARY KEY`} (${q(col(pk, o))})`)
  const name = d === 'bigquery' ? `\`dataset.${toSnake(o.table)}\`` : d === 'sqlserver' ? `[dbo].[${toSnake(o.table)}]` : q(toSnake(o.table))
  const notes: string[] = []
  if (d === 'postgres' && inf.fields.some((f) => f.kind === 'object' || f.kind === 'array')) notes.push('-- Nested objects and arrays are stored as jsonb. Query them with ->, ->> and jsonb_path_query.')
  if (d === 'sqlserver' && inf.fields.some((f) => f.kind === 'object' || f.kind === 'array')) notes.push('-- Nested values are stored as JSON text. Add CHECK (ISJSON(col) = 1) and query with JSON_VALUE / OPENJSON.')
  if (d === 'snowflake' && pk) notes.push('-- Snowflake records but doesn’t enforce primary keys.')
  if (d === 'bigquery') notes.push('-- BigQuery has no primary keys or NOT NULL on nested fields; consider partitioning by a DATE or TIMESTAMP column.')
  return `${notes.join('\n')}${notes.length ? '\n' : ''}CREATE TABLE ${name} (\n${lines.join(',\n')}\n);\n`
}

// ---------- Avro ----------

function avroType(f: Field, o: Opts, ns: string): unknown {
  const base: Record<Kind, unknown> = {
    null: 'null', boolean: 'boolean', integer: 'int', bigint: 'long', float: 'double', string: 'string', uuid: { type: 'string', logicalType: 'uuid' },
    decimal: { type: 'bytes', logicalType: 'decimal', precision: Math.min(38, Math.max(f.precision + 2, 10)), scale: Math.max(f.scale, 2) },
    date: { type: 'int', logicalType: 'date' }, timestamp: { type: 'long', logicalType: 'timestamp-millis' },
    object: { type: 'record', name: pascal(f.name), namespace: ns, fields: (f.fields ?? []).map((x) => avroField(x, o, `${ns}.${toSnake(f.name)}`)) },
    array: { type: 'array', items: f.items && f.items.kind !== 'null' ? avroType(f.items, o, ns) : 'string' },
  }
  return base[f.kind]
}
function avroField(f: Field, o: Opts, ns: string) {
  const t = avroType(f, o, ns)
  return f.nullable && f.kind !== 'null' ? { name: col(f, o), type: ['null', t], default: null } : { name: col(f, o), type: t }
}
export function avro(inf: Inferred, o: Opts): string {
  return JSON.stringify({ type: 'record', name: pascal(o.table), namespace: 'com.example', fields: inf.fields.map((f) => avroField(f, o, 'com.example')) }, null, 2) + '\n'
}

// ---------- Glue / Hive (Parquet) ----------

export function hiveType(f: Field, o: Opts): string {
  const m: Record<Kind, string> = { null: 'string', boolean: 'boolean', integer: 'int', bigint: 'bigint', decimal: `decimal(${Math.min(38, Math.max(f.precision + 2, 10))},${Math.max(f.scale, 2)})`, float: 'double', string: 'string', date: 'date', timestamp: 'timestamp', uuid: 'string', object: '', array: '' }
  if (f.kind === 'object') return `struct<${(f.fields ?? []).map((x) => `${col(x, o)}:${hiveType(x, o)}`).join(',')}>`
  if (f.kind === 'array') return `array<${f.items && f.items.kind !== 'null' ? hiveType(f.items, o) : 'string'}>`
  return m[f.kind]
}
export function glue(inf: Inferred, o: Opts): string {
  const t = toSnake(o.table)
  const cols = inf.fields.map((f) => `  \`${col(f, o)}\` ${hiveType(f, o)}`).join(',\n')
  const json = JSON.stringify({ Name: t, StorageDescriptor: { Columns: inf.fields.map((f) => ({ Name: toSnake(f.name), Type: hiveType(f, { ...o, snake: true }) })), Location: `s3://example-bucket/${t}/`, InputFormat: 'org.apache.hadoop.hive.ql.io.parquet.MapredParquetInputFormat', OutputFormat: 'org.apache.hadoop.hive.ql.io.parquet.MapredParquetOutputFormat', SerdeInfo: { SerializationLibrary: 'org.apache.hadoop.hive.ql.io.parquet.serde.ParquetHiveSerDe' } }, TableType: 'EXTERNAL_TABLE', Parameters: { classification: 'parquet' } }, null, 2)
  return `-- Athena / Glue (Hive DDL) for Parquet files\nCREATE EXTERNAL TABLE \`${t}\` (\n${cols}\n)\nSTORED AS PARQUET\nLOCATION 's3://example-bucket/${t}/';\n\n-- Glue TableInput (aws glue create-table --database-name analytics --table-input file://table.json)\n${json}\n`
}

// ---------- JSON Schema, Pydantic, TypeScript ----------

function jsType(f: Field, o: Opts): Record<string, unknown> {
  const m: Record<Kind, Record<string, unknown>> = {
    null: {}, boolean: { type: 'boolean' }, integer: { type: 'integer' }, bigint: { type: 'integer' }, decimal: { type: 'number' }, float: { type: 'number' },
    string: { type: 'string', maxLength: varchar(f, o) }, date: { type: 'string', format: 'date' }, timestamp: { type: 'string', format: 'date-time' }, uuid: { type: 'string', format: 'uuid' },
    object: { type: 'object', properties: Object.fromEntries((f.fields ?? []).map((x) => [x.name, jsField(x, o)])), required: (f.fields ?? []).filter((x) => !x.optional).map((x) => x.name), additionalProperties: false },
    array: { type: 'array', items: f.items ? jsField(f.items, o) : {} },
  }
  return m[f.kind]
}
function jsField(f: Field, o: Opts): Record<string, unknown> {
  const t = jsType(f, o)
  return f.nullable && t.type ? { ...t, type: [t.type, 'null'] } : t
}
export function jsonSchema(inf: Inferred, o: Opts): string {
  return JSON.stringify({ $schema: 'https://json-schema.org/draft/2020-12/schema', title: pascal(o.table), type: 'object', properties: Object.fromEntries(inf.fields.map((f) => [f.name, jsField(f, o)])), required: inf.fields.filter((f) => !f.optional).map((f) => f.name), additionalProperties: false }, null, 2) + '\n'
}

export function pydantic(inf: Inferred, o: Opts): string {
  const classes: string[] = []
  const imports = new Set<string>(['from pydantic import BaseModel'])
  const ty = (f: Field, owner: string): string => {
    const m: Record<Kind, string> = { null: 'None', boolean: 'bool', integer: 'int', bigint: 'int', decimal: 'Decimal', float: 'float', string: 'str', date: 'date', timestamp: 'datetime', uuid: 'UUID', object: '', array: '' }
    if (f.kind === 'decimal') imports.add('from decimal import Decimal')
    if (f.kind === 'date' || f.kind === 'timestamp') imports.add('from datetime import date, datetime')
    if (f.kind === 'uuid') imports.add('from uuid import UUID')
    if (f.kind === 'object') { const n = pascal(`${owner}_${f.name}`); cls(n, f.fields ?? []); return n }
    if (f.kind === 'array') return `list[${f.items && f.items.kind !== 'null' ? ty({ ...f.items, name: f.name }, owner) : 'str'}]`
    return m[f.kind]
  }
  const cls = (name: string, fields: Field[]) => {
    const body = fields.map((f) => {
      const py = toSnake(f.name)
      const t = ty(f, name)
      const alias = py !== f.name ? ` = Field(${f.nullable ? 'None, ' : ''}alias="${f.name}")` : f.nullable ? ' = None' : ''
      if (alias.includes('Field(')) imports.add('from pydantic import Field')
      return `    ${/^\d/.test(py) ? `f_${py}` : py}: ${f.nullable && t !== 'None' ? `${t} | None` : t}${alias}`
    })
    classes.push(`class ${name}(BaseModel):\n${body.join('\n') || '    pass'}\n`)
  }
  cls(pascal(o.table), inf.fields)
  return `${[...imports].sort().join('\n')}\n\n\n${classes.join('\n\n')}`
}

export function typescript(inf: Inferred, o: Opts): string {
  const out: string[] = []
  const ty = (f: Field, owner: string): string => {
    const m: Record<Kind, string> = { null: 'null', boolean: 'boolean', integer: 'number', bigint: 'number', decimal: 'number', float: 'number', string: 'string', date: 'string', timestamp: 'string', uuid: 'string', object: '', array: '' }
    if (f.kind === 'object') { const n = pascal(`${owner}_${f.name}`); iface(n, f.fields ?? []); return n }
    if (f.kind === 'array') { const t = f.items && f.items.kind !== 'null' ? ty({ ...f.items, name: `${f.name}_item` }, owner) : 'unknown'; return /[|&]/.test(t) ? `(${t})[]` : `${t}[]` }
    return m[f.kind]
  }
  const iface = (name: string, fields: Field[]) => {
    const body = fields.map((f) => `  ${/^[A-Za-z_$][\w$]*$/.test(f.name) ? f.name : JSON.stringify(f.name)}${f.optional ? '?' : ''}: ${ty(f, name)}${f.nullable && !f.optional && f.kind !== 'null' ? ' | null' : ''}${f.kind === 'date' ? ' // ISO date' : f.kind === 'timestamp' ? ' // ISO date-time' : f.kind === 'decimal' ? ' // decimal: consider a string to keep precision' : ''}`)
    out.push(`export interface ${name} {\n${body.join('\n')}\n}\n`)
  }
  iface(pascal(o.table), inf.fields)
  return out.reverse().join('\n')
}

export const SAMPLE = `[
  { "orderId": "6f1c2a9e-3b4d-4c5e-8f60-71829304a5b6", "customerId": 10234, "orderDate": "2026-11-28", "placedAt": "2026-11-28T09:14:22Z", "channel": "web", "total": 84.97, "currency": "GBP", "giftWrap": false, "store": null,
    "shipping": { "method": "next-day", "postcode": "SR1 3AA", "cost": 4.99 },
    "lines": [ { "sku": "CT-1001", "qty": 2, "price": 19.99 }, { "sku": "CT-2040", "qty": 1, "price": 45.00 } ] },
  { "orderId": "0a9b8c7d-6e5f-4a3b-9c2d-1e0f9a8b7c6d", "customerId": 4410987, "orderDate": "2026-11-28", "placedAt": "2026-11-28T10:02:05Z", "channel": "store", "total": 12.5, "currency": "GBP", "giftWrap": true, "store": "Contoso Sunderland",
    "lines": [ { "sku": "CT-0007", "qty": 1, "price": 12.50 } ], "promoCode": "WINTER10" }
]`
