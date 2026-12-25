/**
 * Data quality rules builder. One small rule language, compiled to dbt tests,
 * Great Expectations 1.x, SodaCL and plain SQL, and run against a pasted sample.
 *
 *   order_id: not_null, unique
 *   status: accepted(new|paid|shipped)
 *   amount: not_null, between(0, 10000) [warn]
 *   @table: min_rows(1)
 */
import { readRecords, toSnake } from './SchemaConvert.logic'
import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
export const SOURCES: Source[] = [
  { label: 'dbt: data tests', url: 'https://docs.getdbt.com/docs/build/data-tests' },
  { label: 'dbt_expectations', url: 'https://hub.getdbt.com/metaplane/dbt_expectations/latest/' },
  { label: 'dbt_utils', url: 'https://hub.getdbt.com/dbt-labs/dbt_utils/latest/' },
  { label: 'Great Expectations: custom SQL expectations', url: 'https://docs.greatexpectations.io/docs/core/customize_expectations/use_sql_to_define_a_custom_expectation/' },
  { label: 'Soda: SodaCL checks (Soda Core v3)', url: 'https://github.com/sodadata/soda-core/tree/v3' },
]

export type Check =
  | { k: 'not_null' }
  | { k: 'unique' }
  | { k: 'accepted'; values: string[] }
  | { k: 'between'; min: number | null; max: number | null }
  | { k: 'regex'; pattern: string }
  | { k: 'max_length'; n: number }
  | { k: 'fresh'; hours: number }
  | { k: 'ref'; table: string; column: string }
  | { k: 'min_rows'; n: number }

export type Rule = { column: string; checks: Check[]; severity: 'error' | 'warn'; line: number }
export type Parsed = { rules: Rule[]; errors: string[] }
export type Dialect = 'postgres' | 'snowflake' | 'bigquery' | 'sqlserver'
export const DIALECTS: Record<Dialect, string> = { postgres: 'PostgreSQL', snowflake: 'Snowflake', bigquery: 'BigQuery', sqlserver: 'SQL Server' }

export const TABLE = '@table'

export const HELP: [string, string][] = [
  ['not_null', 'No missing values'],
  ['unique', 'No duplicate values (nulls ignored)'],
  ['accepted(a|b|c)', 'Only these values'],
  ['between(0, 100)', 'Numeric range; leave a side blank for open-ended, e.g. between(0, )'],
  ['regex(^[A-Z]{2}$)', 'Every value matches the pattern'],
  ['max_length(50)', 'No value longer than this'],
  ['fresh(24h)', 'Newest value is within this many hours (or 2d)'],
  ['ref(customers.customer_id)', 'Every value exists in another table'],
  ['@table: min_rows(1)', 'Table-level: at least this many rows'],
  ['[warn]', 'At the end of a line: report but don’t fail'],
]

/** Split "a, b(x, y), c" on top-level commas. */
function splitTop(s: string): string[] {
  const out: string[] = []
  let depth = 0, cur = ''
  for (const ch of s) {
    if (ch === '(') depth++
    if (ch === ')') depth = Math.max(0, depth - 1)
    if (ch === ',' && depth === 0) { out.push(cur); cur = '' } else cur += ch
  }
  out.push(cur)
  return out.map((x) => x.trim()).filter(Boolean)
}

const num = (s: string) => (s.trim() === '' ? null : Number(s.trim()))

function parseCheck(tok: string): Check | string {
  const m = tok.match(/^([a-z_]+)\s*(?:\((.*)\))?$/is)
  if (!m) return `“${tok}” isn’t a check`
  const name = m[1].toLowerCase()
  const arg = (m[2] ?? '').trim()
  switch (name) {
    case 'not_null': case 'required': return { k: 'not_null' }
    case 'unique': return { k: 'unique' }
    case 'accepted': case 'accepted_values': case 'in': {
      const values = arg.split(/[|,]/).map((v) => v.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean)
      return values.length ? { k: 'accepted', values } : 'accepted() needs values, e.g. accepted(new|paid)'
    }
    case 'between': case 'range': {
      const [a = '', b = ''] = arg.split(',')
      const min = num(a), max = num(b)
      if ((min !== null && Number.isNaN(min)) || (max !== null && Number.isNaN(max))) return `between(${arg}) needs numbers`
      if (min === null && max === null) return 'between() needs a minimum, a maximum or both'
      return { k: 'between', min, max }
    }
    case 'min': { const n = num(arg); return n === null || Number.isNaN(n) ? 'min() needs a number' : { k: 'between', min: n, max: null } }
    case 'max': { const n = num(arg); return n === null || Number.isNaN(n) ? 'max() needs a number' : { k: 'between', min: null, max: n } }
    case 'regex': case 'matches': {
      if (!arg) return 'regex() needs a pattern'
      try { new RegExp(arg) } catch { return `regex(${arg}) isn’t a valid pattern` }
      return { k: 'regex', pattern: arg }
    }
    case 'max_length': case 'maxlen': { const n = Number(arg); return Number.isInteger(n) && n > 0 ? { k: 'max_length', n } : 'max_length() needs a whole number' }
    case 'fresh': case 'freshness': {
      const f = arg.match(/^(\d+(?:\.\d+)?)\s*([hd]?)$/i)
      if (!f) return 'fresh() needs hours or days, e.g. fresh(24h) or fresh(2d)'
      return { k: 'fresh', hours: Number(f[1]) * (f[2].toLowerCase() === 'd' ? 24 : 1) }
    }
    case 'ref': case 'relationship': case 'references': {
      const r = arg.match(/^([\w.]+)\.(\w+)$/)
      return r ? { k: 'ref', table: r[1], column: r[2] } : 'ref() needs table.column, e.g. ref(customers.customer_id)'
    }
    case 'min_rows': case 'row_count': { const n = Number(arg.replace(/^>=?\s*/, '')); return Number.isInteger(n) && n >= 0 ? { k: 'min_rows', n } : 'min_rows() needs a whole number' }
    default: return `Unknown check “${name}”`
  }
}

export function parse(text: string): Parsed {
  const rules: Rule[] = []
  const errors: string[] = []
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.replace(/\s+#.*$/, '').trim()
    if (!line || line.startsWith('#')) return
    const m = line.match(/^(@table|[A-Za-z_][\w.]*)\s*:\s*(.*)$/)
    if (!m) { errors.push(`Line ${i + 1}: expected “column: checks”`); return }
    let body = m[2]
    let severity: Rule['severity'] = 'error'
    const sev = body.match(/\s*\[(warn|warning|error)\]\s*$/i)
    if (sev) { severity = sev[1].toLowerCase().startsWith('warn') ? 'warn' : 'error'; body = body.slice(0, sev.index) }
    const checks: Check[] = []
    for (const tok of splitTop(body)) {
      const c = parseCheck(tok)
      if (typeof c === 'string') errors.push(`Line ${i + 1}: ${c}`)
      else if (m[1] === TABLE && c.k !== 'min_rows') errors.push(`Line ${i + 1}: only min_rows() works at table level`)
      else if (m[1] !== TABLE && c.k === 'min_rows') errors.push(`Line ${i + 1}: min_rows() goes on an @table line`)
      else checks.push(c)
    }
    if (checks.length) rules.push({ column: m[1], checks, severity, line: i + 1 })
  })
  return { rules, errors }
}

export function describe(c: Check): string {
  switch (c.k) {
    case 'not_null': return 'not null'
    case 'unique': return 'unique'
    case 'accepted': return `one of ${c.values.join(', ')}`
    case 'between': return c.min !== null && c.max !== null ? `between ${c.min} and ${c.max}` : c.min !== null ? `at least ${c.min}` : `at most ${c.max}`
    case 'regex': return `matches ${c.pattern}`
    case 'max_length': return `at most ${c.n} characters`
    case 'fresh': return `newest value within ${c.hours} hours`
    case 'ref': return `exists in ${c.table}.${c.column}`
    case 'min_rows': return `at least ${c.n} row${c.n === 1 ? '' : 's'}`
  }
}

// ---------- dbt ----------

const yq = (s: string) => (/^[\w.-]+$/.test(s) && !/^(true|false|null|yes|no|on|off|~|\d+(\.\d+)?)$/i.test(s) ? s : `'${s.replace(/'/g, "''")}'`)
const isNum = (s: string) => /^-?\d+(\.\d+)?$/.test(s)

function dbtTest(c: Check, column: string): { name: string; args?: Record<string, string>; pkg?: 'utils' | 'expectations' } | null {
  switch (c.k) {
    case 'not_null': return { name: 'not_null' }
    case 'unique': return { name: 'unique' }
    case 'accepted': {
      const allNum = c.values.every(isNum)
      return { name: 'accepted_values', args: { values: `[${c.values.map((v) => (allNum ? v : yq(v))).join(', ')}]`, ...(allNum ? { quote: 'false' } : {}) } }
    }
    case 'between': return { name: 'dbt_utils.accepted_range', pkg: 'utils', args: { ...(c.min !== null ? { min_value: String(c.min) } : {}), ...(c.max !== null ? { max_value: String(c.max) } : {}) } }
    case 'regex': return { name: 'dbt_expectations.expect_column_values_to_match_regex', pkg: 'expectations', args: { regex: `'${c.pattern.replace(/'/g, "''")}'` } }
    case 'max_length': return { name: 'dbt_expectations.expect_column_value_lengths_to_be_between', pkg: 'expectations', args: { max_value: String(c.n) } }
    case 'ref': return { name: 'relationships', args: { to: `ref('${c.table}')`, field: c.column } }
    case 'fresh': return null // model-level, below
    case 'min_rows': return null
  }
  void column
}

export function dbt(model: string, rules: Rule[]): string {
  const m = toSnake(model.split('.').pop() ?? '') || 'my_model'
  const L: string[] = ['version: 2', '', 'models:', `  - name: ${m}`]
  const modelTests: string[] = []
  const pkgs = new Set<string>()
  for (const r of rules) for (const c of r.checks) {
    const sev = r.severity === 'warn' ? ['          config:', '            severity: warn'] : []
    if (c.k === 'min_rows') { pkgs.add('expectations'); modelTests.push('      - dbt_expectations.expect_table_row_count_to_be_between:', '          arguments:', `            min_value: ${c.n}`, ...sev) }
    if (c.k === 'fresh') { pkgs.add('utils'); modelTests.push('      - dbt_utils.recency:', '          arguments:', '            datepart: hour', `            field: ${r.column}`, `            interval: ${c.hours}`, ...sev) }
  }
  if (modelTests.length) L.push('    data_tests:', ...modelTests)
  const cols = rules.filter((r) => r.column !== TABLE)
  const names = [...new Set(cols.map((r) => r.column))]
  if (names.length) L.push('    columns:')
  for (const name of names) {
    const lines: string[] = []
    for (const r of cols.filter((x) => x.column === name)) for (const c of r.checks) {
      const t = dbtTest(c, name)
      if (!t) continue
      if (t.pkg) pkgs.add(t.pkg)
      const args = Object.entries(t.args ?? {})
      if (!args.length && r.severity === 'error') { lines.push(`          - ${t.name}`); continue }
      lines.push(`          - ${t.name}:`)
      if (args.length) { lines.push('              arguments:'); for (const [k, v] of args) lines.push(`                ${k}: ${v}`) }
      if (r.severity === 'warn') lines.push('              config:', '                severity: warn')
    }
    if (!lines.length) continue
    L.push(`      - name: ${name}`, '        data_tests:', ...lines)
  }
  const out = L.join('\n') + '\n'
  if (!pkgs.size) return out
  const p = ['', '# packages.yml (then run dbt deps):', '# packages:']
  if (pkgs.has('utils')) p.push('#   - package: dbt-labs/dbt_utils', '#     version: [">=1.3.0", "<2.0.0"]')
  if (pkgs.has('expectations')) p.push('#   - package: metaplane/dbt_expectations', '#     version: [">=0.10.0", "<0.11.0"]')
  p.push('# The arguments: block needs dbt 1.10.5 or later. On older versions move the', '# argument lines up a level.')
  return out + p.join('\n') + '\n'
}

// ---------- Great Expectations 1.x ----------

const py = (s: string) => JSON.stringify(s)
const pyVal = (v: string) => (isNum(v) ? v : py(v))

export function gx(model: string, rules: Rule[], dialect: Dialect): string {
  const t = toSnake(model) || 'my_table'
  const L = [
    '# Great Expectations 1.x (pip install great_expectations)',
    'import great_expectations as gx',
    '',
    'context = gx.get_context()',
    `suite = context.suites.add(gx.ExpectationSuite(name="${t}_quality"))`,
    '',
  ]
  for (const r of rules) for (const c of r.checks) {
    const col = py(r.column)
    const note = r.severity === 'warn' ? '  # warn only: review rather than fail the run' : ''
    let e = ''
    switch (c.k) {
      case 'not_null': e = `gx.expectations.ExpectColumnValuesToNotBeNull(column=${col})`; break
      case 'unique': e = `gx.expectations.ExpectColumnValuesToBeUnique(column=${col})`; break
      case 'accepted': e = `gx.expectations.ExpectColumnValuesToBeInSet(column=${col}, value_set=[${c.values.map(pyVal).join(', ')}])`; break
      case 'between': e = `gx.expectations.ExpectColumnValuesToBeBetween(column=${col}${c.min !== null ? `, min_value=${c.min}` : ''}${c.max !== null ? `, max_value=${c.max}` : ''})`; break
      case 'regex': e = `gx.expectations.ExpectColumnValuesToMatchRegex(column=${col}, regex=${py(c.pattern)})`; break
      case 'max_length': e = `gx.expectations.ExpectColumnValueLengthsToBeBetween(column=${col}, max_value=${c.n})`; break
      case 'min_rows': e = `gx.expectations.ExpectTableRowCountToBeBetween(min_value=${c.n})`; break
      case 'fresh': e = `gx.expectations.UnexpectedRowsExpectation(\n    description="${r.column} is fresh",\n    unexpected_rows_query="SELECT MAX(${r.column}) AS newest FROM {batch} HAVING MAX(${r.column}) < ${ago(dialect, c.hours)}",\n)`; break
      case 'ref': e = `gx.expectations.UnexpectedRowsExpectation(\n    description="${r.column} exists in ${c.table}.${c.column}",\n    unexpected_rows_query="SELECT b.${r.column} FROM {batch} b LEFT JOIN ${c.table} p ON p.${c.column} = b.${r.column} WHERE b.${r.column} IS NOT NULL AND p.${c.column} IS NULL",\n)`; break
    }
    L.push(`suite.add_expectation(${e})${note}`)
  }
  L.push(
    '',
    '# Connect a data source and validate, for example with pandas:',
    '# source = context.data_sources.add_pandas("files")',
    `# asset = source.add_dataframe_asset("${t}")`,
    '# batch_def = asset.add_batch_definition_whole_dataframe("all")',
    '# batch = batch_def.get_batch(batch_parameters={"dataframe": df})',
    '# print(batch.validate(suite))',
    '# UnexpectedRowsExpectation needs a SQL data source, not pandas.',
  )
  return L.join('\n') + '\n'
}

// ---------- SodaCL ----------

export function soda(model: string, rules: Rule[]): string {
  const t = toSnake(model.split('.').pop() ?? '') || 'my_table' // Soda takes the schema from its connection
  const L = ['# SodaCL, for Soda v3. Soda v4 uses data contracts with a different syntax.', `checks for ${t}:`]
  const thresh = (metric: string, r: Rule, cfg: string[] = []) => {
    if (r.severity === 'warn') { L.push(`  - ${metric}:`, '      warn: when > 0', ...cfg.map((x) => `      ${x}`)); return }
    if (cfg.length) { L.push(`  - ${metric} = 0:`, ...cfg.map((x) => `      ${x}`)); return }
    L.push(`  - ${metric} = 0`)
  }
  for (const r of rules) for (const c of r.checks) {
    switch (c.k) {
      case 'not_null': thresh(`missing_count(${r.column})`, r); break
      case 'unique': thresh(`duplicate_count(${r.column})`, r); break
      case 'accepted': thresh(`invalid_count(${r.column})`, r, [`valid values: [${c.values.map((v) => (isNum(v) ? v : `'${v.replace(/'/g, "''")}'`)).join(', ')}]`]); break
      case 'between': thresh(`invalid_count(${r.column})`, r, [...(c.min !== null ? [`valid min: ${c.min}`] : []), ...(c.max !== null ? [`valid max: ${c.max}`] : [])]); break
      case 'regex': thresh(`invalid_count(${r.column})`, r, [`valid regex: '${c.pattern.replace(/'/g, "''")}'`]); break
      case 'max_length': thresh(`invalid_count(${r.column})`, r, [`valid max length: ${c.n}`]); break
      case 'min_rows': L.push(r.severity === 'warn' ? `  - row_count:\n      warn: when < ${c.n}` : `  - row_count >= ${c.n}`); break
      case 'fresh': L.push(r.severity === 'warn' ? `  - freshness(${r.column}):\n      warn: when > ${c.hours}h` : `  - freshness(${r.column}) < ${c.hours}h`); break
      case 'ref': L.push(`  - values in (${r.column}) must exist in ${c.table} (${c.column})`); break
    }
  }
  return L.join('\n') + '\n'
}

// ---------- SQL ----------

function ago(d: Dialect, h: number): string {
  switch (d) {
    case 'postgres': return `NOW() - INTERVAL '${h} hours'`
    case 'snowflake': return `DATEADD(hour, -${h}, CURRENT_TIMESTAMP())`
    case 'bigquery': return `TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL ${h} HOUR)`
    case 'sqlserver': return `DATEADD(hour, -${h}, SYSUTCDATETIME())`
  }
}
const sq = (s: string) => `'${s.replace(/'/g, "''")}'`
const len = (d: Dialect, c: string) => (d === 'sqlserver' ? `LEN(${c})` : `LENGTH(${c})`)
function notMatch(d: Dialect, c: string, p: string): string {
  switch (d) {
    case 'postgres': return `${c} !~ ${sq(p)}`
    case 'snowflake': return `NOT REGEXP_LIKE(${c}, ${sq(p)})`
    case 'bigquery': return `NOT REGEXP_CONTAINS(${c}, r${sq(p)})`
    case 'sqlserver': return `NOT REGEXP_LIKE(${c}, ${sq(p)})`
  }
}

/** A table name for SQL: schema and database parts are kept, so sales.orders stays sales.orders. */
const sqlTable = (model: string) => model.split('.').map((x) => toSnake(x)).filter(Boolean).join('.') || 'my_table'

/** Each check as a query returning the number of failing rows. */
export function sqlChecks(model: string, rules: Rule[], d: Dialect): { name: string; sql: string; severity: Rule['severity'] }[] {
  const t = sqlTable(model)
  const out: { name: string; sql: string; severity: Rule['severity'] }[] = []
  for (const r of rules) for (const c of r.checks) {
    const col = r.column
    const name = `${r.column === TABLE ? t : col}: ${describe(c)}`
    let sql = ''
    switch (c.k) {
      case 'not_null': sql = `SELECT COUNT(*) FROM ${t} WHERE ${col} IS NULL`; break
      case 'unique': sql = `SELECT COUNT(*) FROM (SELECT ${col} FROM ${t} WHERE ${col} IS NOT NULL GROUP BY ${col} HAVING COUNT(*) > 1) d`; break
      case 'accepted': sql = `SELECT COUNT(*) FROM ${t} WHERE ${col} IS NOT NULL AND ${col} NOT IN (${c.values.map((v) => (isNum(v) ? v : sq(v))).join(', ')})`; break
      case 'between': sql = `SELECT COUNT(*) FROM ${t} WHERE ${[c.min !== null ? `${col} < ${c.min}` : '', c.max !== null ? `${col} > ${c.max}` : ''].filter(Boolean).join(' OR ')}`; break
      case 'regex': sql = `SELECT COUNT(*) FROM ${t} WHERE ${col} IS NOT NULL AND ${notMatch(d, col, c.pattern)}`; break
      case 'max_length': sql = `SELECT COUNT(*) FROM ${t} WHERE ${len(d, col)} > ${c.n}`; break
      case 'fresh': sql = `SELECT CASE WHEN MAX(${col}) < ${ago(d, c.hours)} OR MAX(${col}) IS NULL THEN 1 ELSE 0 END FROM ${t}`; break
      case 'ref': sql = `SELECT COUNT(*) FROM ${t} c LEFT JOIN ${c.table} p ON p.${c.column} = c.${col} WHERE c.${col} IS NOT NULL AND p.${c.column} IS NULL`; break
      case 'min_rows': sql = `SELECT CASE WHEN COUNT(*) < ${c.n} THEN 1 ELSE 0 END FROM ${t}`; break
    }
    out.push({ name, sql, severity: r.severity })
  }
  return out
}

export function sqlScript(model: string, rules: Rule[], d: Dialect): string {
  const qs = sqlChecks(model, rules, d)
  if (!qs.length) return ''
  const parts = qs.map((q) => `SELECT ${sq(q.name)} AS check_name, ${sq(q.severity)} AS severity, (${q.sql}) AS failures`)
  const note = d === 'sqlserver' && rules.some((r) => r.checks.some((c) => c.k === 'regex')) ? '-- REGEXP_LIKE needs SQL Server 2025 or Azure SQL Database at compatibility level 170.\n' : ''
  return `${note}-- Data quality checks for ${sqlTable(model)} (${DIALECTS[d]}). Any row with failures > 0 needs attention.\n${parts.join('\nUNION ALL\n')}\nORDER BY failures DESC;\n`
}

// ---------- Run on a sample ----------

export type Result = { column: string; check: string; severity: Rule['severity']; status: 'pass' | 'fail' | 'skip'; failures: number; examples: string[]; note?: string }

const isBlank = (v: unknown) => v === null || v === undefined || (typeof v === 'string' && v.trim() === '')
const str = (v: unknown) => (typeof v === 'object' ? JSON.stringify(v) : String(v))

export function run(text: string, rules: Rule[], now = Date.now()): { results: Result[]; rows: number; columns: string[]; errors: string[] } {
  const { records, errors } = readRecords(text)
  const columns = [...new Set(records.flatMap((r) => Object.keys(r)))]
  const results: Result[] = []
  for (const r of rules) for (const c of r.checks) {
    const base = { column: r.column, check: describe(c), severity: r.severity }
    if (c.k === 'min_rows') { results.push({ ...base, status: records.length >= c.n ? 'pass' : 'fail', failures: records.length >= c.n ? 0 : 1, examples: [`${records.length} rows`] }); continue }
    if (!columns.includes(r.column)) { results.push({ ...base, status: 'skip', failures: 0, examples: [], note: 'Column isn’t in the sample' }); continue }
    const vals = records.map((x) => x[r.column])
    const present = vals.filter((v) => !isBlank(v))
    let bad: unknown[] = []
    let note: string | undefined
    switch (c.k) {
      case 'not_null': bad = vals.filter(isBlank).map(() => '(blank)'); break
      case 'unique': {
        const seen = new Map<string, number>()
        for (const v of present) seen.set(str(v), (seen.get(str(v)) ?? 0) + 1)
        bad = [...seen].filter(([, n]) => n > 1).flatMap(([v, n]) => Array(n - 1).fill(v))
        break
      }
      case 'accepted': bad = present.filter((v) => !c.values.includes(str(v).trim())); break
      case 'between': bad = present.filter((v) => { const n = Number(v); return Number.isNaN(n) || (c.min !== null && n < c.min) || (c.max !== null && n > c.max) }); break
      case 'regex': { const re = new RegExp(c.pattern); bad = present.filter((v) => !re.test(str(v))); break }
      case 'max_length': bad = present.filter((v) => [...str(v)].length > c.n); break
      case 'fresh': {
        const ts = present.map((v) => Date.parse(str(v))).filter((n) => !Number.isNaN(n))
        if (!ts.length) { results.push({ ...base, status: 'skip', failures: 0, examples: [], note: 'No dates found' }); continue }
        const newest = Math.max(...ts)
        const hours = (now - newest) / 3.6e6
        note = `Newest value is ${hours < 48 ? `${Math.round(hours)} hours` : `${Math.round(hours / 24)} days`} old. A static sample will usually fail this; it matters on live data.`
        bad = hours > c.hours ? [new Date(newest).toISOString()] : []
        break
      }
      case 'ref': results.push({ ...base, status: 'skip', failures: 0, examples: [], note: `Needs ${c.table} to test` }); continue
    }
    results.push({ ...base, status: bad.length ? 'fail' : 'pass', failures: bad.length, examples: [...new Set(bad.map(str))].slice(0, 3), note })
  }
  return { results, rows: records.length, columns, errors }
}

// ---------- Suggest rules from a sample ----------

function niceMax(n: number): number {
  if (n <= 0) return 0
  const target = n * 1.5
  const p = 10 ** Math.floor(Math.log10(target))
  for (const m of [1, 2, 5, 10]) if (m * p >= target) return m * p
  return 10 * p
}

export function suggest(text: string): string {
  const { records } = readRecords(text)
  if (!records.length) return ''
  const cols = [...new Set(records.flatMap((r) => Object.keys(r)))]
  const L: string[] = [`@table: min_rows(1)`]
  for (const col of cols) {
    const n = toSnake(col)
    const vals = records.map((r) => r[col])
    const present = vals.filter((v) => !isBlank(v)).map(str)
    const checks: string[] = []
    if (present.length === vals.length && vals.length) checks.push('not_null')
    const distinct = new Set(present)
    const idLike = /(^id$|_id$|_key$|_ref$|^uuid$|_number$|_no$)/.test(n)
    const foreign = /(customer|user|account|product|parent|store|site|supplier|employee)_id$/.test(n)
    if (present.length >= 2 && distinct.size === present.length && idLike && !foreign) checks.push('unique')
    const nums = present.map(Number)
    const allNum = present.length > 0 && nums.every((x) => !Number.isNaN(x)) && present.every((s) => /^-?\d+(\.\d+)?$/.test(s.trim()))
    const allDate = present.length > 0 && present.every((s) => /^\d{4}-\d{2}-\d{2}/.test(s) && !Number.isNaN(Date.parse(s)))
    if (allNum && !idLike) {
      const min = Math.min(...nums), max = Math.max(...nums)
      if (min >= 0) checks.push(`between(0, ${niceMax(max)})`)
    } else if (allDate) {
      if (/(created|updated|loaded|modified|event|ingest)/.test(n)) checks.push('fresh(24h)')
    } else if (!allNum && !idLike) {
      if (/email/.test(n)) checks.push('regex(^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$)')
      else if (distinct.size > 0 && distinct.size <= 8 && present.length >= 6 && distinct.size < present.length * 0.75) checks.push(`accepted(${[...distinct].sort().join('|')})`)
      const lens = new Set(present.map((s) => [...s].length))
      if (lens.size === 1 && [...lens][0] <= 3 && /(country|currency|code|iso|state|region)/.test(n)) checks.push(`max_length(${[...lens][0]})`)
    }
    if (/(customer|user|account|product)_id$/.test(n)) checks.push(`ref(${n.replace(/_id$/, '')}s.${n})`)
    if (checks.length) L.push(`${col}: ${checks.join(', ')}`)
  }
  return L.join('\n') + '\n'
}

// ---------- Advice ----------

export type Advice = { level: 'ok' | 'warn' | 'info'; text: string }

export function advice(p: Parsed, d: Dialect, sampleCols: string[] = []): Advice[] {
  const out: Advice[] = []
  const all = p.rules.flatMap((r) => r.checks.map((c) => ({ r, c })))
  if (!all.length) return [{ level: 'info', text: 'Add some rules, or paste a sample and press Suggest rules.' }]
  const has = (k: Check['k']) => all.some((x) => x.c.k === k)
  if (!has('unique')) out.push({ level: 'warn', text: 'No unique check. Duplicate rows from a rerun or a bad join are the most common silent fault; test the key.' })
  if (!has('min_rows')) out.push({ level: 'warn', text: 'No row-count check. An empty load passes every column test, so add @table: min_rows(1).' })
  if (!has('fresh')) out.push({ level: 'warn', text: 'No freshness check. Stale data passes every other test; check the newest timestamp.' })
  for (const { r, c } of all) {
    if (c.k === 'between' && c.min !== null && c.max !== null && c.min > c.max) out.push({ level: 'warn', text: `${r.column}: minimum ${c.min} is above maximum ${c.max}, so every row fails.` })
    if (c.k === 'accepted' && c.values.length > 20) out.push({ level: 'info', text: `${r.column}: ${c.values.length} accepted values. Keep long lists in a reference table and use ref() instead.` })
  }
  for (const r of p.rules) {
    const ks = r.checks.map((c) => c.k)
    if (ks.includes('unique') && !p.rules.some((x) => x.column === r.column && x.checks.some((c) => c.k === 'not_null'))) out.push({ level: 'info', text: `${r.column}: unique ignores nulls in dbt, GX, Soda and SQL. Add not_null if it’s a key.` })
  }
  if (d === 'sqlserver' && has('regex')) out.push({ level: 'warn', text: 'REGEXP_LIKE only exists from SQL Server 2025 (compatibility level 170). On older versions run regex checks in dbt or GX instead.' })
  if (all.every((x) => x.r.severity === 'warn')) out.push({ level: 'warn', text: 'Every rule is warn-only. Nothing will stop a bad load; make keys and not-nulls errors.' })
  if (sampleCols.length) {
    const missing = [...new Set(p.rules.map((r) => r.column).filter((c) => c !== TABLE && !sampleCols.includes(c)))]
    if (missing.length) out.push({ level: 'warn', text: `Not in the sample: ${missing.join(', ')}. Check the spelling, or the column was renamed.` })
  }
  const warns = out.filter((x) => x.level === 'warn').length
  if (!warns) out.unshift({ level: 'ok', text: `${all.length} checks covering keys, completeness, validity, volume and freshness.` })
  return out
}

export const SAMPLE_RULES = `# orders: one line per column
@table: min_rows(1)
order_id: not_null, unique
customer_id: not_null, ref(customers.customer_id)
status: not_null, accepted(new|paid|shipped|cancelled)
amount: not_null, between(0, 10000)
currency: max_length(3), accepted(GBP|EUR|USD)
email: regex(^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$) [warn]
created_at: not_null, fresh(24h)
`

export const SAMPLE_DATA = `order_id,customer_id,status,amount,currency,email,created_at
1001,C-201,paid,49.99,GBP,amy@contoso.example,2026-12-06T09:12:00Z
1002,C-202,shipped,120.00,GBP,ben@fabrikam.example,2026-12-06T09:40:00Z
1003,C-203,new,15.50,EUR,carla@contoso.example,2026-12-06T10:05:00Z
1004,C-201,paid,-5.00,GBP,amy@contoso.example,2026-12-06T10:30:00Z
1005,C-204,refunded,75.00,GBP,dev@example,2026-12-06T11:02:00Z
1005,C-205,paid,32.10,USD,erin@fabrikam.example,2026-12-06T11:15:00Z
1007,,new,18.00,GBP,finn@contoso.example,2026-12-06T11:48:00Z
1008,C-206,cancelled,240.00,GBP,gita@fabrikam.example,2026-12-06T12:20:00Z
`
