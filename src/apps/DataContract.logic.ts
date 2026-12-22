// Data contract generator: one form → an Open Data Contract Standard (ODCS v3.2.0 or v3.0.2) YAML contract,
// a readable Markdown version, SQL quality checks and dbt tests.
import type { Source } from './kit/sources'
import { infer, toSnake, type Field as InfField } from './SchemaConvert.logic'
/** Standards the tool implements, for the About panel. */
export const STANDARDS = ['ODCS v3.2.0', 'ODCS v3.0.2']

export const LAST_CHECKED = 'December 2026'

/** The standard the YAML follows (checked December 2026: output validates against both versions' JSON Schemas). */
export const SOURCES: Source[] = [
  { label: 'Open Data Contract Standard (Bitol, LF AI & Data)', url: 'https://bitol-io.github.io/open-data-contract-standard/latest/home' },
  { label: 'ODCS changelog', url: 'https://github.com/bitol-io/open-data-contract-standard/blob/main/CHANGELOG.md' },
  { label: 'ODCS v3.2.0 JSON Schema', url: 'https://github.com/bitol-io/open-data-contract-standard/blob/main/schema/odcs-json-schema-v3.2.0.json' },
  { label: 'ODCS v3.0.2 JSON Schema', url: 'https://github.com/bitol-io/open-data-contract-standard/blob/main/schema/odcs-json-schema-v3.0.2.json' },
]

export const TYPES = ['string', 'integer', 'decimal', 'number', 'boolean', 'date', 'timestamp', 'uuid', 'object', 'array'] as const
export type ColType = (typeof TYPES)[number]
export const CLASSES = ['public', 'internal', 'confidential', 'restricted'] as const
export type Cls = (typeof CLASSES)[number]

export type Column = { name: string; type: ColType; required: boolean; unique: boolean; pk: boolean; classification: Cls; pii: boolean; description: string; example: string; allowed: string }
export type Rule = { kind: 'rowcount' | 'nulls' | 'unique' | 'allowed' | 'range' | 'fresh' | 'sql'; column: string; value: string; severity: 'error' | 'warning'; description: string }

export type Spec = {
  name: string; id: string; version: string; status: 'draft' | 'active' | 'deprecated'; domain: string; product: string
  purpose: string; usage: string; limitations: string; owner: string; ownerEmail: string; steward: string; support: string
  server: 'postgres' | 'snowflake' | 'bigquery' | 'databricks' | 's3' | 'sqlserver' | 'redshift'; location: string; table: string
  freshnessHours: number; schedule: string; retentionDays: number; availability: string
  columns: Column[]; rules: Rule[]; consumers: string
}

export const EMPTY: Spec = { name: '', id: '', version: '1.0.0', status: 'draft', domain: '', product: '', purpose: '', usage: '', limitations: '', owner: '', ownerEmail: '', steward: '', support: '', server: 'postgres', location: '', table: '', freshnessHours: 24, schedule: '', retentionDays: 0, availability: '99.5', columns: [], rules: [], consumers: '' }

const col = (name: string, type: ColType, p: Partial<Column> = {}): Column => ({ name, type, required: false, unique: false, pk: false, classification: 'internal', pii: false, description: '', example: '', allowed: '', ...p })
export const SAMPLE: Spec = {
  name: 'Store orders', id: 'contoso-retail-store-orders', version: '1.2.0', status: 'active', domain: 'Retail', product: 'Sales analytics',
  purpose: 'One row per order placed in Contoso stores or online, used for daily sales reporting and demand forecasting.',
  usage: 'Join to the customers and products contracts on their IDs. Use order_ts for time-based analysis; amounts are in GBP including VAT.',
  limitations: 'Cancelled orders are kept with status = cancelled. Data before April 2024 is migrated and has no channel.',
  owner: 'Retail Data Team', ownerEmail: 'retail-data@contoso.example.com', steward: 'Sales Operations', support: 'Teams: #retail-data',
  server: 'snowflake', location: 'ANALYTICS.SALES', table: 'store_orders', freshnessHours: 6, schedule: 'Hourly from 06:00 to 22:00 UK time', retentionDays: 2555, availability: '99.5',
  columns: [
    col('order_id', 'uuid', { required: true, unique: true, pk: true, description: 'Unique order identifier', example: '3f2b8a1e-7c4d-4e5f-9a0b-1c2d3e4f5a6b' }),
    col('customer_id', 'string', { required: true, classification: 'confidential', pii: true, description: 'Customer identifier; join to the customers contract', example: 'C-0042117' }),
    col('store_code', 'string', { required: true, description: 'Store, or WEB for online', example: 'SUN01' }),
    col('channel', 'string', { description: 'How the order was placed', example: 'web', allowed: 'store, web, app, phone' }),
    col('status', 'string', { required: true, description: 'Order status', example: 'completed', allowed: 'placed, completed, cancelled, refunded' }),
    col('order_ts', 'timestamp', { required: true, description: 'When the order was placed, UTC', example: '2026-11-18T09:14:00Z' }),
    col('total_gbp', 'decimal', { required: true, description: 'Order total in GBP including VAT', example: '42.50' }),
    col('items', 'integer', { required: true, description: 'Number of items', example: '3' }),
  ],
  rules: [
    { kind: 'rowcount', column: '', value: '1000', severity: 'error', description: 'At least 1,000 orders a day' },
    { kind: 'unique', column: 'order_id', value: '', severity: 'error', description: '' },
    { kind: 'nulls', column: 'customer_id', value: '0', severity: 'error', description: '' },
    { kind: 'allowed', column: 'status', value: '', severity: 'error', description: '' },
    { kind: 'range', column: 'total_gbp', value: '0..100000', severity: 'warning', description: 'Totals over £100,000 are unexpected' },
    { kind: 'fresh', column: 'order_ts', value: '6', severity: 'error', description: '' },
  ],
  consumers: 'Finance daily sales dashboard\nDemand forecasting model\nStore operations weekly report',
}

const PII_NAME = /(^|_)(email|e_mail|phone|mobile|tel|first_?name|last_?name|surname|full_?name|name|address|addr|postcode|post_code|zip|dob|date_of_birth|birth|ni_?number|nino|ssn|passport|ip_?address|ip|iban|card|sort_code|account_number|customer_id|user_id|person)(_|$)/i

export function guessPii(name: string) { return PII_NAME.test(toSnake(name)) }

function fromKind(f: InfField): ColType {
  switch (f.kind) {
    case 'integer': case 'bigint': return 'integer'
    case 'decimal': return 'decimal'
    case 'float': return 'number'
    case 'boolean': return 'boolean'
    case 'date': return 'date'
    case 'timestamp': return 'timestamp'
    case 'uuid': return 'uuid'
    case 'object': return 'object'
    case 'array': return 'array'
    default: return 'string'
  }
}

/** Columns from sample JSON/CSV (via the schema converter) or a CREATE TABLE statement. */
export function importColumns(text: string): { columns: Column[]; error?: string } {
  const t = text.trim()
  if (!t) return { columns: [], error: 'Nothing to import' }
  if (/^\s*create\s+(?:or\s+replace\s+)?table/i.test(t)) {
    const body = t.slice(t.indexOf('(') + 1, t.lastIndexOf(')'))
    const parts: string[] = []
    let depth = 0, cur = ''
    for (const ch of body) {
      if (ch === '(') depth++
      if (ch === ')') depth--
      if (ch === ',' && depth === 0) { parts.push(cur); cur = '' } else cur += ch
    }
    if (cur.trim()) parts.push(cur)
    const pkLine = parts.find((p) => /^\s*primary\s+key/i.test(p))
    const pkCols = pkLine ? (pkLine.match(/\(([^)]*)\)/)?.[1] ?? '').split(',').map((x) => x.trim().replace(/["`[\]]/g, '').toLowerCase()) : []
    const columns = parts.filter((p) => !/^\s*(primary|constraint|unique|foreign|key|index|check)\b/i.test(p)).map((p) => {
      const m = p.trim().match(/^["`[]?([A-Za-z_][\w$]*)["`\]]?\s+([A-Za-z_][\w ]*?(?:\([^)]*\))?)(?:\s|$)(.*)$/s)
      if (!m) return null
      const [, name, rawType, rest] = m
      const ty = rawType.toLowerCase()
      const type: ColType = /uuid|uniqueidentifier/.test(ty) ? 'uuid' : /bigint|int|serial/.test(ty) ? 'integer' : /numeric|decimal|money|number\(\d+,\s*[1-9]/.test(ty) ? 'decimal' : /float|double|real/.test(ty) ? 'number' : /bool|bit/.test(ty) ? 'boolean' : /timestamp|datetime/.test(ty) ? 'timestamp' : /^date/.test(ty) ? 'date' : /json|variant|struct|object/.test(ty) ? 'object' : /array/.test(ty) ? 'array' : 'string'
      const pk = /primary\s+key/i.test(rest) || pkCols.includes(name.toLowerCase())
      return col(name, type, { required: pk || /not\s+null/i.test(rest), unique: pk || /\bunique\b/i.test(rest), pk, pii: guessPii(name), classification: guessPii(name) ? 'confidential' : 'internal' })
    }).filter((c): c is Column => !!c)
    return columns.length ? { columns } : { columns: [], error: 'No columns found in the CREATE TABLE statement' }
  }
  const inf = infer(t)
  if (inf.errors.length && !inf.fields.length) return { columns: [], error: inf.errors[0] }
  const columns = inf.fields.map((f, i) => {
    const pk = i === 0 && /(^id$|_id$|Id$)/.test(f.name) && f.unique && !f.nullable
    const pii = guessPii(f.name)
    // A contract is shared widely, so a value from a column that looks personal is never copied into it. Only the key
    // is promised to be unique: other columns can look unique in a small sample by chance.
    return col(f.name, fromKind(f), { required: !f.nullable && !f.optional, unique: pk, pk, pii, classification: pii ? 'confidential' : 'internal', example: pii ? '' : (f.samples[0] ?? '') })
  })
  return { columns }
}

export function checks(s: Spec): { level: 'warn' | 'info' | 'ok'; text: string }[] {
  const out: { level: 'warn' | 'info' | 'ok'; text: string }[] = []
  if (!s.owner || !s.ownerEmail) out.push({ level: 'warn', text: 'No owner or owner contact. A contract nobody owns can’t be kept.' })
  if (!s.columns.length) out.push({ level: 'warn', text: 'No columns yet. Import a sample or a CREATE TABLE statement, or add them by hand.' })
  if (s.columns.length && !s.columns.some((c) => c.pk)) out.push({ level: 'warn', text: 'No primary key. Consumers need a key to deduplicate and join reliably.' })
  const pii = s.columns.filter((c) => c.pii && (c.classification === 'public' || c.classification === 'internal'))
  if (pii.length) out.push({ level: 'warn', text: `${pii.map((c) => c.name).join(', ')} hold${pii.length === 1 ? 's' : ''} personal data but ${pii.length === 1 ? 'is' : 'are'} classified ${pii[0].classification}. Personal data is usually Confidential or above.` })
  const undocumented = s.columns.filter((c) => !c.description)
  if (undocumented.length) out.push({ level: 'info', text: `${undocumented.length} column${undocumented.length === 1 ? ' has' : 's have'} no description.` })
  if (!s.rules.some((r) => r.kind === 'fresh') && s.freshnessHours > 0) out.push({ level: 'info', text: `The SLA promises data no older than ${s.freshnessHours} hours, but there’s no freshness check to prove it.` })
  for (const r of s.rules) if (r.column && !s.columns.some((c) => c.name === r.column)) out.push({ level: 'warn', text: `A ${r.kind} rule refers to “${r.column}”, which isn’t a column.` })
  const pk = s.columns.find((c) => c.pk)
  if (pk && !s.rules.some((r) => r.kind === 'unique' && r.column === pk.name)) out.push({ level: 'info', text: `Add a uniqueness check on ${pk.name}: keys are the promise consumers rely on most.` })
  if (s.columns.some((c) => c.pii) && !s.retentionDays) out.push({ level: 'info', text: 'Personal data with no retention period. UK GDPR expects you to keep it no longer than necessary.' })
  if (!out.some((o) => o.level === 'warn')) out.push({ level: 'ok', text: 'The contract covers ownership, schema, quality and service levels.' })
  return out
}

const q = (v: string) => (v !== '' && /^[\w.@/-]+$/.test(v) && !/^(true|false|null|yes|no|on|off|~|-?\d[\d.e+-]*)$/i.test(v) ? v : JSON.stringify(v))
/** Versions offered: the current one, and the last one before the team block and data types changed. */
export const ODCS_VERSIONS = ['v3.2.0', 'v3.0.2'] as const
export type OdcsVersion = (typeof ODCS_VERSIONS)[number]
const logical = (t: ColType, v: OdcsVersion) => (t === 'timestamp' ? (v === 'v3.0.2' ? 'date' : 'timestamp') : t === 'decimal' ? 'number' : t === 'uuid' ? 'string' : t)
const PHYSICAL: Record<Spec['server'], Record<ColType, string>> = {
  postgres: { string: 'text', integer: 'bigint', decimal: 'numeric(18,2)', number: 'double precision', boolean: 'boolean', date: 'date', timestamp: 'timestamptz', uuid: 'uuid', object: 'jsonb', array: 'jsonb' },
  sqlserver: { string: 'nvarchar(255)', integer: 'bigint', decimal: 'decimal(18,2)', number: 'float', boolean: 'bit', date: 'date', timestamp: 'datetime2', uuid: 'uniqueidentifier', object: 'nvarchar(max)', array: 'nvarchar(max)' },
  snowflake: { string: 'VARCHAR', integer: 'NUMBER(38,0)', decimal: 'NUMBER(18,2)', number: 'FLOAT', boolean: 'BOOLEAN', date: 'DATE', timestamp: 'TIMESTAMP_TZ', uuid: 'VARCHAR(36)', object: 'OBJECT', array: 'ARRAY' },
  bigquery: { string: 'STRING', integer: 'INT64', decimal: 'NUMERIC', number: 'FLOAT64', boolean: 'BOOL', date: 'DATE', timestamp: 'TIMESTAMP', uuid: 'STRING', object: 'JSON', array: 'ARRAY' },
  databricks: { string: 'STRING', integer: 'BIGINT', decimal: 'DECIMAL(18,2)', number: 'DOUBLE', boolean: 'BOOLEAN', date: 'DATE', timestamp: 'TIMESTAMP', uuid: 'STRING', object: 'STRUCT', array: 'ARRAY' },
  redshift: { string: 'VARCHAR(256)', integer: 'BIGINT', decimal: 'DECIMAL(18,2)', number: 'DOUBLE PRECISION', boolean: 'BOOLEAN', date: 'DATE', timestamp: 'TIMESTAMPTZ', uuid: 'VARCHAR(36)', object: 'SUPER', array: 'SUPER' },
  s3: { string: 'string', integer: 'int64', decimal: 'decimal(18,2)', number: 'double', boolean: 'boolean', date: 'date', timestamp: 'timestamp', uuid: 'string', object: 'struct', array: 'list' },
}
const allowedList = (c?: Column) => (c?.allowed ?? '').split(',').map((x) => x.trim()).filter(Boolean)
const tableRef = (s: Spec) => [s.location, s.table || toSnake(s.name || 'dataset')].filter(Boolean).join('.')

export function ruleSql(s: Spec, r: Rule): { sql: string; mustBe: string; dimension: string } {
  const t = tableRef(s)
  const c = r.column
  switch (r.kind) {
    case 'rowcount': return { sql: s.server === 'bigquery' || s.server === 'databricks' ? `SELECT COUNT(*) FROM ${t} WHERE DATE(${s.columns.find((x) => x.type === 'timestamp' || x.type === 'date')?.name ?? 'loaded_at'}) = CURRENT_DATE()` : `SELECT COUNT(*) FROM ${t} WHERE CAST(${s.columns.find((x) => x.type === 'timestamp' || x.type === 'date')?.name ?? 'loaded_at'} AS DATE) = CURRENT_DATE`, mustBe: `mustBeGreaterOrEqualTo: ${Number(r.value) || 1}`, dimension: 'completeness' }
    case 'nulls': return { sql: `SELECT COUNT(*) FROM ${t} WHERE ${c} IS NULL`, mustBe: `mustBeLessOrEqualTo: ${Number(r.value) || 0}`, dimension: 'completeness' }
    case 'unique': return { sql: `SELECT COUNT(*) FROM (SELECT ${c} FROM ${t} GROUP BY ${c} HAVING COUNT(*) > 1) d`, mustBe: 'mustBe: 0', dimension: 'uniqueness' }
    case 'allowed': {
      const vals = (r.value ? r.value.split(',').map((x) => x.trim()) : allowedList(s.columns.find((x) => x.name === c))).filter(Boolean)
      return { sql: `SELECT COUNT(*) FROM ${t} WHERE ${c} NOT IN (${vals.map((v) => `'${v.replace(/'/g, "''")}'`).join(', ') || "''"})`, mustBe: 'mustBe: 0', dimension: 'conformity' }
    }
    case 'range': {
      const [lo, hi] = r.value.split('..').map((x) => x.trim())
      const cond = [lo !== '' && lo !== undefined ? `${c} < ${lo}` : '', hi !== '' && hi !== undefined ? `${c} > ${hi}` : ''].filter(Boolean).join(' OR ') || 'FALSE'
      return { sql: `SELECT COUNT(*) FROM ${t} WHERE ${cond}`, mustBe: 'mustBe: 0', dimension: 'accuracy' }
    }
    case 'fresh': {
      const h = Number(r.value) || s.freshnessHours || 24
      const age = s.server === 'bigquery' ? `TIMESTAMP_DIFF(CURRENT_TIMESTAMP(), MAX(${c}), HOUR)` : s.server === 'sqlserver' ? `DATEDIFF(hour, MAX(${c}), SYSUTCDATETIME())` : s.server === 'snowflake' || s.server === 'redshift' ? `DATEDIFF('hour', MAX(${c}), CURRENT_TIMESTAMP())` : s.server === 'databricks' ? `TIMESTAMPDIFF(HOUR, MAX(${c}), CURRENT_TIMESTAMP())` : `EXTRACT(EPOCH FROM (NOW() - MAX(${c}))) / 3600`
      return { sql: `SELECT ${age} FROM ${t}`, mustBe: `mustBeLessOrEqualTo: ${h}`, dimension: 'timeliness' }
    }
    default: return { sql: r.value || 'SELECT 0', mustBe: 'mustBe: 0', dimension: 'accuracy' }
  }
}

const ruleLabel = (r: Rule) => r.description || ({ rowcount: `At least ${r.value || 1} new rows a day`, nulls: `${r.column} has no more than ${r.value || 0} nulls`, unique: `${r.column} is unique`, allowed: `${r.column} only holds allowed values`, range: `${r.column} is within ${r.value}`, fresh: `Newest ${r.column} is no more than ${r.value || 0} hours old`, sql: 'Custom check' } as const)[r.kind]

/** Placeholder connection details, all on reserved example domains, for the user to replace. */
const PLACEHOLDER = { host: 'db.example.com', account: 'example-account', project: 'example-project', catalog: 'main' }
const PORTS: Partial<Record<Spec['server'], number>> = { postgres: 5432, sqlserver: 1433 }

/**
 * The server block's fields, with every field ODCS requires for that server type.
 * The location box holds "database.schema" (or "project.dataset" for BigQuery, a path for S3).
 */
export function serverLines(s: Spec): string[] {
  const loc = s.location.trim()
  if (s.server === 's3') return [`    location: ${q(loc || 's3://example-bucket/path/')}`]
  const dot = loc.indexOf('.')
  const first = dot > 0 ? loc.slice(0, dot) : ''
  const second = dot > 0 ? loc.slice(dot + 1) : loc
  const L: string[] = []
  const add = (k: string, v: string | number) => L.push(`    ${k}: ${typeof v === 'number' ? v : q(v)}`)
  switch (s.server) {
    case 'bigquery':
      add('project', first || PLACEHOLDER.project); add('dataset', second || 'example_dataset'); break
    case 'databricks':
      add('catalog', first || PLACEHOLDER.catalog); add('schema', second || 'default'); break
    case 'snowflake':
      add('account', PLACEHOLDER.account); add('database', first || 'EXAMPLE_DB'); add('schema', second || 'PUBLIC'); break
    case 'redshift':
      add('database', first || 'example_db'); add('schema', second || 'public'); break
    default: // postgres, sqlserver
      add('host', PLACEHOLDER.host); add('port', PORTS[s.server] ?? 5432); add('database', first || 'example_db'); add('schema', second || (s.server === 'sqlserver' ? 'dbo' : 'public'))
  }
  return L
}

/** Allowed values as an ODCS `enum` (v3.2.0), keeping numbers as numbers for numeric columns. */
function enumLines(c: Column): string[] {
  const vals = [...new Set(allowedList(c))]
  if (!vals.length || c.type === 'object' || c.type === 'array') return []
  const numeric = (c.type === 'integer' || c.type === 'decimal' || c.type === 'number') && vals.every((v) => /^-?\d+(\.\d+)?$/.test(v))
  return ['        enum:', ...vals.map((v) => `          - value: ${numeric ? v : q(v)}`)]
}

export function yaml(s: Spec, created: string = new Date().toISOString().replace(/\.\d+Z$/, 'Z'), std: OdcsVersion = 'v3.2.0'): string {
  const current = std !== 'v3.0.2'
  const L: string[] = []
  const id = s.id || toSnake(s.name || 'dataset').replace(/_/g, '-')
  L.push(`apiVersion: ${std}`, 'kind: DataContract', `id: ${q(id)}`, `name: ${q(s.name || 'Dataset')}`, `version: ${q(s.version || '1.0.0')}`, `status: ${s.status}`)
  if (s.domain) L.push(`domain: ${q(s.domain)}`)
  if (s.product) L.push(`dataProduct: ${q(s.product)}`)
  L.push('description:')
  L.push(`  purpose: ${q(s.purpose || '')}`)
  if (s.usage) L.push(`  usage: ${q(s.usage)}`)
  if (s.limitations) L.push(`  limitations: ${q(s.limitations)}`)
  L.push('servers:', '  - server: production', `    type: ${s.server}`, ...serverLines(s))
  L.push('schema:', `  - name: ${q(toSnake(s.table || s.name || 'dataset'))}`, `    physicalName: ${q(s.table || toSnake(s.name || 'dataset'))}`, '    logicalType: object', `    physicalType: ${s.server === 's3' ? 'file' : 'table'}`)
  if (s.purpose) L.push(`    description: ${q(s.purpose)}`)
  L.push(s.columns.length ? '    properties:' : '    properties: []')
  s.columns.forEach((c) => {
    L.push(`      - name: ${q(c.name)}`, `        logicalType: ${logical(c.type, std)}`, `        physicalType: ${q(PHYSICAL[s.server][c.type])}`)
    if (c.description) L.push(`        description: ${q(c.description)}`)
    if (c.required) L.push('        required: true')
    if (c.unique) L.push('        unique: true')
    if (c.pk) L.push('        primaryKey: true', `        primaryKeyPosition: ${s.columns.filter((x) => x.pk).indexOf(c) + 1}`)
    L.push(`        classification: ${c.classification}`)
    if (c.pii) L.push('        tags: [pii]')
    if (current) L.push(...enumLines(c))
    if (c.example) L.push('        examples:', `          - ${q(c.example)}`)
    const colRules = s.rules.filter((r) => r.column === c.name)
    if (colRules.length) {
      L.push('        quality:')
      for (const r of colRules) {
        const x = ruleSql(s, r)
        L.push(`          - type: sql`, `            description: ${q(ruleLabel(r))}`, `            dimension: ${x.dimension}`, `            query: ${q(x.sql)}`, `            ${x.mustBe}`, `            severity: ${r.severity}`)
      }
    }
  })
  const tableRules = s.rules.filter((r) => !r.column)
  if (tableRules.length) {
    L.push('    quality:')
    for (const r of tableRules) {
      const x = ruleSql(s, r)
      L.push(`      - type: sql`, `        description: ${q(ruleLabel(r))}`, `        dimension: ${x.dimension}`, `        query: ${q(x.sql)}`, `        ${x.mustBe}`, `        severity: ${r.severity}`)
    }
  }
  L.push('slaProperties:')
  if (s.freshnessHours) L.push('  - property: latency', `    value: ${s.freshnessHours}`, '    unit: h')
  if (s.schedule) L.push('  - property: frequency', `    value: ${q(s.schedule)}`)
  if (s.retentionDays) L.push('  - property: retention', `    value: ${s.retentionDays}`, '    unit: d')
  if (s.availability) L.push('  - property: generalAvailability', `    value: ${q(s.availability + '%')}`)
  // Every team member needs a username. The steward's isn't asked for, so it's made from their name.
  const members = [
    { username: s.ownerEmail || 'owner@example.com', name: s.owner || 'Owner', role: 'owner' },
    ...(s.steward ? [{ username: toSnake(s.steward).replace(/_/g, '.') || 'steward', name: s.steward, role: 'data steward' }] : []),
  ]
  const pad = current ? '    ' : '  '
  L.push('team:')
  if (current) L.push(`  name: ${q(s.owner || 'Owner')}`, '  members:')
  for (const m of members) L.push(`${pad}- username: ${q(m.username)}`, `${pad}  name: ${q(m.name)}`, `${pad}  role: ${m.role}`)
  if (s.support) {
    L.push('support:', `  - channel: ${q(s.support)}`)
    if (s.ownerEmail || !current) L.push(`    url: ${q(s.ownerEmail ? `mailto:${s.ownerEmail}` : '')}`)
  }
  if (created) L.push(`contractCreatedTs: ${created}`)
  return L.join('\n')
}

export function markdown(s: Spec): string {
  const L = [`# Data contract: ${s.name || 'Dataset'} (v${s.version})`, '', `**Status:** ${s.status} · **Owner:** ${s.owner || '–'}${s.ownerEmail ? ` (${s.ownerEmail})` : ''}${s.domain ? ` · **Domain:** ${s.domain}` : ''}`, '']
  if (s.purpose) L.push('## Purpose', '', s.purpose, '')
  if (s.usage) L.push('## How to use it', '', s.usage, '')
  if (s.limitations) L.push('## Limitations', '', s.limitations, '')
  L.push('## Where it lives', '', `${s.server} · \`${tableRef(s)}\``, '')
  L.push('## Schema', '', '| Column | Type | Required | Key | Classification | Description |', '| --- | --- | --- | --- | --- | --- |')
  for (const c of s.columns) L.push(`| ${c.name} | ${c.type} | ${c.required ? 'Yes' : ''} | ${c.pk ? 'PK' : c.unique ? 'Unique' : ''} | ${c.classification}${c.pii ? ' (personal data)' : ''} | ${(c.description + (c.allowed ? ` Allowed: ${c.allowed}.` : '')).replace(/\|/g, '\\|')} |`)
  L.push('', '## Service levels', '')
  if (s.freshnessHours) L.push(`- Data is no more than **${s.freshnessHours} hours** old`)
  if (s.schedule) L.push(`- Updated: ${s.schedule}`)
  if (s.retentionDays) L.push(`- Kept for ${s.retentionDays} days (${(s.retentionDays / 365).toFixed(1)} years)`)
  if (s.availability) L.push(`- Available ${s.availability}% of the time`)
  if (s.rules.length) { L.push('', '## Quality checks', ''); for (const r of s.rules) L.push(`- ${ruleLabel(r)} (${r.severity})`) }
  const cons = s.consumers.split('\n').map((x) => x.trim()).filter(Boolean)
  if (cons.length) { L.push('', '## Known consumers', ''); for (const c of cons) L.push(`- ${c}`) }
  L.push('', '## Changes', '', 'Breaking changes (removing or renaming columns, changing types or meaning) need a new major version and notice to consumers. Adding optional columns is a minor version.')
  return L.join('\n')
}

export function sqlChecks(s: Spec): string {
  return s.rules.map((r) => { const x = ruleSql(s, r); return `-- ${ruleLabel(r)} (${r.severity}; result ${x.mustBe.replace('mustBe', 'must be').replace(/([A-Z])/g, ' $1').toLowerCase()})\n${x.sql};` }).join('\n\n') || '-- No quality rules yet'
}

export function dbt(s: Spec): string {
  const nested = s.columns.some((c) => allowedList(c).length)
  const L = [...(nested ? ['# The arguments: block needs dbt 1.10.5 or later. On older versions, move values: up a level.'] : []), 'version: 2', '', 'models:', `  - name: ${toSnake(s.table || s.name || 'dataset')}`, `    description: ${q(s.purpose || s.name)}`]
  L.push('    config:', '      contract:', '        enforced: true', '    columns:')
  for (const c of s.columns) {
    L.push(`      - name: ${c.name}`, `        data_type: ${PHYSICAL[s.server][c.type].toLowerCase()}`)
    if (c.description) L.push(`        description: ${q(c.description)}`)
    const tests: string[] = []
    if (c.required || s.rules.some((r) => r.kind === 'nulls' && r.column === c.name && (Number(r.value) || 0) === 0)) tests.push('          - not_null')
    if (c.unique || c.pk || s.rules.some((r) => r.kind === 'unique' && r.column === c.name)) tests.push('          - unique')
    const vals = allowedList(c)
    if (vals.length) tests.push('          - accepted_values:', '              arguments:', `                values: [${vals.map((v) => `'${v}'`).join(', ')}]`)
    if (tests.length) L.push('        data_tests:', ...tests)
  }
  return L.join('\n')
}
