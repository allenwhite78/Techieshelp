/**
 * A small Markdown reader for the export buttons. It understands what the tools write and no more:
 * headings, paragraphs, bullet and numbered lists, pipe tables, code blocks, quotes, rules, and inline
 * bold, italic, code and links. Pure, so it is tested without a browser.
 */

export type Run = { text: string; bold?: boolean; italic?: boolean; code?: boolean; href?: string }
export type Align = 'left' | 'center' | 'right'
export type Block =
  | { type: 'heading'; level: number; text: string }
  | { type: 'para'; text: string }
  | { type: 'list'; ordered: boolean; items: { text: string; depth: number }[] }
  | { type: 'table'; header: string[]; align: Align[]; rows: string[][] }
  | { type: 'code'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'hr' }

const isTableRow = (l: string) => /^\s*\|.*\|\s*$/.test(l)
const isDivider = (l: string) => /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(l) && l.includes("-")
const LIST = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/

export function splitRow(line: string): string[] {
  const t = line.trim().replace(/^\|/, '').replace(/\|$/, '')
  const cells: string[] = []
  let cur = ''
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '\\' && t[i + 1] === '|') { cur += '|'; i++; continue }
    if (t[i] === '|') { cells.push(cur.trim()); cur = ''; continue }
    cur += t[i]
  }
  cells.push(cur.trim())
  return cells
}

export function parseMarkdown(md: string): Block[] {
  const lines = md.replace(/\r\n?/g, '\n').split('\n')
  const out: Block[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) { i++; continue }
    const fence = line.match(/^\s*(```|~~~)/)
    if (fence) {
      const buf: string[] = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith(fence[1])) buf.push(lines[i++])
      i++
      out.push({ type: 'code', text: buf.join('\n') })
      continue
    }
    const h = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/)
    if (h) { out.push({ type: 'heading', level: h[1].length, text: h[2] }); i++; continue }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { out.push({ type: 'hr' }); i++; continue }
    if (isTableRow(line) && i + 1 < lines.length && isDivider(lines[i + 1])) {
      const header = splitRow(line)
      const align: Align[] = splitRow(lines[i + 1]).map((c) => (c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : 'left'))
      i += 2
      const rows: string[][] = []
      while (i < lines.length && isTableRow(lines[i])) {
        const r = splitRow(lines[i++])
        rows.push(header.map((_, k) => r[k] ?? ''))
      }
      out.push({ type: 'table', header, align: header.map((_, k) => align[k] ?? 'left'), rows })
      continue
    }
    if (/^\s*>/.test(line)) {
      const buf: string[] = []
      while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ''))
      out.push({ type: 'quote', text: buf.join(' ').trim() })
      continue
    }
    const li = line.match(LIST)
    if (li) {
      const ordered = /\d/.test(li[2])
      const items: { text: string; depth: number }[] = []
      while (i < lines.length) {
        const m = lines[i].match(LIST)
        if (m && !m[1] && /\d/.test(m[2]) !== ordered) break
        if (m) { items.push({ text: m[3], depth: Math.min(3, Math.floor(m[1].replace(/\t/g, '  ').length / 2)) }); i++; continue }
        // A wrapped continuation line belongs to the item above it.
        if (lines[i].trim() && /^\s{2,}\S/.test(lines[i]) && items.length) { items[items.length - 1].text += ' ' + lines[i].trim(); i++; continue }
        break
      }
      out.push({ type: 'list', ordered, items })
      continue
    }
    // Two trailing spaces or a backslash is a hard line break, kept as "\n".
    const brk = (l: string) => /( {2,}|\\)$/.test(l)
    let text = line.trim().replace(/\\$/, '')
    let prev = line
    i++
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|\s*>|\s*```|\s*~~~)/.test(lines[i]) && !LIST.test(lines[i]) && !(isTableRow(lines[i]) && isDivider(lines[i + 1] ?? ''))) {
      text += (brk(prev) ? '\n' : ' ') + lines[i].trim().replace(/\\$/, '')
      prev = lines[i++]
    }
    out.push({ type: 'para', text })
  }
  return out
}

/** Inline Markdown to runs: **bold**, *italic* or _italic_, `code` and [text](url). */
export function parseInline(text: string): Run[] {
  const runs: Run[] = []
  const re = /(\*\*|__)(.+?)\1|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?!\*)|(?<!\w)_(?!\s)(.+?)(?<!\s)_(?!\w)/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    if (m.index > last) runs.push({ text: text.slice(last, m.index) })
    if (m[2] !== undefined) for (const r of parseInline(m[2])) runs.push({ ...r, bold: true })
    else if (m[3] !== undefined) runs.push({ text: m[3], code: true })
    else if (m[4] !== undefined) runs.push({ text: m[4], href: m[5] })
    else for (const r of parseInline(m[6] ?? m[7])) runs.push({ ...r, italic: true })
    last = m.index + m[0].length
  }
  if (last < text.length) runs.push({ text: text.slice(last) })
  return runs.filter((r) => r.text)
}

/** Plain text of an inline string, with the Markdown marks removed. */
export const plain = (text: string) => parseInline(text).map((r) => r.text).join('')

/** The document title: the first level-1 heading, else the first heading, else the fallback. */
export function titleOf(blocks: Block[], fallback: string): string {
  const h = blocks.find((b) => b.type === 'heading' && b.level === 1) ?? blocks.find((b) => b.type === 'heading')
  return h && h.type === 'heading' ? plain(h.text) : fallback
}

/** A safe file stem from a filename such as "raci.md". */
export const stem = (filename: string) => filename.replace(/\.[a-z0-9]+$/i, '') || 'export'

/**
 * Column widths for a table in any unit: every column gets room for its longest word (so "£420,000" or
 * "Engineer" never breaks), then the rest is shared by how much text each column holds.
 * `perChar` is the width of one character and `pad` the cell padding, in the same unit as `total`.
 */
export function colWidths(rows: string[][], total: number, perChar: number, pad: number): number[] {
  const cols = rows[0]?.length ?? 0
  const cells = (k: number) => rows.map((r) => plain(r[k] ?? '').replace(/\n/g, ' '))
  const floor = Array.from({ length: cols }, (_, k) => Math.max(3, ...cells(k).flatMap((c) => c.split(/\s+/).map((w) => w.length))) * perChar + pad)
  const want = Array.from({ length: cols }, (_, k) => Math.min(60, Math.max(...cells(k).map((c) => c.length))) * perChar + pad)
  const minSum = floor.reduce((a, x) => a + x, 0)
  if (minSum >= total) return floor.map((f) => (f / minSum) * total)
  const extra = want.map((w, k) => Math.max(0, w - floor[k]))
  const extraSum = extra.reduce((a, x) => a + x, 0)
  const spare = total - minSum
  if (extraSum <= spare) {
    // Everything fits on one line: share the leftover in proportion to width wanted.
    const wantSum = want.reduce((a, x) => a + x, 0)
    return want.map((w) => (w / wantSum) * total)
  }
  return floor.map((f, k) => f + (extra[k] / extraSum) * spare)
}
