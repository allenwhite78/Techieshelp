/**
 * Text units: a file's text split into pieces with a location, so rules run on real text and each match can say
 * where it is ("page 3", "header", "sheet Staff, C2", "line 14"). PDF pages also keep a map from the page's text back
 * to PDF.js's text items, so a match can be drawn as a box on the page (handoff §2.3) and, in DS3, removed.
 */
import { decodeText } from './intake'
import { docxParagraphs, xlsxSheets, type DocxParagraph } from './preview'
import type { DocType } from './types'

export type UnitLocation =
  | { kind: 'text' }
  | { kind: 'paragraph'; part: DocxParagraph['part']; index: number }
  | { kind: 'cell'; sheet: string; ref: string; hidden: boolean }
  | { kind: 'sheet-name'; sheet: string; hidden: boolean }
  | { kind: 'page'; page: number }

export type TextUnit = { id: string; text: string; location: UnitLocation; pdf?: PdfPageMap }

/** One PDF.js text item, as much of it as Document Studio needs. */
export type PdfTextItem = { str: string; hasEOL?: boolean; transform: number[]; width: number; height: number; fontName?: string }
/** For each text item on a page: where its text sits in the page's unit text, and its box in PDF units. */
export type PdfPageMap = { items: { start: number; end: number; x: number; y: number; w: number; h: number; str: string; font?: string }[] }
/** Width of some text in a font family, in any unit (only ratios are used). */
export type Measure = (text: string, font?: string) => number

export const colLetters = (i: number): string => (i < 26 ? String.fromCharCode(65 + i) : colLetters(Math.floor(i / 26) - 1) + String.fromCharCode(65 + (i % 26)))

/* ---------- PDF ---------- */

/**
 * A page's text, joined from PDF.js items: a line break where PDF.js marks one, a space where there's a visible gap
 * between items, nothing where a word was split across items. Keeps each item's place for drawing boxes.
 */
export function pdfPageUnit(page: number, items: PdfTextItem[], fonts: Record<string, string> = {}): TextUnit {
  let text = ''
  const map: PdfPageMap['items'] = []
  items.forEach((it, i) => {
    const [a, b, , d, e, f] = it.transform
    const h = it.height || Math.hypot(b, d) || Math.abs(a)
    const start = text.length
    text += it.str
    map.push({ start, end: text.length, x: e, y: f, w: it.width, h, str: it.str, font: it.fontName ? fonts[it.fontName] : undefined })
    const next = items[i + 1]
    if (it.hasEOL) text += '\n'
    else if (next && it.str && next.str) {
      const gap = next.transform[4] - (e + it.width)
      const sameLine = Math.abs(next.transform[5] - f) < h * 0.5
      if (!sameLine) text += '\n'
      else if (gap > h * 0.15 && !/\s$/.test(it.str) && !/^\s/.test(next.str)) text += ' '
    }
  })
  return { id: `p${page}`, text, location: { kind: 'page', page }, pdf: { items: map } }
}

/**
 * Boxes (PDF units, origin bottom-left) covering characters start–end of a page unit. Within an item, a character's
 * place is its share of the item's width: measured in a similar font when `measure` is given (the browser's canvas),
 * otherwise spread evenly. Close enough to highlight; DS3 pads boxes before burning them in.
 */
export function pdfRects(unit: TextUnit, start: number, end: number, measure?: Measure): { x: number; y: number; w: number; h: number }[] {
  const out: { x: number; y: number; w: number; h: number }[] = []
  for (const it of unit.pdf?.items ?? []) {
    const s = Math.max(start, it.start), e = Math.min(end, it.end)
    if (s >= e) continue
    const len = it.end - it.start || 1
    const full = measure ? measure(it.str, it.font) : 0
    const share = (n: number) => (full > 0 ? measure!(it.str.slice(0, n), it.font) / full : n / len)
    const x = it.x + it.w * share(s - it.start)
    const w = it.w * (share(e - it.start) - share(s - it.start))
    // Text sits on its baseline; descenders go about a fifth of the size below it.
    out.push({ x, y: it.y - it.h * 0.22, w, h: it.h * 1.2 })
  }
  return out
}

/* ---------- everything else ---------- */

export async function docxUnits(bytes: Uint8Array): Promise<TextUnit[]> {
  const ps = await docxParagraphs(bytes)
  const seen = new Map<string, number>()
  return ps.map((p) => {
    const index = seen.get(p.part) ?? 0
    seen.set(p.part, index + 1)
    return { id: `${p.part}-${index}`, text: p.text, location: { kind: 'paragraph', part: p.part, index } }
  })
}

export async function xlsxUnits(bytes: Uint8Array): Promise<TextUnit[]> {
  const out: TextUnit[] = []
  for (const s of await xlsxSheets(bytes, Infinity)) {
    out.push({ id: `name:${s.name}`, text: s.name, location: { kind: 'sheet-name', sheet: s.name, hidden: s.hidden } })
    s.rows.forEach((row, r) => row.forEach((v, c) => {
      if (!v) return
      const ref = `${colLetters(c)}${r + 1}`
      out.push({ id: `${s.name}!${ref}`, text: v, location: { kind: 'cell', sheet: s.name, ref, hidden: s.hidden } })
    }))
  }
  return out
}

/** Units for every type that isn't a PDF or an image (those need PDF.js or manual boxes, handled in the UI). */
export async function unitsFor(type: DocType, bytes: Uint8Array): Promise<TextUnit[]> {
  if (type === 'docx') return docxUnits(bytes)
  if (type === 'xlsx') return xlsxUnits(bytes)
  if (type === 'csv' || type === 'text' || type === 'eml' || type === 'json' || type === 'markdown') return [{ id: 'text', text: decodeText(bytes), location: { kind: 'text' } }]
  return []
}

/** "Line 14", "Page 3", "Header", "Sheet Staff, C2 (hidden sheet)" for the side list. */
export function describeLocation(u: TextUnit, offset = 0): string {
  const l = u.location
  if (l.kind === 'page') return `Page ${l.page}`
  if (l.kind === 'cell') return `${l.sheet}, ${l.ref}${l.hidden ? ' (hidden sheet)' : ''}`
  if (l.kind === 'sheet-name') return `Sheet name${l.hidden ? ' (hidden sheet)' : ''}`
  if (l.kind === 'paragraph') return l.part === 'body' ? `Paragraph ${l.index + 1}` : { header: 'Header', footer: 'Footer', footnote: 'Footnote', endnote: 'Endnote', comment: 'Comment' }[l.part]
  let line = 1
  for (let i = 0; i < offset && i < u.text.length; i++) if (u.text.charCodeAt(i) === 10) line++
  return `Line ${line}`
}
