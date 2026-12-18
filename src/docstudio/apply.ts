/**
 * Applying redactions and checking the result (handoff §2.4–2.6): text-type files are rewritten in the chosen style;
 * PDFs are rebuilt from page images with an invisible text layer of only the text that wasn't redacted; every output
 * is read back and searched for every redacted value. The browser-only steps (drawing pages and images) live in
 * `ui/apply.ts`; everything here is pure and runs in tests.
 */
import { beginText, endText, popGraphicsState, pushGraphicsState, setCharacterSqueeze, setFontAndSize, setTextRenderingMode, showText, moveText, PDFDocument, StandardFonts, TextRenderingMode } from 'pdf-lib'
import { replaceSpans, type Candidate, type TextStyle } from './detect'
import { labelFor, type LabelMode } from './redact'
import type { Measure, Rect, TextUnit } from './units'

/* ---------- verification ---------- */

/** Values are compared ignoring case and spacing, so "4111 1111 1111 1111" is found as "4111111111111111" too. */
export const normalise = (s: string) => s.toLowerCase().replace(/[\s\u00a0\u200b]+/g, '')

/**
 * The values to look for in the output: every redacted value, except those the reader chose to keep somewhere else
 * in the same file (those are listed, so the check can say why it didn't look for them).
 */
export function valuesToVerify(items: { value: string; accepted: boolean; kind?: string }[]): { check: string[]; keptElsewhere: string[] } {
  const kept = new Set(items.filter((i) => !i.accepted && i.kind !== 'box').map((i) => normalise(i.value)))
  const check = new Map<string, string>()
  const keptElsewhere = new Set<string>()
  for (const i of items) {
    if (!i.accepted || i.kind === 'box') continue
    const n = normalise(i.value)
    if (n.length < 2) continue
    if (kept.has(n)) keptElsewhere.add(i.value)
    else check.set(n, i.value)
  }
  return { check: [...check.values()], keptElsewhere: [...keptElsewhere] }
}

export type Survivor = { value: string; where: string }

const esc = (c: string) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const WORD = /[\p{L}\p{N}]/u

/**
 * A pattern for a value that ignores case and spacing ("4111 1111 1111 1111" also finds "4111111111111111"), and
 * only matches whole words where the value starts or ends with a letter or digit ("Jo" isn't found in "Jones").
 */
export function survivorPattern(value: string): RegExp | null {
  const chars = [...value].filter((c) => !/[\s\u00a0\u200b]/.test(c))
  if (chars.length < 2) return null
  const body = chars.map(esc).join('[\\s\\u00a0\\u200b]*')
  const pre = WORD.test(chars[0]) ? '(?<![\\p{L}\\p{N}])' : ''
  const post = WORD.test(chars[chars.length - 1]) ? '(?![\\p{L}\\p{N}])' : ''
  return new RegExp(pre + body + post, 'iu')
}

/** Every redacted value still present in the output's text, and where. An empty list means the check passed. */
export function findSurvivors(texts: { where: string; text: string }[], values: string[]): Survivor[] {
  const out: Survivor[] = []
  for (const v of values) {
    const re = survivorPattern(v)
    if (!re) continue
    for (const t of texts) if (re.test(t.text)) out.push({ value: v, where: t.where })
  }
  return out
}

/* ---------- text-type files ---------- */

export type ApplySettings = { textStyle: TextStyle; labelMode: LabelMode; codes: string[] }

/** The redacted text of one unit, in the chosen style, sharing placeholder numbers across units. */
export function redactUnitText(unit: TextUnit, matches: (Candidate & { label?: string })[], s: ApplySettings, numbering = new Map<string, string>()): string {
  const spans = matches.filter((m) => m.accepted && m.unitId === unit.id).map((m) => ({ ...m, label: s.labelMode === 'none' ? undefined : labelFor(s.labelMode, s.codes, m.label) }))
  return replaceSpans(unit.text, spans, s.textStyle, numbering)
}

/* ---------- PDF: flatten and rebuild ---------- */

export const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

/** Grow a box a little on every side (fractions of the page), so edges of letters don't show past it. */
export const pad = (r: Rect, px: number, py = px): Rect => ({ x: r.x - px, y: r.y - py, w: r.w + 2 * px, h: r.h + 2 * py })

/** One piece of invisible text for the rebuilt page: PDF points, origin bottom-left. */
export type PdfRun = { text: string; x: number; y: number; size: number; width: number }

/**
 * The text to put back on a rebuilt page, as runs of characters that weren't redacted: a character is left out if
 * it's in a redacted match or any part of it is under a box (drawn by hand, or covering a match).
 */
export function pageRuns(unit: TextUnit, toView: (r: Rect) => Rect, width: number, height: number, redacted: [number, number][], boxes: Rect[], measure?: Measure): PdfRun[] {
  const runs: PdfRun[] = []
  for (const it of unit.pdf?.items ?? []) {
    const len = it.end - it.start
    if (!len || !it.str.trim()) continue
    const full = measure ? measure(it.str, it.font) : 0
    const share = (n: number) => (full > 0 ? measure!(it.str.slice(0, n), it.font) / full : n / len)
    const keep: boolean[] = []
    for (let k = 0; k < len; k++) {
      const c = it.start + k
      if (redacted.some(([s, e]) => c >= s && c < e)) { keep.push(false); continue }
      const x0 = it.x + it.w * share(k), x1 = it.x + it.w * share(k + 1)
      const r = toView({ x: x0, y: it.y - it.h * 0.22, w: Math.max(0.01, x1 - x0), h: it.h * 1.2 })
      keep.push(!boxes.some((b) => overlaps(r, b)))
    }
    let k = 0
    while (k < len) {
      if (!keep[k]) { k++; continue }
      let j = k
      while (j < len && keep[j]) j++
      const text = it.str.slice(k, j)
      if (text.trim()) {
        const p = toView({ x: it.x + it.w * share(k), y: it.y, w: 0, h: 0 })
        runs.push({ text, x: p.x * width, y: (1 - p.y) * height, size: it.h, width: it.w * (share(j) - share(k)) })
      }
      k = j
    }
  }
  return runs
}

export type RebuiltPage = { jpeg: Uint8Array; width: number; height: number; runs: PdfRun[] }

/**
 * A new PDF from page images, each with its invisible text layer (text rendering mode 3: selectable and searchable,
 * never drawn). Nothing else from the original is carried over: no document properties, XMP, annotations, form
 * fields, attachments, JavaScript, bookmarks or layers; pdf-lib's own producer and dates are left out too.
 */
export async function buildPdf(pages: RebuiltPage[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create({ updateMetadata: false })
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const chars = new Set(font.getCharacterSet())
  for (const p of pages) {
    const page = doc.addPage([p.width, p.height])
    const img = await doc.embedJpg(p.jpeg)
    page.drawImage(img, { x: 0, y: 0, width: p.width, height: p.height })
    if (!p.runs.length) continue
    const key = page.node.newFontDictionary('F0', font.ref)
    const ops = [pushGraphicsState(), beginText(), setTextRenderingMode(TextRenderingMode.Invisible)]
    let at = { x: 0, y: 0 }
    for (const r of p.runs) {
      // Helvetica's encoding covers Latin text; other characters become spaces so positions still line up.
      const text = [...r.text].map((ch) => (chars.has(ch.codePointAt(0)!) ? ch : ' ')).join('')
      if (!text.trim() || r.size <= 0) continue
      const natural = font.widthOfTextAtSize(text, r.size)
      const squeeze = natural > 0 && r.width > 0 ? Math.max(10, Math.min(400, (r.width / natural) * 100)) : 100
      ops.push(setFontAndSize(key, r.size), setCharacterSqueeze(squeeze), moveText(r.x - at.x, r.y - at.y), showText(font.encodeText(text)))
      at = { x: r.x, y: r.y }
    }
    ops.push(endText(), popGraphicsState())
    page.pushOperators(...ops)
  }
  return doc.save({ useObjectStreams: true })
}

/* ---------- log and key file (handoff §2.6) ---------- */

export type LogRow = { type: string; rule: string; location: string; label?: string; source: string; value?: string }

const csvCell = (v: string) => (/[",\n\r]/.test(v) || /^[=+\-@]/.test(v) ? `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"` : v)

/**
 * The redaction log as CSV: one row per redaction with its type, rule, location, label and how it was found. No
 * values, unless `withValues` (the key file, which is as sensitive as the original).
 */
export function logCsv(file: string, rows: LogRow[], withValues = false): string {
  const head = ['File', 'Item', 'Type', 'Rule', 'Location', 'Label', 'Found by', ...(withValues ? ['Value'] : [])]
  const lines = rows.map((r, i) => [file, String(i + 1), r.type, r.rule, r.location, r.label ?? '', r.source, ...(withValues ? [r.value ?? ''] : [])].map(csvCell).join(','))
  return [head.join(','), ...lines].join('\r\n') + '\r\n'
}

/** "37 items removed across 12 pages; none found in the output; removed: document properties, 4 comments." */
export function verifiedSummary(n: number, pages: number | undefined, removed: string[], keptElsewhere: number): string {
  const where = pages ? ` across ${pages} page${pages === 1 ? '' : 's'}` : ''
  const parts = [`${n} item${n === 1 ? '' : 's'} removed${where}`, 'none found in the output']
  if (removed.length) parts.push(`removed: ${removed.join(', ')}`)
  if (keptElsewhere) parts.push(`${keptElsewhere} value${keptElsewhere === 1 ? '' : 's'} you kept elsewhere in the file weren’t searched for`)
  return `${parts.join('; ')}.`
}

/** One log for several files (a batch): the same columns, the rows of each file in turn. */
export function batchLogCsv(files: { file: string; rows: LogRow[] }[], withValues = false): string {
  const parts = files.map((f, i) => logCsv(f.file, f.rows, withValues).split('\r\n').slice(i === 0 ? 0 : 1).filter(Boolean).join('\r\n'))
  return parts.filter(Boolean).join('\r\n') + '\r\n'
}

/**
 * The log as a printable PDF (handoff §2.6): the summary, then a table of every redaction with its type, rule,
 * location, label and how it was found. No values. Landscape A4, built with pdf-lib.
 */
export async function logPdf(file: string, rows: LogRow[], summary: string, when = new Date()): Promise<Uint8Array> {
  const doc = await PDFDocument.create({ updateMetadata: false })
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const chars = new Set(font.getCharacterSet())
  const clean = (s: string) => [...s].map((c) => (chars.has(c.codePointAt(0)!) ? c : c === '’' ? "'" : c === '“' || c === '”' ? '"' : '?')).join('')
  const W = 842, H = 595, M = 40
  const cols: [string, number][] = [['#', 30], ['Type', 170], ['Rule', 150], ['Location', 190], ['Label', 90], ['Found by', 120]]
  const fit = (s: string, w: number, f = font, size = 9) => { let t = clean(s); if (f.widthOfTextAtSize(t, size) <= w - 6) return t; while (t && f.widthOfTextAtSize(`${t}...`, size) > w - 6) t = t.slice(0, -1); return `${t}...` }
  let page = doc.addPage([W, H])
  let y = H - M
  const header = () => {
    let x = M
    for (const [h, w] of cols) { page.drawText(h, { x, y, size: 9, font: bold }); x += w }
    y -= 6
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.5 })
    y -= 12
  }
  page.drawText('Redaction log', { x: M, y, size: 16, font: bold }); y -= 20
  page.drawText(fit(`File: ${file}`, W - 2 * M, font, 10), { x: M, y, size: 10, font }); y -= 14
  page.drawText(`Made: ${when.toISOString().slice(0, 16).replace('T', ' ')} UTC, with Techies Help Document Studio in the browser`, { x: M, y, size: 10, font }); y -= 14
  for (const line of wrap(clean(summary), font, 10, W - 2 * M)) { page.drawText(line, { x: M, y, size: 10, font }); y -= 14 }
  page.drawText('Values are not included. Rules can miss unusual formats and can over-match: check the redacted file before sharing it.', { x: M, y, size: 8, font }); y -= 22
  header()
  rows.forEach((r, i) => {
    if (y < M + 10) { page = doc.addPage([W, H]); y = H - M; header() }
    let x = M
    for (const [k, w] of cols) {
      const v = k === '#' ? String(i + 1) : k === 'Type' ? r.type : k === 'Rule' ? r.rule : k === 'Location' ? r.location : k === 'Label' ? r.label ?? '' : r.source
      page.drawText(fit(v, w), { x, y, size: 9, font })
      x += w
    }
    y -= 13
  })
  const pages = doc.getPages()
  pages.forEach((p, i) => p.drawText(`Page ${i + 1} of ${pages.length}`, { x: W - M - 60, y: 20, size: 8, font }))
  return doc.save()
}

function wrap(text: string, font: { widthOfTextAtSize: (t: string, s: number) => number }, size: number, width: number): string[] {
  const out: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word
    if (font.widthOfTextAtSize(next, size) > width && line) { out.push(line); line = word } else line = next
  }
  if (line) out.push(line)
  return out
}
