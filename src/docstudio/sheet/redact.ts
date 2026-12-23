/**
 * Spreadsheet workbench: redact columns (handoff §9), with Redact's own rules (§2). Either every value in a column
 * goes, or only the personal details and secrets the rules find in it. The column's name counts as a nearby word, so
 * a "Passport" or "Date of birth" column is read as one.
 */
import { detect, placeholderPrefix, type TextStyle } from '../detect'
import { DEFAULT_RULES } from '../rules'
import { normalise } from './duplicates'
import type { Table } from './table'

export type { TextStyle }

/** Hands out [EMAIL-1], [EMAIL-2]…: the same value always gets the same one. */
export function numberer() {
  const given = new Map<string, string>()
  const counts = new Map<string, number>()
  return (prefix: string, value: string) => {
    const key = `${prefix}|${value.replace(/\s+/g, ' ').trim().toLowerCase()}`
    let ph = given.get(key)
    if (!ph) { const n = (counts.get(prefix) ?? 0) + 1; counts.set(prefix, n); ph = `[${prefix}-${n}]`; given.set(key, ph) }
    return ph
  }
}

/** Bars are one length for a whole cell, so they don't give away how long the value was. */
const swap = (style: TextStyle, prefix: string, value: string, give: ReturnType<typeof numberer>) => (style === 'bar' ? '██████' : style === 'tag' ? '[REDACTED]' : give(prefix, value))

export const columnPrefix = (name: string) => name.normalize('NFKD').replace(/\p{M}/gu, '').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'VALUE'

export type CellResult = { text: string; removed: string[] }

export function redactCell(column: string, value: string, how: 'whole' | 'rules', style: TextStyle, give: ReturnType<typeof numberer>): CellResult {
  if (!value.trim()) return { text: value, removed: [] }
  if (how === 'whole') return { text: swap(style, columnPrefix(column), value, give), removed: [value] }
  const lead = `${column}: `
  let text = ''
  let at = lead.length
  const removed: string[] = []
  const all = lead + value
  for (const m of detect([{ id: 'c', text: all, location: { kind: 'text' } }], { rules: DEFAULT_RULES })) {
    if (m.end <= at) continue
    const start = Math.max(m.start, at)
    const v = all.slice(start, m.end)
    if (!v.trim()) continue
    text += all.slice(at, start) + swap(style, placeholderPrefix(m.ruleId), v, give)
    removed.push(v)
    at = m.end
  }
  return { text: text + all.slice(at), removed }
}

export type Left = { row: number; col: string; value: string }
const MAX_WORDS = 8

/**
 * Redacted values that are still somewhere else in the table: a name in a Notes column, say. Whole values only,
 * ignoring capitals, accents and punctuation; part of a name, or a nickname, isn't found.
 */
export function leftBehind(t: Table, removed: Iterable<string>, max = 50): { count: number; items: Left[] } {
  const values = new Set<string>()
  let longest = 0
  for (const r of removed) {
    const v = normalise(r)
    if (v.length < 3) continue
    values.add(v)
    longest = Math.max(longest, Math.min(MAX_WORDS, v.split(' ').length))
  }
  const items: Left[] = []
  let count = 0
  if (!values.size) return { count, items }
  const seen = new Map<string, string | null>()
  const find = (cell: string): string | null => {
    const n = normalise(cell)
    if (!n) return null
    if (values.has(n)) return cell
    const words = n.split(' ')
    for (let i = 0; i < words.length; i++) for (let k = 1; k <= longest && i + k <= words.length; k++) { const s = words.slice(i, i + k).join(' '); if (values.has(s)) return s }
    return null
  }
  t.rows.forEach((r, row) => r.forEach((cell, c) => {
    let hit = seen.get(cell)
    if (hit === undefined) seen.set(cell, hit = find(cell))
    if (hit === null) return
    count++
    if (items.length < max) items.push({ row, col: t.columns[c], value: hit })
  }))
  return { count, items }
}
