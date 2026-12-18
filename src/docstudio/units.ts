/**
 * Text units: a file's text split into pieces with a location, so rules run on real text and each match can say
 * where it is ("page 3", "header", "sheet Staff, C2", "line 14"). PDF pages also keep a map from the page's text back
 * to PDF.js's text items, so a match can be drawn as a box on the page (handoff §2.3) and, in DS3, removed.
 */
import { decodeText } from './intake'
import { docxReadable, type DocxPart } from './office/docx'
import { xlsxReadable } from './office/xlsx'
import type { DocType } from './types'

export type UnitLocation =
  | { kind: 'text' }
  | { kind: 'paragraph'; part: DocxPart; index: number; file?: string; at?: number }
  | { kind: 'cell'; sheet: string; ref: string; hidden: boolean; hiddenRow?: boolean; hiddenCol?: boolean }
  /** An Excel comment, header or footer. */
  | { kind: 'sheet-note'; sheet: string; what: 'comment' | 'header' | 'footer'; ref: string; hidden: boolean }
  | { kind: 'sheet-name'; sheet: string; hidden: boolean }
  | { kind: 'page'; page: number }
  /** A PDF annotation or form field: its text is found by rules, and the whole box is covered. */
  | { kind: 'annotation'; page: number; subtype: string; rect: Rect }

/** A box as fractions of the page as displayed, origin top-left. */
export type Rect = { x: number; y: number; w: number; h: number }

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

/** What PDF.js reports for an annotation, as much as Document Studio needs. */
export type PdfAnnotation = { subtype?: string; rect?: number[]; fieldValue?: unknown; contentsObj?: { str?: string }; titleObj?: { str?: string }; alternativeText?: string; textContent?: string[]; buttonValue?: unknown; options?: { displayValue?: string }[] }

/**
 * Text units for a page's annotations and form fields (comments, form values, free text). They're found by rules
 * like page text; an accepted match covers the annotation's whole box, since its text has no positions.
 */
export function pdfAnnotationUnits(page: number, annots: PdfAnnotation[], toView: (r: Rect) => Rect): TextUnit[] {
  const out: TextUnit[] = []
  annots.forEach((a, i) => {
    if (a.subtype === 'Link' || a.subtype === 'Popup' || !a.rect) return
    const parts = [a.titleObj?.str, a.contentsObj?.str, typeof a.fieldValue === 'string' ? a.fieldValue : Array.isArray(a.fieldValue) ? a.fieldValue.join(', ') : undefined, a.alternativeText, ...(a.textContent ?? [])]
    const text = [...new Set(parts.filter((p): p is string => !!p && !!p.trim()))].join('\n')
    if (!text) return
    const [x1, y1, x2, y2] = a.rect
    out.push({ id: `p${page}a${i}`, text, location: { kind: 'annotation', page, subtype: a.subtype ?? 'Annotation', rect: toView({ x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) }) } })
  })
  return out
}

export type PageGeometry = { width: number; height: number; toView: (r: Rect) => Rect }
type Viewport = { width: number; height: number; convertToViewportPoint: (x: number, y: number) => number[] }

/** A page's size at scale 1 (PDF points) and a function from PDF-space boxes to fractions of the page as shown. */
export function viewGeometry(vp: Viewport): PageGeometry {
  return {
    width: vp.width, height: vp.height,
    toView: (r) => {
      const [x1, y1] = vp.convertToViewportPoint(r.x, r.y)
      const [x2, y2] = vp.convertToViewportPoint(r.x + r.w, r.y + r.h)
      return { x: Math.min(x1, x2) / vp.width, y: Math.min(y1, y2) / vp.height, w: Math.abs(x2 - x1) / vp.width, h: Math.abs(y2 - y1) / vp.height }
    },
  }
}

/** Everything Document Studio reads from one PDF page: its text, its annotations' text and its geometry. */
export function pdfPageData(n: number, vp: Viewport, items: PdfTextItem[], fonts: Record<string, string>, annots: PdfAnnotation[]): { unit: TextUnit; annots: TextUnit[]; geometry: PageGeometry } {
  const geometry = viewGeometry(vp)
  return { unit: pdfPageUnit(n, items, fonts), annots: pdfAnnotationUnits(n, annots, geometry.toView), geometry }
}

/** The page a unit is on, for PDF page text and annotations. */
export const unitPage = (u: TextUnit) => (u.location.kind === 'page' || u.location.kind === 'annotation' ? u.location.page : undefined)

/* ---------- everything else ---------- */

/**
 * A Word file's paragraphs as Redact reviews them: tracked changes accepted and hidden text removed first (both
 * are removed from the output, and the review says so), text boxes as paragraphs of their own.
 */
export async function docxUnits(bytes: Uint8Array): Promise<TextUnit[]> {
  return (await docxReadable(bytes)).map((p) => ({ id: `${p.part}-${p.index}`, text: p.text, location: { kind: 'paragraph', part: p.part, index: p.index, file: p.file, at: p.at } }))
}

/** A workbook's sheet names, cells, comments, headers and footers; hidden sheets, rows and columns flagged. */
export async function xlsxUnits(bytes: Uint8Array): Promise<TextUnit[]> {
  const out: TextUnit[] = []
  for (const s of await xlsxReadable(bytes)) {
    out.push({ id: `name:${s.sheet}`, text: s.sheet, location: { kind: 'sheet-name', sheet: s.sheet, hidden: s.hidden } })
    for (const c of s.cells) out.push({ id: `${s.sheet}!${c.ref}`, text: c.text, location: { kind: 'cell', sheet: s.sheet, ref: c.ref, hidden: s.hidden, hiddenRow: c.hiddenRow, hiddenCol: c.hiddenCol } })
    s.notes.forEach((n, i) => out.push({ id: `${s.sheet}#${n.what}${i}`, text: n.text, location: { kind: 'sheet-note', sheet: s.sheet, what: n.what, ref: n.ref, hidden: s.hidden } }))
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
  if (l.kind === 'annotation') return `Page ${l.page}, ${l.subtype === 'Widget' ? 'form field' : 'comment or annotation'}`
  if (l.kind === 'cell') return `${l.sheet}, ${l.ref}${l.hidden ? ' (hidden sheet)' : l.hiddenRow ? ' (hidden row)' : l.hiddenCol ? ' (hidden column)' : ''}`
  if (l.kind === 'sheet-note') return `${l.sheet}, ${l.what === 'comment' ? `comment on ${l.ref}` : l.what}${l.hidden ? ' (hidden sheet)' : ''}`
  if (l.kind === 'sheet-name') return `Sheet name${l.hidden ? ' (hidden sheet)' : ''}`
  if (l.kind === 'paragraph') return l.part === 'body' ? `Paragraph ${l.index + 1}` : { header: 'Header', footer: 'Footer', footnote: 'Footnote', endnote: 'Endnote', comment: 'Comment' }[l.part]
  let line = 1
  for (let i = 0; i < offset && i < u.text.length; i++) if (u.text.charCodeAt(i) === 10) line++
  return `Line ${line}`
}
