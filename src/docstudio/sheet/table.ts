/**
 * Spreadsheet workbench (handoff §9): the table every step works on, and reading and writing CSV and Excel.
 *
 * Every cell is text, exactly as the file holds it, so nothing is lost on the way through: leading zeros, long
 * reference numbers and codes such as "1E5" stay as they are. Excel's dates are stored as day numbers, so cells with
 * a date format are read as YYYY-MM-DD. Numbers and dates become real numbers and dates again in an Excel export.
 */
import { colIndex, csvRows, guessDelimiter, unescapeXml } from '../preview'
import { decodeText } from '../intake'
import { openPkg, xlsxSheetList } from '../office/xlsx'
import type { CellValue } from '../../itcal/export/xlsx'

export type Table = { columns: string[]; rows: string[][] }
export type Grid = { rows: string[][]; notes: string[] }

/** Tested at 50,000 rows (handoff §13.5). Above this the browser tab can run out of memory. */
export const MAX_ROWS = 200_000

/* ---------- headers ---------- */

/** Column names from a header row: blanks named by position, repeats numbered, so every step can name one column. */
export function columnNames(header: string[], width: number): string[] {
  const seen = new Set<string>()
  return Array.from({ length: width }, (_, i) => {
    const base = (header[i] ?? '').replace(/\s+/g, ' ').trim() || `Column ${i + 1}`
    let name = base
    for (let n = 2; seen.has(name.toLowerCase()); n++) name = `${base} (${n})`
    seen.add(name.toLowerCase())
    return name
  })
}

/** Raw rows to a table. Short rows are padded; empty rows at the end of the file are dropped. */
export function toTable(grid: string[][], headers = true): Table {
  let end = grid.length
  while (end > 0 && grid[end - 1].every((c) => c === '')) end--
  const used = grid.slice(0, end)
  let width = 0
  for (const r of used) { let w = r.length; while (w > 0 && r[w - 1] === '') w--; if (w > width) width = w }
  const columns = columnNames(headers ? used[0] ?? [] : [], width)
  const rows = (headers ? used.slice(1) : used).map((r) => (r.length === width ? r : Array.from({ length: width }, (_, i) => r[i] ?? '')))
  return { columns, rows }
}

/* ---------- reading ---------- */

export type Loaded = { sheets: { name: string; hidden: boolean }[]; delimiter?: ',' | ';' | '\t'; read: (sheet: number) => Promise<Grid> }

export async function openSpreadsheet(type: string, bytes: Uint8Array): Promise<Loaded> {
  if (type !== 'xlsx') {
    const text = decodeText(bytes)
    const delimiter = guessDelimiter(text)
    return {
      sheets: [{ name: 'CSV', hidden: false }], delimiter,
      read: async () => ({ rows: csvRows(text, Infinity, delimiter).rows, notes: text.includes('\uFFFD') ? ['Some characters couldn’t be read. The file isn’t saved as UTF-8: in Excel, save it as “CSV UTF-8” and add it again.'] : [] }),
    }
  }
  const pkg = await openPkg(bytes)
  const list = await xlsxSheetList(pkg)
  const [wb, stylesXml, stringsXml] = [await pkg.read('xl/workbook.xml'), await pkg.read('xl/styles.xml'), await pkg.read('xl/sharedStrings.xml')]
  const strings = (stringsXml.match(/<si>[\s\S]*?<\/si>|<si\/>/g) ?? []).map(richText)
  const kinds = dateStyles(stylesXml)
  const base1904 = /<workbookPr\b[^>]*\bdate1904="(?:1|true)"/.test(wb)
  return {
    sheets: list.map((s) => ({ name: s.name, hidden: s.hidden })),
    read: async (i) => readSheet(await pkg.read(list[i].path), strings, kinds, base1904),
  }
}

/** Text of a shared or inline string, without the phonetic guide that Japanese files carry beside it. */
const richText = (xml: string) => [...xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unescapeXml(m[1])).join('')

type StyleKind = 'date' | 'time' | 'datetime' | null

/** Built-in number formats that show dates and times (SpreadsheetML, ECMA-376 part 1, 18.8.30). */
const BUILT_IN: Record<number, StyleKind> = { 14: 'date', 15: 'date', 16: 'date', 17: 'date', 18: 'time', 19: 'time', 20: 'time', 21: 'time', 22: 'datetime', 45: 'time', 46: 'time', 47: 'time' }

/** What a number format shows: a date, a time, both or neither. Text in quotes, escapes, colours and locales don't count. */
export function formatKind(code: string): StyleKind {
  const c = code.split(';')[0].replace(/"[^"]*"/g, '').replace(/\\./g, '').replace(/_./g, '').replace(/\*./g, '').replace(/\[(?!h+\]|m+\]|s+\])[^\]]*\]/gi, '').toLowerCase()
  if (/general/.test(c)) return null
  const date = /[yd]/.test(c) || /mmm/.test(c)
  const time = /[hs]/.test(c)
  return date && time ? 'datetime' : date ? 'date' : time ? 'time' : null
}

/** For each cell style number, whether it shows a date. */
export function dateStyles(stylesXml: string): StyleKind[] {
  const custom = new Map<number, string>()
  for (const m of stylesXml.matchAll(/<numFmt\b[^>]*>/g)) custom.set(Number(/numFmtId="(\d+)"/.exec(m[0])?.[1]), unescapeXml(/formatCode="([^"]*)"/.exec(m[0])?.[1] ?? ''))
  const xfs = /<cellXfs\b[\s\S]*?<\/cellXfs>/.exec(stylesXml)?.[0] ?? ''
  return [...xfs.matchAll(/<xf\b[^>]*>/g)].map((m) => {
    const id = Number(/numFmtId="(\d+)"/.exec(m[0])?.[1] ?? 0)
    return custom.has(id) ? formatKind(custom.get(id)!) : BUILT_IN[id] ?? null
  })
}

const two = (n: number) => String(n).padStart(2, '0')

/** An Excel day number as text: 2026-12-22, 2026-12-22 14:05 or 14:05. */
export function serialText(n: number, kind: StyleKind, base1904 = false): string {
  // Excel counts a 29 February 1900 that never happened, so days before 1 March 1900 are one out.
  const secs = Math.round((n - Math.floor(n)) * 86400)
  let day = Math.floor(n) + (secs === 86400 ? 1 : 0)
  const s = secs % 86400
  const time = `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}${s % 60 ? `:${two(s % 60)}` : ''}`
  // A duration of a day or more has no date to show: keep the hours.
  if (kind === 'time' && day >= 1 && day < 367) return `${day * 24 + Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}${s % 60 ? `:${two(s % 60)}` : ''}`
  if (kind === 'time' && day === 0) return time
  if (base1904) day += 1462
  else if (day < 60) day += 1
  const d = new Date(Date.UTC(1899, 11, 30) + day * 86400000)
  if (Number.isNaN(d.getTime())) return String(n)
  const iso = d.toISOString().slice(0, 10)
  return s ? `${iso} ${time}` : iso
}

/** A stored number without binary rounding noise: 0.30000000000000004 → 0.3 (Excel shows 15 digits at most). */
export function numberText(raw: string): string {
  const n = Number(raw)
  if (raw.trim() === '' || !Number.isFinite(n)) return raw
  const short = Number(n.toPrecision(15))
  const s = String(short)
  if (!/e/i.test(s)) return s
  // Very large and very small numbers: written out in full when that's exact, else left as stored.
  return Math.abs(short) >= 1e15 && Math.abs(short) < 1e21 ? BigInt(short).toString() : raw
}

function readSheet(xml: string, strings: string[], kinds: StyleKind[], base1904: boolean): Grid {
  const rows: string[][] = []
  let formulas = 0
  let errors = 0
  let hidden = 0
  const rowRe = /<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g
  for (let m = rowRe.exec(xml); m; m = rowRe.exec(xml)) {
    const at = Number(/\br="(\d+)"/.exec(m[1])?.[1] ?? rows.length + 1) - 1
    if (at > MAX_ROWS) break
    if (/\bhidden="(?:1|true)"/.test(m[1])) hidden++
    while (rows.length < at) rows.push([])
    const row: string[] = []
    const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g
    for (let c = cellRe.exec(m[2] ?? ''); c; c = cellRe.exec(m[2] ?? '')) {
      const attrs = c[1]
      const body = c[2] ?? ''
      const ref = /\br="([A-Z]+)\d+"/.exec(attrs)?.[1]
      const i = ref ? colIndex(ref) : row.length
      const t = /\bt="([^"]+)"/.exec(attrs)?.[1]
      const v = /<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/.exec(body)?.[1]
      if (/<f\b/.test(body)) formulas++
      let text = ''
      if (t === 'inlineStr') text = richText(body)
      else if (v === undefined) text = ''
      else if (t === 's') text = strings[Number(v)] ?? ''
      else if (t === 'b') text = v === '1' ? 'TRUE' : 'FALSE'
      else if (t === 'str') text = unescapeXml(v)
      else if (t === 'e') { text = unescapeXml(v); errors++ }
      else if (t === 'd') text = v.replace(/T00:00:00(?:\.0+)?Z?$/, '').replace('T', ' ')
      else {
        const kind = kinds[Number(/\bs="(\d+)"/.exec(attrs)?.[1] ?? 0)]
        text = kind && Number.isFinite(Number(v)) && Number(v) >= 0 ? serialText(Number(v), kind, base1904) : numberText(v)
      }
      while (row.length < i) row.push('')
      row[i] = text
    }
    rows.push(row)
  }
  const notes: string[] = []
  if (formulas) notes.push(`${formulas.toLocaleString('en-GB')} cell${formulas === 1 ? ' has a formula' : 's have formulas'}. The workbench uses the result Excel last saved, not the formula.`)
  if (errors) notes.push(`${errors.toLocaleString('en-GB')} cell${errors === 1 ? ' holds' : 's hold'} an Excel error such as #N/A, kept as text.`)
  if (hidden) notes.push(`${hidden.toLocaleString('en-GB')} hidden row${hidden === 1 ? ' is' : 's are'} included.`)
  const merged = (xml.match(/<mergeCell\b/g) ?? []).length
  if (merged) notes.push(`${merged.toLocaleString('en-GB')} merged area${merged === 1 ? '' : 's'}: only the first cell has the value. Fill down can repeat it.`)
  return { rows, notes }
}

/* ---------- writing ---------- */

/** Cells a spreadsheet would run as a formula when it opens the CSV (OWASP: CSV injection). Plain numbers are fine. */
export const looksLikeFormula = (v: string) => /^[=+\-@\t\r\n＝＋－＠]/.test(v) && !/^[+-]?[\d\s().,]+%?$/.test(v)
export const countFormulas = (t: Table) => t.rows.reduce((n, r) => n + r.filter(looksLikeFormula).length, 0)

/** CSV with a byte order mark, so Excel reads £ and accents correctly. `guard` puts a ' in front of formula-like cells. */
export function toCsv(t: Table, o: { delimiter?: string; headers?: boolean; guard?: boolean } = {}): string {
  const d = o.delimiter ?? ','
  const q = (v: string) => {
    const s = o.guard && looksLikeFormula(v) ? `'${v}` : v
    return s.includes(d) || /["\r\n]/.test(s) || /^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = t.rows.map((r) => r.map(q).join(d))
  if (o.headers !== false) lines.unshift(t.columns.map(q).join(d))
  return `\uFEFF${lines.join('\r\n')}\r\n`
}

const realDate = (s: string) => { const d = new Date(`${s}T00:00:00Z`); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s }

/** Text back to an Excel value: a plain number or a YYYY-MM-DD date. Anything with a leading zero or over 15 digits stays text. */
export function excelValue(v: string): CellValue {
  if (/^-?(?:0|[1-9]\d{0,14})(?:\.\d+)?$/.test(v) && v.replace(/[-.]/g, '').length <= 15 && v !== '-0') return Number(v)
  if (/^\d{4}-\d{2}-\d{2}$/.test(v) && v >= '1900-03-01' && realDate(v)) return { date: v }
  return v === '' ? null : v
}
