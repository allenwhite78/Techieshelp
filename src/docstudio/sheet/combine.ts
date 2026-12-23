/**
 * Spreadsheet workbench: working with more than one table, and summaries (handoff §9). Match two lists, compare two
 * versions, put files together, take one apart, and group and total. Rules only: near matching counts letters.
 */
import { columnNames, type Table } from './table'
import { normalise, similarPairs, NEAR_LIMIT, type NearOptions } from './duplicates'

const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`
const col = (t: Table, name: string) => t.columns.findIndex((c) => c.toLowerCase() === name.toLowerCase())
const plain = (v: string) => v.replace(/\s+/g, ' ').trim().toLowerCase()
/** Joined key of a row; '' when every part is blank (blank never matches blank). */
const key = (r: string[], cols: number[], norm: (v: string) => string) => { const p = cols.map((c) => norm(r[c] ?? '')); return p.some(Boolean) ? p.join('\u0001') : '' }

/* ---------- match two lists ---------- */

export type MatchOptions = { /** Column in this table, column in the other. */ on: [string, string][]; /** Columns to bring across. */ bring: string[]; near: NearOptions | null }
export type MatchResult = { all: Table; matched: Table; onlyLeft: Table; onlyRight: Table; exact: number; nearly: number; notes: string[] }

/**
 * A lookup without VLOOKUP. Every row here is matched to at most one row there: the first with the same key, or, with
 * near matching, the most alike. A near match says how alike it is, so it can be checked.
 */
export function matchLists(left: Table, right: Table, o: MatchOptions, limit = NEAR_LIMIT): MatchResult | null {
  const [lk, rk] = [o.on.map(([a]) => col(left, a)), o.on.map(([, b]) => col(right, b))]
  const index = new Map<string, number>()
  let repeats = 0
  right.rows.forEach((r, i) => { const k = key(r, rk, plain); if (!k) return; if (index.has(k)) repeats++; else index.set(k, i) })
  const to = new Array<number>(left.rows.length).fill(-1)
  const how = new Array<string>(left.rows.length).fill('')
  let blanks = 0
  let exact = 0
  left.rows.forEach((r, i) => { const k = key(r, lk, plain); if (!k) { blanks++; return } const at = index.get(k); if (at !== undefined) { to[i] = at; how[i] = 'Exact'; exact++ } })

  let nearly = 0
  let ties = 0
  if (o.near) {
    const norm = (r: string[], cols: number[]) => normalise(cols.map((c) => r[c] ?? '').join(' '), o.near!)
    const there = new Map<string, number>()
    right.rows.forEach((r, i) => { const v = norm(r, rk); if (v && !there.has(v)) there.set(v, i) })
    const here = new Map<string, number[]>()
    left.rows.forEach((r, i) => { if (to[i] >= 0) return; const v = norm(r, lk); if (!v) return; const l = here.get(v); if (l) l.push(i); else here.set(v, [i]) })
    const best = new Map<string, { at: number; score: number; tie: boolean }>()
    const offer = (v: string, at: number, score: number) => { const b = best.get(v); if (!b || score > b.score) best.set(v, { at, score, tie: false }); else if (score === b.score && at !== b.at) { b.tie = true; b.at = Math.min(b.at, at) } }
    for (const v of here.keys()) { const at = there.get(v); if (at !== undefined) offer(v, at, 1) }
    const values = [...new Set([...here.keys(), ...there.keys()])]
    const pairs = similarPairs(values, o.near.alike, limit)
    if (!pairs) return null
    for (const [a, b, s] of pairs) {
      const [x, y] = [values[a], values[b]]
      if (here.has(x) && there.has(y)) offer(x, there.get(y)!, s)
      if (here.has(y) && there.has(x)) offer(y, there.get(x)!, s)
    }
    for (const [v, b] of best) for (const i of here.get(v)!) {
      to[i] = b.at; nearly++
      if (b.tie) ties++
      // 1 here means the same once capitals, punctuation or word order are set aside.
      how[i] = `${b.score === 1 ? 'Same words' : `${Math.floor(b.score * 100)}% alike`}${b.tie ? ', more than one' : ''}`
    }
  }

  const bring = o.bring.map((c) => col(right, c)).filter((c) => c >= 0)
  const extra = [...(o.near ? ['Match'] : []), ...bring.map((c) => right.columns[c])]
  const columns = columnNames([...left.columns, ...extra], left.columns.length + extra.length)
  const row = (r: string[], i: number) => [...r, ...(o.near ? [how[i] || 'None'] : []), ...bring.map((c) => (to[i] < 0 ? '' : right.rows[to[i]][c]))]
  const used = new Set(to)
  // A repeat of a key that was matched isn't "only there": the key is in both.
  const usedKeys = new Set([...used].filter((i) => i >= 0).map((i) => key(right.rows[i], rk, plain)))
  const all = left.rows.map(row)
  const notes: string[] = []
  if (repeats) notes.push(`${count(repeats, 'row')} in the other list ${repeats === 1 ? 'repeats' : 'repeat'} an earlier key. The first row with each key was used.`)
  if (blanks) notes.push(`${count(blanks, 'row')} here ${blanks === 1 ? 'has' : 'have'} nothing in the matching column${o.on.length === 1 ? '' : 's'}, so ${blanks === 1 ? 'it wasn’t' : 'they weren’t'} matched.`)
  if (nearly) notes.push(`${count(nearly, 'row')} matched on likeness, not exactly. Check the Match column before you rely on ${nearly === 1 ? 'it' : 'them'}.`)
  if (ties) notes.push(`${count(ties, 'row')} had more than one equally good match, marked “more than one”. The first was used.`)
  return {
    all: { columns, rows: all },
    matched: { columns, rows: all.filter((_, i) => to[i] >= 0) },
    onlyLeft: { columns: left.columns, rows: left.rows.filter((_, i) => to[i] < 0) },
    onlyRight: { columns: right.columns, rows: right.rows.filter((r, i) => !used.has(i) && !usedKeys.has(key(r, rk, plain) || '\u0000')) },
    exact, nearly, notes,
  }
}

/* ---------- compare two versions ---------- */

export type CompareResult = { changed: Table; added: Table; removed: Table; changedRows: number; same: number; notes: string[] }

/** What changed between an old and a new version, row by row, matched on key columns that both have. */
export function compareTables(before: Table, after: Table, on: string[], o: { loose: boolean } = { loose: false }): CompareResult {
  const [bk, ak] = [on.map((c) => col(before, c)), on.map((c) => col(after, c))]
  const shared = before.columns.map((c, i) => [c, i, col(after, c)] as const).filter(([, i, j]) => j >= 0 && !bk.includes(i))
  const eq = (a: string, b: string) => a === b || (o.loose && plain(a) === plain(b))
  // Rows with the same key are paired in order: the second one there with the second one here.
  const index = new Map<string, number[]>()
  before.rows.forEach((r, i) => { const k = key(r, bk, plain); const l = index.get(k); if (l) l.push(i); else index.set(k, [i]) })
  let repeats = 0
  for (const l of index.values()) if (l.length > 1) repeats += l.length - 1
  const seen = new Map<string, number>()
  const paired = new Set<number>()
  const changed: string[][] = []
  const added: string[][] = []
  let changedRows = 0
  let same = 0
  for (const r of after.rows) {
    const k = key(r, ak, plain)
    const n = seen.get(k) ?? 0
    seen.set(k, n + 1)
    if (n && (index.get(k)?.length ?? 0) <= 1) repeats++
    const at = index.get(k)?.[n]
    if (at === undefined) { added.push(r); continue }
    paired.add(at)
    const was = before.rows[at]
    const diff = shared.filter(([, i, j]) => !eq(was[i], r[j]))
    if (!diff.length) { same++; continue }
    changedRows++
    for (const [name, i, j] of diff) changed.push([...ak.map((c) => r[c]), name, was[i], r[j]])
  }
  const onlyOld = before.columns.filter((c) => col(after, c) < 0)
  const onlyNew = after.columns.filter((c) => col(before, c) < 0)
  const notes: string[] = []
  if (onlyOld.length) notes.push(`Only in the old version: ${onlyOld.join(', ')}. ${onlyOld.length === 1 ? 'That column wasn’t' : 'Those columns weren’t'} compared.`)
  if (onlyNew.length) notes.push(`Only in the new version: ${onlyNew.join(', ')}. ${onlyNew.length === 1 ? 'That column wasn’t' : 'Those columns weren’t'} compared.`)
  if (repeats) notes.push(`${count(repeats, 'row')} ${repeats === 1 ? 'shares' : 'share'} a key with another row. They were paired in the order they appear, so check them, or add a column that tells them apart.`)
  return {
    changed: { columns: columnNames([...on, 'Column', 'Before', 'After'], on.length + 3), rows: changed },
    added: { columns: after.columns, rows: added },
    removed: { columns: before.columns, rows: before.rows.filter((_, i) => !paired.has(i)) },
    changedRows, same, notes,
  }
}

/* ---------- put files together, take one apart ---------- */

export function mergeTables(parts: { name: string; table: Table }[], o: { source: boolean }): { table: Table; notes: string[] } {
  const columns: string[] = []
  for (const p of parts) for (const c of p.table.columns) if (!columns.some((x) => x.toLowerCase() === c.toLowerCase())) columns.push(c)
  const notes: string[] = []
  const rows: string[][] = []
  for (const p of parts) {
    const at = columns.map((c) => col(p.table, c))
    const missing = columns.filter((_, i) => at[i] < 0)
    if (missing.length) notes.push(`${p.name} has no ${missing.length > 4 ? `${missing.slice(0, 4).join(', ')} and ${missing.length - 4} more` : missing.join(', ')}. Left blank for its rows.`)
    for (const r of p.table.rows) rows.push([...(o.source ? [p.name] : []), ...at.map((i) => (i < 0 ? '' : r[i]))])
  }
  const all = [...(o.source ? ['Source file'] : []), ...columns]
  return { table: { columns: columnNames(all, all.length), rows }, notes }
}

export const MAX_SPLIT = 500
/** A name Windows, macOS and Linux all accept. */
export function safeName(v: string): string {
  const s = v.replace(/[<>:"/\\|?*\p{Cc}]/gu, '-').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '').slice(0, 80).trim()
  return !s || /^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/i.test(s) ? `_${s || 'blank'}` : s
}
/** One table per value of a column. Capitals and extra spaces don't make a new file. */
export function splitTable(t: Table, name: string): { name: string; value: string; table: Table }[] {
  const c = col(t, name)
  const groups = new Map<string, { value: string; rows: string[][] }>()
  for (const r of t.rows) { const k = plain(r[c]); const g = groups.get(k); if (g) g.rows.push(r); else groups.set(k, { value: r[c].trim(), rows: [r] }) }
  const taken = new Set<string>()
  return [...groups.values()].map((g) => {
    const base = g.value ? safeName(g.value) : 'blank'
    let file = base
    for (let n = 2; taken.has(file.toLowerCase()); n++) file = `${base} (${n})`
    taken.add(file.toLowerCase())
    return { name: file, value: g.value, table: { columns: t.columns, rows: g.rows } }
  })
}

/* ---------- summarise ---------- */

const CURRENCY = /[£$€¥]/
/** A number as people type it: £1,234.50, (12), 5%, -3. Null when it isn't clearly one ("1.234,50", "12/5"). */
export function toNumber(v: string): number | null {
  let s = v.replace(/[\s\u00a0]/g, '')
  const brackets = /^\((.*)\)$/.exec(s)
  if (brackets) s = brackets[1]
  s = s.replace(/^([+\-−]?)[£$€¥]([+\-−]?)/, '$1$2').replace(/[£$€¥]$/, '').replace('−', '-')
  const m = /^([+-]?)(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?|\.\d+)(%?)$/.exec(s)
  if (!m || (brackets && m[1])) return null
  const n = Number(m[2].replace(/,/g, '')) / (m[3] ? 100 : 1)
  return m[1] === '-' || brackets ? -n : n
}
/** Tidy the end of a floating-point result: 0.30000000000000004 → 0.3. */
const neat = (n: number) => String(Number(n.toPrecision(12)))

export type Measure = 'count' | 'sum' | 'average' | 'min' | 'max'
export const MEASURES: { id: Measure; label: string }[] = [{ id: 'count', label: 'Count rows' }, { id: 'sum', label: 'Sum' }, { id: 'average', label: 'Average' }, { id: 'min', label: 'Smallest' }, { id: 'max', label: 'Largest' }]
export type Period = 'value' | 'month' | 'year'
export type SummaryOptions = { by: string[]; measure: Measure; of: string; period: Period; order: 'biggest' | 'name' }
export type Summary = { table: Table; bars: { label: string; value: number }[]; title: string; notes: string[] }

export function summarise(t: Table, o: SummaryOptions): Summary {
  const by = o.by.map((c) => col(t, c))
  const of = o.measure === 'count' ? -1 : col(t, o.of)
  const cut = (v: string) => { const s = v.replace(/\s+/g, ' ').trim(); return o.period !== 'value' && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, o.period === 'month' ? 7 : 4) : s }
  const groups = new Map<string, { names: string[]; n: number; sum: number; min: number; max: number; rows: number }>()
  let unread = 0
  let blank = 0
  const signs = new Set<string>()
  for (const r of t.rows) {
    const names = by.map((c) => cut(r[c]))
    const k = names.map((x) => x.toLowerCase()).join('\u0001')
    let g = groups.get(k)
    if (!g) groups.set(k, g = { names, n: 0, sum: 0, min: Infinity, max: -Infinity, rows: 0 })
    g.rows++
    if (of < 0) continue
    const raw = r[of]
    if (!raw.trim()) { blank++; continue }
    const v = toNumber(raw)
    if (v === null) { unread++; continue }
    const sign = CURRENCY.exec(raw)?.[0]
    if (sign) signs.add(sign)
    g.n++; g.sum += v; if (v < g.min) g.min = v; if (v > g.max) g.max = v
  }
  const value = (g: { n: number; sum: number; min: number; max: number; rows: number }) => (o.measure === 'count' ? g.rows : !g.n ? null : o.measure === 'sum' ? g.sum : o.measure === 'average' ? g.sum / g.n : o.measure === 'min' ? g.min : g.max)
  const list = [...groups.values()].map((g) => ({ g, v: value(g) }))
  const label = (names: string[]) => names.map((x) => x || '(blank)').join(' / ')
  const byName = (a: { g: { names: string[] } }, b: { g: { names: string[] } }) => label(a.g.names).localeCompare(label(b.g.names), 'en-GB', { numeric: true })
  list.sort((a, b) => (o.order === 'name' ? byName(a, b) : (b.v ?? -Infinity) - (a.v ?? -Infinity) || byName(a, b)))
  const what = o.measure === 'count' ? 'Rows' : `${MEASURES.find((m) => m.id === o.measure)!.label} of ${t.columns[of]}`
  const head = [...by.map((c) => t.columns[c]), what, ...(of >= 0 ? ['Rows'] : [])]
  const notes: string[] = []
  if (unread) notes.push(`${count(unread, 'cell')} in ${t.columns[of]} ${unread === 1 ? 'isn’t a number' : 'aren’t numbers'} and ${unread === 1 ? 'was' : 'were'} left out.`)
  if (blank) notes.push(`${count(blank, 'cell')} in ${t.columns[of]} ${blank === 1 ? 'is' : 'are'} blank and ${blank === 1 ? 'was' : 'were'} left out.`)
  if (signs.size > 1) notes.push(`${t.columns[of]} mixes currencies (${[...signs].join(' ')}). They were added as plain numbers, so these figures don’t mean much until you split them.`)
  if (o.period !== 'value' && !t.rows.some((r) => by.some((c) => /^\d{4}-\d{2}-\d{2}/.test(r[c].trim())))) notes.push('No dates were found to group. Use Standardise first, to write them as 2026-12-25.')
  return {
    table: { columns: columnNames(head, head.length), rows: list.map(({ g, v }) => [...g.names, v === null ? '' : neat(v), ...(of >= 0 ? [String(g.rows)] : [])]) },
    bars: list.filter((x) => x.v !== null).map(({ g, v }) => ({ label: label(g.names), value: Number(neat(v!)) })),
    title: `${what} by ${o.by.join(' and ')}${o.period === 'value' ? '' : `, by ${o.period}`}`, notes,
  }
}
