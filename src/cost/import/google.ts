/**
 * Google Cloud billing export (BigQuery standard or detailed usage cost table), read from a file the reader exports
 * from BigQuery as newline-delimited JSON or Parquet: Google's docs say nested and repeated fields (credits, labels)
 * can't be exported as CSV. Field names: https://docs.cloud.google.com/billing/docs/how-to/export-data-bigquery-tables/standard-usage
 * (checked 16 Dec 2026). See MAPPINGS.md.
 *
 * Each export row becomes one "cost" line (its cost), plus one "credit" line per entry in its credits list, so the
 * file's total is Google's own total, cost plus credits. The lines are written as a flat CSV with our own gcp_
 * column names, which mappings.ts turns into FOCUS columns in SQL like every other format.
 */

type O = Record<string, unknown>
const isObj = (x: unknown): x is O => !!x && typeof x === 'object' && !Array.isArray(x) && !(x instanceof Date)

/** The flat columns this reader writes (and detect.ts recognises). */
export const GCP_COLUMNS = [
  'gcp_line', 'gcp_amount', 'gcp_billing_account_id', 'gcp_invoice_month', 'gcp_cost_type', 'gcp_currency',
  'gcp_service_id', 'gcp_service_description', 'gcp_sku_id', 'gcp_sku_description',
  'gcp_usage_start_time', 'gcp_usage_end_time', 'gcp_project_id', 'gcp_project_name',
  'gcp_region', 'gcp_location', 'gcp_resource_name', 'gcp_labels',
  'gcp_usage_amount_in_pricing_units', 'gcp_pricing_unit', 'gcp_cost_at_list',
  'gcp_credit_type', 'gcp_credit_name', 'gcp_credit_id', 'gcp_adjustment_description',
] as const

/** True when rows look like Google's billing export: billing_account_id, cost and a service record. */
export function looksLikeGoogle(row: unknown): boolean {
  return isObj(row) && 'billing_account_id' in row && 'cost' in row && ('service' in row || 'sku' in row)
}

const get = (o: unknown, ...path: string[]): unknown => path.reduce<unknown>((x, k) => (isObj(x) ? x[k] : undefined), o)
const text = (v: unknown): string => {
  if (v === null || v === undefined) return ''
  if (v instanceof Date) return v.toISOString().replace('.000Z', 'Z')
  if (typeof v === 'bigint') return v.toString()
  return String(v)
}
/** BigQuery JSON exports write timestamps as text such as "2026-11-01 00:00:00 UTC"; Parquet gives Dates. */
const time = (v: unknown): string => {
  if (v instanceof Date) return text(v)
  const s = text(v).trim()
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})(?:\.\d+)?(?: UTC|Z|\+00:00)?$/.exec(s)
  return m ? `${m[1]}T${m[2]}Z` : s
}
/** Numbers kept as written (JSON numbers or numeric text), so the sum in SQL is exact for what the file says. */
const num = (v: unknown): string => (typeof v === 'number' ? (Number.isInteger(v) ? String(v) : String(v)) : text(v))
const labels = (v: unknown): string => {
  if (!Array.isArray(v) || !v.length) return ''
  const o: Record<string, string> = {}
  for (const l of v) if (isObj(l) && l.key !== undefined) o[text(l.key)] = text(l.value)
  return Object.keys(o).length ? JSON.stringify(o) : ''
}
/** Parquet lists can arrive as arrays of { element } or { item }; JSON as plain arrays. */
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v.map((x) => (isObj(x) && Object.keys(x).length === 1 && ('element' in x || 'item' in x) ? (x.element ?? x.item) : x)) : [])

function lines(row: O): string[][] {
  const base = {
    gcp_billing_account_id: text(row.billing_account_id),
    gcp_invoice_month: text(get(row, 'invoice', 'month')),
    gcp_cost_type: text(row.cost_type),
    gcp_currency: text(row.currency),
    gcp_service_id: text(get(row, 'service', 'id')),
    gcp_service_description: text(get(row, 'service', 'description')),
    gcp_sku_id: text(get(row, 'sku', 'id')),
    gcp_sku_description: text(get(row, 'sku', 'description')),
    gcp_usage_start_time: time(row.usage_start_time),
    gcp_usage_end_time: time(row.usage_end_time),
    gcp_project_id: text(get(row, 'project', 'id')),
    gcp_project_name: text(get(row, 'project', 'name')),
    gcp_region: text(get(row, 'location', 'region')),
    gcp_location: text(get(row, 'location', 'location')),
    gcp_resource_name: text(get(row, 'resource', 'name')),
    gcp_labels: labels(list(row.labels)),
    gcp_usage_amount_in_pricing_units: num(get(row, 'usage', 'amount_in_pricing_units')),
    gcp_pricing_unit: text(get(row, 'usage', 'pricing_unit')),
    gcp_cost_at_list: num(row.cost_at_list),
    gcp_adjustment_description: text(get(row, 'adjustment_info', 'description')),
  }
  const out: Record<string, string>[] = [{ ...base, gcp_line: 'cost', gcp_amount: num(row.cost), gcp_credit_type: '', gcp_credit_name: '', gcp_credit_id: '' }]
  for (const c of list(row.credits)) {
    if (!isObj(c)) continue
    out.push({ ...base, gcp_line: 'credit', gcp_amount: num(c.amount), gcp_cost_at_list: '', gcp_usage_amount_in_pricing_units: '', gcp_credit_type: text(c.type), gcp_credit_name: text(c.full_name ?? c.name), gcp_credit_id: text(c.id) })
  }
  return out.map((r) => GCP_COLUMNS.map((k) => r[k] ?? ''))
}

const quote = (s: string) => (/[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)

export function googleRowsToCsv(rows: unknown[]): Uint8Array {
  const out = [GCP_COLUMNS.join(',')]
  for (const r of rows) if (isObj(r)) for (const l of lines(r)) out.push(l.map(quote).join(','))
  return new TextEncoder().encode(`${out.join('\n')}\n`)
}

/** Newline-delimited JSON (what BigQuery's JSON export writes). Returns null if the first record isn't Google's. */
export function googleJsonToCsv(textData: string): Uint8Array | null {
  const rows: unknown[] = []
  for (const line of textData.split('\n')) {
    const t = line.trim()
    if (!t) continue
    let r: unknown
    try { r = JSON.parse(t) } catch { return null }
    if (!rows.length && !looksLikeGoogle(r)) return null
    rows.push(r)
  }
  return rows.length ? googleRowsToCsv(rows) : null
}

/** A file that starts with "{" (after whitespace): possibly newline-delimited JSON. */
export const looksLikeJson = (b: Uint8Array) => {
  for (let i = 0; i < Math.min(b.length, 64); i++) {
    const c = b[i]!
    if (c === 0x7b) return true
    if (c !== 0x20 && c !== 0x0a && c !== 0x0d && c !== 0x09 && c !== 0xef && c !== 0xbb && c !== 0xbf) return false
  }
  return false
}
