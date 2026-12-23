/**
 * Mail merge (handoff §10): the placeholders in a template, which column fills each one, how its values are written,
 * and what to check before making anything. Pure: runs the same in the browser and in tests.
 */
import { safeName } from '../sheet/combine'
import type { Table } from '../sheet/table'

/** {{Field name}}: up to 100 characters, on one line, with no brackets inside. */
export const PLACEHOLDER = /\{\{([^{}\n\t]{1,100})\}\}/g

/** Names match whatever their capitals, spaces and underscores: Word turns "First name" into First_name. */
export const fieldKey = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[\s_\u00a0]+/g, ' ').trim()

/** The placeholders in some text, once each, in order. */
export function placeholders(text: string): string[] {
  const seen = new Map<string, string>()
  for (const m of text.matchAll(PLACEHOLDER)) { const k = fieldKey(m[1]); if (k && !seen.has(k)) seen.set(k, m[1].trim()) }
  return [...seen.values()]
}

/** Text with something that looks like a placeholder but isn't one: {{Name}, {Name}} or {{ left open. */
export function brokenPlaceholders(text: string): string[] {
  const rest = text.replace(PLACEHOLDER, '\u0000')
  return [...rest.matchAll(/\{\{[^{}\u0000\n]{0,30}\}?|\{?[^{}\u0000\n]{0,30}\}\}/g)].map((m) => m[0].trim())
}

export const FORMATS = {
  asis: 'As it is in the data', dateLong: 'Date: 23 December 2026', dateShort: 'Date: 23/12/2026',
  number: 'Number: 1,234.5', pounds: 'Pounds: £1,234.50', upper: 'CAPITALS',
} as const
export type Format = keyof typeof FORMATS

/** What fills a placeholder. `column: null` leaves it blank on purpose; a placeholder with no rule isn't settled yet. */
export type FieldRule = { column: string | null; format: Format; /** Written when the value is empty. */ empty: string }
export type Rules = Record<string, FieldRule>

/** Match placeholders to columns by name. */
export function matchFields(fields: string[], columns: string[]): Rules {
  const by = new Map(columns.map((c) => [fieldKey(c), c]))
  const out: Rules = {}
  for (const f of fields) { const column = by.get(fieldKey(f)); if (column) out[fieldKey(f)] = { column, format: 'asis', empty: '' } }
  return out
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** Intl reads a number given as text exactly, so long amounts aren't rounded on the way through. */
const localised = (n: string, o: Intl.NumberFormatOptions) => new Intl.NumberFormat('en-GB', o).format(n as unknown as number)

/** A value written the chosen way, or null when it isn't that kind of value (so it can be reported and left alone). */
export function formatValue(v: string, f: Format): string | null {
  const t = v.trim()
  if (f === 'asis') return v
  if (f === 'upper') return v.toLocaleUpperCase('en-GB')
  if (f === 'dateLong' || f === 'dateShort') {
    const m = /^(\d{4})-(\d{2})-(\d{2})(?: \d{2}:\d{2}(?::\d{2})?)?$/.exec(t)
    if (!m) return null
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
    const real = new Date(Date.UTC(y, mo - 1, d))
    if (real.getUTCMonth() !== mo - 1 || real.getUTCDate() !== d) return null
    return f === 'dateLong' ? `${d} ${MONTHS[mo - 1]} ${y}` : `${m[3]}/${m[2]}/${m[1]}`
  }
  const plain = /^-?£?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(t) ? t.replace(/[£,]/g, '') : null
  if (plain === null) return null
  return f === 'pounds' ? localised(plain, { style: 'currency', currency: 'GBP' }) : localised(plain, { maximumFractionDigits: 20 })
}

/** Reads one row through the rules. `undefined` means the placeholder isn't settled and stays as it was written. */
export type RowValues = (field: string) => string | undefined

export function rowReader(t: Table, rules: Rules): (row: number) => RowValues {
  const at = new Map(t.columns.map((c, i) => [c, i]))
  return (row) => (field) => {
    const r = rules[fieldKey(field)]
    if (!r) return undefined
    const raw = r.column === null ? '' : t.rows[row]?.[at.get(r.column) ?? -1] ?? ''
    if (raw.trim() === '') return r.empty
    return formatValue(raw, r.format) ?? raw
  }
}

/* ---------- which rows ---------- */

/** Rows to make, leaving out empty ones and any with nothing in the chosen column. */
export function rowsToMake(t: Table, needs: string | null): { rows: number[]; blank: number; left: number } {
  const c = needs === null ? -1 : t.columns.indexOf(needs)
  const rows: number[] = []
  let blank = 0, left = 0
  t.rows.forEach((r, i) => {
    if (r.every((v) => v.trim() === '')) blank++
    else if (c >= 0 && r[c].trim() === '') left++
    else rows.push(i)
  })
  return { rows, blank, left }
}

/* ---------- file names ---------- */

/** One name per row, without the extension: the template's name and the row's value. Repeats get a number. */
export function fileNames(t: Table, rows: number[], base: string, column: string | null): { names: string[]; repeats: number; blanks: number } {
  const c = column === null ? -1 : t.columns.indexOf(column)
  const pad = String(t.rows.length).length
  const seen = new Set<string>()
  let repeats = 0, blanks = 0
  const names = rows.map((r) => {
    const v = c >= 0 ? t.rows[r][c].trim() : ''
    if (c >= 0 && !v) blanks++
    const stem = safeName(v ? `${base}-${v}` : `${base}-row-${String(r + 1).padStart(pad, '0')}`)
    let name = stem
    // Windows and macOS treat Smith and SMITH as the same file.
    for (let n = 2; seen.has(name.toLowerCase()); n++) name = `${stem}-${n}`
    if (name !== stem) repeats++
    seen.add(name.toLowerCase())
    return name
  })
  return { names, repeats, blanks }
}

/* ---------- checks ---------- */

export type Check = { level: 'stop' | 'warn' | 'info'; text: string }
const n = (x: number) => x.toLocaleString('en-GB')
const rowList = (rows: number[]) => `${rows.length === 1 ? 'row' : 'rows'} ${rows.slice(0, 5).map((r) => n(r + 1)).join(', ')}${rows.length > 5 ? ` and ${n(rows.length - 5)} more` : ''}`

/** Everything to look at before making the files (handoff §10). A "stop" has to be settled first. */
export function check(fields: string[], t: Table, rules: Rules, rows: number[]): Check[] {
  const out: Check[] = []
  if (!fields.length) return [{ level: 'stop', text: 'The template has no placeholders. Type them in Word where each value should go, such as {{First name}}, then add the file again.' }]
  if (!rows.length) return [{ level: 'stop', text: 'There are no rows to make.' }]
  const open = fields.filter((f) => !rules[fieldKey(f)] || (rules[fieldKey(f)].column !== null && !t.columns.includes(rules[fieldKey(f)].column!)))
  if (open.length) out.push({ level: 'stop', text: `Choose a column for ${open.map((f) => `{{${f}}}`).join(', ')}, or leave ${open.length === 1 ? 'it' : 'them'} blank on purpose.` })
  for (const f of fields) {
    const r = rules[fieldKey(f)]
    const c = r?.column ? t.columns.indexOf(r.column) : -1
    if (c < 0) continue
    const empty = rows.filter((i) => t.rows[i][c].trim() === '')
    if (empty.length) out.push({ level: 'warn', text: `{{${f}}} is empty in ${rowList(empty)}.${r.empty ? ` “${r.empty}” is written instead.` : ''}` })
    const odd = r.format === 'asis' ? [] : rows.filter((i) => t.rows[i][c].trim() !== '' && formatValue(t.rows[i][c], r.format) === null)
    if (odd.length) out.push({ level: 'warn', text: `{{${f}}} can’t be written as a ${r.format.startsWith('date') ? 'date' : 'number'} in ${rowList(odd)}, such as “${t.rows[odd[0]][c].slice(0, 40)}”, so it stays as it is.${r.format.startsWith('date') ? ' Dates need to be like 2026-12-23: the Spreadsheet workbench can change them.' : ''}` })
  }
  const used = new Set(Object.values(rules).map((r) => r.column))
  const unused = t.columns.filter((c) => !used.has(c))
  if (unused.length) out.push({ level: 'info', text: `Not used in the template: ${unused.slice(0, 8).join(', ')}${unused.length > 8 ? ` and ${unused.length - 8} more` : ''}.` })
  return out
}
