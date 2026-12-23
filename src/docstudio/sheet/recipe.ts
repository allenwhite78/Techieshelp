/**
 * Spreadsheet workbench: the recipe (handoff §9). Every change is a step that can be undone, saved and run again on
 * next month's file. Steps name columns, not positions, so a file with an extra column still works; a step whose
 * column isn't there is skipped and says so. The original file is never changed.
 */
import { columnNames, type Table } from './table'
import { exactDuplicates } from './duplicates'
import { numberer, redactCell, type CellResult, type TextStyle } from './redact'
import { DATE_OUT, KINDS, PHONE_OUT, standardise, type DateOrder, type DateOut, type Kind, type PhoneOut } from './standardise'

/** `cols: null` means every column. */
export type Step =
  | { type: 'trim'; cols: string[] | null }
  | { type: 'case'; cols: string[]; to: 'upper' | 'lower' | 'sentence' }
  | { type: 'split'; col: string; by: string; keep: boolean }
  | { type: 'join'; cols: string[]; by: string; name: string; keep: boolean }
  | { type: 'replace'; cols: string[] | null; find: string; with: string; pattern: boolean; matchCase: boolean; whole: boolean }
  | { type: 'fill'; cols: string[] }
  | { type: 'empty'; rows: boolean; cols: boolean }
  | { type: 'rename'; col: string; to: string }
  | { type: 'remove'; cols: string[] }
  | { type: 'standardise'; col: string; kind: Kind; order?: DateOrder; dateOut?: DateOut; phoneOut?: PhoneOut }
  | { type: 'dedupe'; cols: string[] | null; keep: 'first' | 'last'; ignoreCase: boolean }
  | { type: 'redact'; cols: string[]; how: 'whole' | 'rules'; style: TextStyle }
  /** Rows picked by hand after a near-duplicate review. Row numbers only make sense for this file, so it's never saved. */
  | { type: 'drop'; rows: number[]; why: string }

export type Problem = { row: number; col: string; value: string; why: string }
export type StepResult = {
  table: Table
  /** Cells changed, rows removed or columns added: what the step says it did. */
  summary: string
  /** Cells left alone because they didn't fit, with the reason. */
  problems: Problem[]
  problemCount: number
  /** Cells this step changed, as `row:column` in the new table (for highlighting). Capped. */
  changed: Set<string>
  skipped?: string
  /** Redact steps only: the values taken out, kept in this tab so the rest of the table can be checked for them. */
  removed?: string[]
  /** Redact steps only: how many things were taken out. */
  items?: number
}
const MAX_PROBLEMS = 200
const MAX_MARKS = 20_000

const n = (x: number, one: string, many = `${one}s`) => `${x.toLocaleString('en-GB')} ${x === 1 ? one : many}`
const list = (cols: string[] | null) => (cols === null ? 'every column' : cols.length > 3 ? `${cols.slice(0, 2).join(', ')} and ${cols.length - 2} more` : cols.join(', '))
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/** What a step does, in words, for the recipe list. */
export function describe(s: Step): string {
  switch (s.type) {
    case 'trim': return `Trim spaces in ${list(s.cols)}`
    case 'case': return `${s.to === 'upper' ? 'CAPITALS' : s.to === 'lower' ? 'Lower case' : 'Sentence case'} in ${list(s.cols)}`
    case 'split': return `Split ${s.col} at ${mark(s.by)}`
    case 'join': return `Join ${list(s.cols)} into ${s.name}`
    case 'replace': return `Replace ${s.pattern ? 'the pattern ' : ''}“${s.find}” with ${s.with ? `“${s.with}”` : 'nothing'} in ${list(s.cols)}`
    case 'fill': return `Fill down ${list(s.cols)}`
    case 'empty': return `Remove empty ${s.rows && s.cols ? 'rows and columns' : s.rows ? 'rows' : 'columns'}`
    case 'rename': return `Rename ${s.col} to ${s.to}`
    case 'remove': return `Remove ${s.cols.length === 1 ? 'the column' : 'the columns'} ${list(s.cols)}`
    case 'standardise': {
      const kind = KINDS.find((k) => k.id === s.kind)!.label
      const as = s.kind === 'date' ? ` as ${DATE_OUT.find((d) => d.id === (s.dateOut ?? 'iso'))!.label.replace(/ \(.*/, '')}, read ${s.order === 'mdy' ? 'month' : 'day'} first`
        : s.kind === 'phone' ? ` as ${PHONE_OUT.find((d) => d.id === (s.phoneOut ?? 'national'))!.label.replace(/ \(.*/, '')}` : ''
      return `${kind} in ${s.col}${as}`
    }
    case 'dedupe': return `Remove exact duplicates by ${list(s.cols)}, keeping the ${s.keep}`
    case 'redact': return s.how === 'whole' ? `Redact everything in ${list(s.cols)}` : `Redact personal details and secrets found in ${list(s.cols)}`
    case 'drop': return s.why
  }
}
export const mark = (d: string) => ({ ' ': 'each space', ',': 'each comma', ';': 'each semicolon', '\n': 'each line break', '\t': 'each tab' })[d] ?? `“${d}”`

/** A find pattern as a RegExp, or why it can't be used. */
export function findRegex(s: Extract<Step, { type: 'replace' }>): RegExp | string {
  if (!s.find) return 'Type something to find.'
  const src = s.pattern ? s.find : s.find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  let re: RegExp
  try { re = new RegExp(s.whole ? `^(?:${src})$` : src, `gu${s.matchCase ? '' : 'i'}`) } catch { return 'That pattern isn’t a valid regular expression.' }
  if (s.pattern && !s.whole && re.test('')) return 'That pattern matches nothing at all, so it would add text everywhere.'
  re.lastIndex = 0
  return re
}

/** Not-so-visible spaces: no-break and thin spaces become ordinary ones; zero-width characters go. */
export const trimCell = (v: string) => v.replace(/[\u200B\u2060\uFEFF\u00AD]/g, '').replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').trim()

const sentence = (v: string) => v.toLocaleLowerCase('en-GB').replace(/^(\P{L}*)(\p{L})/u, (_, p: string, c: string) => p + c.toLocaleUpperCase('en-GB'))

export function applyStep(t: Table, s: Step): StepResult {
  const changed = new Set<string>()
  const problems: Problem[] = []
  let problemCount = 0
  let cells = 0
  const find = (name: string) => t.columns.findIndex((c) => same(c, name))
  const done = (table: Table, summary: string): StepResult => ({ table, summary, problems, problemCount, changed })
  const skip = (why: string): StepResult => ({ table: t, summary: why, problems: [], problemCount: 0, changed: new Set(), skipped: why })
  const missing = (names: string[]) => names.filter((c) => find(c) < 0)
  const need = 'cols' in s && Array.isArray(s.cols) ? s.cols : 'col' in s ? [s.col] : []
  const gone = missing(need)
  if (gone.length) return skip(`Skipped: this file has no column called ${gone.join(' or ')}.`)
  const idx = need.length ? need.map(find) : t.columns.map((_, i) => i)

  /** Rewrite cells one at a time; rows that don't change are shared with the old table. */
  const each = (fn: (v: string, row: number, col: number) => string): Table => ({
    columns: t.columns,
    rows: t.rows.map((r, i) => {
      let out = r
      for (const c of idx) {
        const v = fn(r[c], i, c)
        if (v === r[c]) continue
        if (out === r) out = r.slice()
        out[c] = v
        cells++
        if (changed.size < MAX_MARKS) changed.add(`${i}:${c}`)
      }
      return out
    }),
  })
  const changedCells = (table: Table) => done(table, `${n(cells, 'cell')} changed`)

  switch (s.type) {
    case 'trim': return changedCells(each(trimCell))
    case 'case': return changedCells(each((v) => (s.to === 'upper' ? v.toLocaleUpperCase('en-GB') : s.to === 'lower' ? v.toLocaleLowerCase('en-GB') : sentence(v))))
    case 'replace': {
      const re = findRegex(s)
      if (typeof re === 'string') return skip(re)
      return changedCells(each((v) => (s.pattern ? v.replace(re, s.with) : v.replace(re, () => s.with))))
    }
    case 'fill': {
      const last = new Map<number, string>()
      return changedCells(each((v, _, c) => { if (v.trim()) { last.set(c, v); return v } return last.get(c) ?? v }))
    }
    case 'standardise': {
      const notes = new Map<string, number>()
      const cache = new Map<string, ReturnType<typeof standardise>>()
      const table = each((v, row, c) => {
        let f = cache.get(v)
        if (!f) { f = standardise(s.kind, v, s); cache.set(v, f) }
        if (f.ok) { if (f.note) notes.set(f.note, (notes.get(f.note) ?? 0) + 1); return f.value }
        problemCount++
        if (problems.length < MAX_PROBLEMS) problems.push({ row, col: t.columns[c], value: v, why: f.why })
        return v
      })
      return done(table, [`${n(cells, 'cell')} changed`, problemCount ? `${problemCount.toLocaleString('en-GB')} left as ${problemCount === 1 ? 'it was' : 'they were'}` : '', ...[...notes].map(([k, x]) => `${k}: ${x.toLocaleString('en-GB')}`)].filter(Boolean).join('; '))
    }
    case 'split': {
      if (!s.by) return skip('Choose what to split at.')
      const at = idx[0]
      const parts = t.rows.map((r) => (r[at] === '' ? [] : r[at].split(s.by).map((p) => p.trim())))
      const width = parts.reduce((a, p) => Math.max(a, p.length), 0)
      if (width < 2) return skip(`Nothing to split: ${s.col} never has ${mark(s.by).replace('each ', 'a ')}.`)
      if (width > 50) return skip(`That would make ${width} columns. The most is 50.`)
      const cut = at + (s.keep ? 1 : 0)
      const names = Array.from({ length: width }, (_, i) => `${t.columns[at]} ${i + 1}`)
      const columns = columnNames([...t.columns.slice(0, cut), ...names, ...t.columns.slice(at + 1)], t.columns.length + width - (s.keep ? 0 : 1))
      return done({ columns, rows: t.rows.map((r, i) => [...r.slice(0, cut), ...Array.from({ length: width }, (_, k) => parts[i][k] ?? ''), ...r.slice(at + 1)]) }, `${width} new columns`)
    }
    case 'join': {
      if (idx.length < 2) return skip('Choose at least two columns to join.')
      const first = Math.min(...idx)
      const joined = t.rows.map((r) => idx.map((c) => r[c].trim()).filter(Boolean).join(s.by))
      const keep = (_: unknown, i: number) => s.keep || !idx.includes(i)
      const before = t.columns.slice(0, first).filter(keep)
      const rest = <X,>(a: X[]) => a.filter((x, i) => i >= first && keep(x, i))
      const cols = [...before, s.name.trim() || 'Joined', ...rest(t.columns)]
      return done({ columns: columnNames(cols, cols.length), rows: t.rows.map((r, i) => [...r.slice(0, first), joined[i], ...rest(r)]) }, `1 new column${s.keep ? '' : `, ${n(idx.length, 'column')} removed`}`)
    }
    case 'empty': {
      const rows = s.rows ? t.rows.filter((r) => r.some((v) => v.trim() !== '')) : t.rows
      const keep = t.columns.map((_, c) => !s.cols || rows.some((r) => r[c].trim() !== ''))
      const cut = keep.filter((k) => !k).length
      return done({ columns: t.columns.filter((_, c) => keep[c]), rows: cut ? rows.map((r) => r.filter((_, c) => keep[c])) : rows }, [s.rows ? `${n(t.rows.length - rows.length, 'row')} removed` : '', s.cols ? `${n(cut, 'column')} removed` : ''].filter(Boolean).join(', '))
    }
    case 'rename': {
      const to = s.to.replace(/\s+/g, ' ').trim()
      if (!to) return skip('Type the new name.')
      if (t.columns.some((c, i) => i !== idx[0] && same(c, to))) return skip(`There’s already a column called ${to}.`)
      return done({ columns: t.columns.map((c, i) => (i === idx[0] ? to : c)), rows: t.rows }, '1 column renamed')
    }
    case 'remove': {
      if (!s.cols.length) return skip('Choose a column to remove.')
      if (idx.length >= t.columns.length) return skip('That would remove every column.')
      const cut = new Set(idx)
      return done({ columns: t.columns.filter((_, i) => !cut.has(i)), rows: t.rows.map((r) => r.filter((_, i) => !cut.has(i))) }, `${n(cut.size, 'column')} removed`)
    }
    case 'dedupe': {
      const drop = new Set(exactDuplicates(t.rows, idx, s))
      return done({ columns: t.columns, rows: drop.size ? t.rows.filter((_, i) => !drop.has(i)) : t.rows }, `${n(drop.size, 'row')} removed`)
    }
    case 'redact': {
      if (!s.cols.length) return skip('Choose a column to redact.')
      const give = numberer()
      const cache = new Map<string, CellResult>()
      const removed = new Set<string>()
      let items = 0
      const table = each((v, _, c) => {
        const k = `${c}\u0001${v}`
        let x = cache.get(k)
        if (!x) { x = redactCell(t.columns[c], v, s.how, s.style, give); cache.set(k, x); for (const y of x.removed) removed.add(y) }
        items += x.removed.length
        return x.text
      })
      return { ...done(table, s.how === 'whole' ? `${n(items, 'cell')} redacted` : `${n(items, 'item')} redacted in ${n(cells, 'cell')}`), removed: [...removed], items }
    }
    case 'drop': {
      const drop = new Set(s.rows)
      return done({ columns: t.columns, rows: t.rows.filter((_, i) => !drop.has(i)) }, `${n(drop.size, 'row')} removed`)
    }
  }
}

/** Every step in order; `from` skips work already done (undo and add only touch the end). */
export function runRecipe(start: Table, steps: Step[], done: StepResult[] = [], from = 0): StepResult[] {
  const out = done.slice(0, from)
  for (let i = from; i < steps.length; i++) out.push(applyStep(i ? out[i - 1].table : start, steps[i]))
  return out
}

/* ---------- saving ---------- */

export const RECIPE_FORMAT = 'techieshelp-spreadsheet-recipe'
export type Recipe = { format: typeof RECIPE_FORMAT; version: 1; name: string; steps: Step[] }

/** Steps that make sense for another file: everything but rows picked by hand. */
export const reusable = (steps: Step[]) => steps.filter((s) => s.type !== 'drop')
export const toRecipe = (name: string, steps: Step[]): Recipe => ({ format: RECIPE_FORMAT, version: 1, name: name.trim().slice(0, 80) || 'My recipe', steps: reusable(steps) })
export const recipeJson = (r: Recipe) => JSON.stringify(r, null, 2) + '\n'
export const recipeFileName = (r: Recipe) => `${r.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'spreadsheet'}-recipe.json`

const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.slice(0, max) : null)
const names = (v: unknown) => (Array.isArray(v) && v.length > 0 && v.length <= 500 && v.every((x) => typeof x === 'string' && x) ? (v as string[]).map((x) => x.slice(0, 200)) : null)
const pick = <T extends string>(v: unknown, of: readonly T[]) => (of.includes(v as T) ? (v as T) : null)

/** One step from a file, checked field by field; null if it isn't one we know. */
export function readStep(v: unknown): Step | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  const cols = names(o.cols)
  const all = o.cols === null
  const col = str(o.col)
  switch (o.type) {
    case 'trim': return cols || all ? { type: 'trim', cols } : null
    case 'case': { const to = pick(o.to, ['upper', 'lower', 'sentence']); return cols && to ? { type: 'case', cols, to } : null }
    case 'split': { const by = str(o.by, 20); return col && by ? { type: 'split', col, by, keep: o.keep === true } : null }
    case 'join': { const by = str(o.by, 20); return cols && cols.length > 1 && by !== null ? { type: 'join', cols, by, name: str(o.name) || 'Joined', keep: o.keep === true } : null }
    case 'replace': { const find = str(o.find, 500); return (cols || all) && find ? { type: 'replace', cols, find, with: str(o.with, 500) ?? '', pattern: o.pattern === true, matchCase: o.matchCase === true, whole: o.whole === true } : null }
    case 'fill': return cols ? { type: 'fill', cols } : null
    case 'empty': return o.rows === true || o.cols === true ? { type: 'empty', rows: o.rows === true, cols: o.cols === true } : null
    case 'rename': { const to = str(o.to); return col && to ? { type: 'rename', col, to } : null }
    case 'remove': return cols ? { type: 'remove', cols } : null
    case 'standardise': {
      const kind = pick(o.kind, KINDS.map((k) => k.id))
      if (!col || !kind) return null
      return { type: 'standardise', col, kind, ...(kind === 'date' ? { order: pick(o.order, ['dmy', 'mdy'] as const) ?? 'dmy', dateOut: pick(o.dateOut, DATE_OUT.map((d) => d.id)) ?? 'iso' } : {}), ...(kind === 'phone' ? { phoneOut: pick(o.phoneOut, PHONE_OUT.map((d) => d.id)) ?? 'national' } : {}) }
    }
    case 'dedupe': return cols || all ? { type: 'dedupe', cols, keep: pick(o.keep, ['first', 'last']) ?? 'first', ignoreCase: o.ignoreCase !== false } : null
    case 'redact': return cols ? { type: 'redact', cols, how: pick(o.how, ['whole', 'rules']) ?? 'whole', style: pick(o.style, ['tag', 'placeholder', 'bar']) ?? 'tag' } : null
    default: return null
  }
}

export function readRecipe(text: string): { ok: true; recipe: Recipe; warnings: string[] } | { ok: false; reason: string } {
  let v: unknown
  try { v = JSON.parse(text) } catch { return { ok: false, reason: 'This file isn’t a recipe: it isn’t valid JSON.' } }
  const o = v as Record<string, unknown> | null
  if (!o || typeof o !== 'object' || o.format !== RECIPE_FORMAT || !Array.isArray(o.steps)) return { ok: false, reason: 'This file isn’t a Document Studio spreadsheet recipe.' }
  if (o.version !== 1) return { ok: false, reason: 'This recipe was made by a newer version of Document Studio.' }
  const steps = o.steps.slice(0, 200).map(readStep)
  const good = steps.filter((s): s is Step => s !== null)
  if (!good.length) return { ok: false, reason: 'This recipe has no steps Document Studio can use.' }
  const lost = o.steps.length - good.length
  return { ok: true, recipe: toRecipe(str(o.name, 80) ?? 'My recipe', good), warnings: lost ? [`${n(lost, 'step')} couldn’t be read and ${lost === 1 ? 'was' : 'were'} left out.`] : [] }
}
