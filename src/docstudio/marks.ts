/**
 * Marks drawn over a page (handoff §7 annotate and sign; §8 uses the same model for screenshots): text, highlights,
 * lines, boxes, arrows, stamps and signatures. Positions are fractions of the page as the reader sees it, from the
 * top left, so the same mark lands in the same place on screen and in the file, whatever the page's rotation.
 * `drawMarks` writes them into the page's own content, so nobody can drag them off again.
 */
import { BlendMode, degrees, LineCapStyle, PDFDocument, rgb, StandardFonts, type PDFFont, type PDFImage } from 'pdf-lib'
import { drawVisual, safeText, visualFrame } from './workbench'

export type MarkColor = 'black' | 'blue' | 'red' | 'green' | 'amber' | 'yellow'
export const MARK_COLORS: Record<MarkColor, { label: string; rgb: [number, number, number] }> = {
  black: { label: 'Black', rgb: [17, 17, 17] },
  blue: { label: 'Blue', rgb: [20, 60, 160] },
  red: { label: 'Red', rgb: [190, 25, 35] },
  green: { label: 'Green', rgb: [20, 115, 60] },
  amber: { label: 'Amber', rgb: [180, 95, 0] },
  yellow: { label: 'Yellow', rgb: [255, 225, 60] },
}
export const cssColor = (c: MarkColor) => `rgb(${MARK_COLORS[c].rgb.join(' ')})`

type Place = { id: string; page: number; x: number; y: number; w: number; h: number; color: MarkColor }
export type Mark = Place & (
  | { kind: 'text'; text: string; size: number }
  | { kind: 'highlight' | 'underline' | 'strike' | 'box' }
  /** From (x, y) to (x + w, y + h); w and h can be negative. */
  | { kind: 'arrow' }
  | { kind: 'stamp'; text: string; sub?: string }
  /** Pen strokes: points as fractions of the mark's own box; `pen` is the line width as a fraction of its height. */
  | { kind: 'ink'; strokes: [number, number][][]; pen: number }
  | { kind: 'image'; image: { kind: 'png' | 'jpeg'; bytes: Uint8Array } }
  /* Pictures only (§8; drawn by picture.ts, never into a PDF page): */
  | { kind: 'callout'; text: string; size: number }
  | { kind: 'step'; n: number }
  /** A solid black box. Safe on a picture, where the pixels underneath are replaced; a PDF page needs Redact. */
  | { kind: 'redact' | 'crop' }
)
export type MarkKind = Mark['kind']

export const MARK_LABEL: Record<MarkKind, string> = {
  text: 'Text', highlight: 'Highlight', underline: 'Underline', strike: 'Strike-through', box: 'Box', arrow: 'Arrow', stamp: 'Stamp', ink: 'Signature', image: 'Signature picture', callout: 'Callout', step: 'Step number', redact: 'Redaction box', crop: 'Crop',
}

/** Text colour that reads on a mark filled with this colour. */
export const onColor = (c: MarkColor) => (c === 'yellow' ? '#111' : '#fff')
/** A callout's padding, as a share of its text size. */
export const CALLOUT_PAD = 0.55

/* ---------- text the standard fonts can draw ---------- */

let fonts: { regular: PDFFont; bold: PDFFont; chars: Set<number> } | null = null
/** Helvetica's measurements, for laying marks out before there's a document to draw on. */
export async function loadMetrics() {
  if (!fonts) {
    const doc = await PDFDocument.create()
    const regular = await doc.embedFont(StandardFonts.Helvetica)
    fonts = { regular, bold: await doc.embedFont(StandardFonts.HelveticaBold), chars: new Set(regular.getCharacterSet()) }
  }
  return fonts
}

/** Characters the PDF's standard font can't draw (Greek, Cyrillic, emoji and so on), so the page can say so before export. */
export async function unsupportedChars(text: string): Promise<string[]> {
  const { chars } = await loadMetrics()
  return [...new Set([...text].filter((c) => !/[\r\n\t]/.test(c) && !chars.has(c.codePointAt(0)!)))]
}

export const LINE = 1.25
/** The size of a text mark in points (it has no box of its own: it's as big as its words). */
export function textExtent(font: PDFFont, text: string, size: number): { w: number; h: number } {
  const lines = text.split(/\r?\n/)
  return { w: Math.max(size, ...lines.map((t) => font.widthOfTextAtSize(safeText(font, t.replace(/\t/g, '    ')), size))), h: size * (LINE * (lines.length - 1) + 1.2) }
}

/** The stamp's text sizes in points: as large as fits its box, with the second line (a date) at half the size. */
export function stampSizes(font: PDFFont, text: string, sub: string | undefined, w: number, h: number): { size: number; subSize: number } {
  const t = safeText(font, text) || ' '
  const byWidth = (w * 0.86) / Math.max(0.01, font.widthOfTextAtSize(t, 1))
  const byHeight = (h * 0.74) / (sub ? 1.65 : 1.05)
  let size = Math.min(byWidth, byHeight)
  if (sub) size = Math.min(size, (w * 0.86) / Math.max(0.01, font.widthOfTextAtSize(safeText(font, sub), 0.5)))
  return { size, subSize: size * 0.5 }
}

/* ---------- drawing ---------- */

/** Line width in points for boxes and arrows, so they look the same on A4 and on a large drawing. */
export const strokeOf = (vw: number) => Math.max(1, vw / 350)

/** The two barbs of an arrow's head, in points, for an arrow ending at (x2, y2). */
export function arrowHead(x1: number, y1: number, x2: number, y2: number, stroke: number): [number, number][] {
  const a = Math.atan2(y2 - y1, x2 - x1)
  const len = Math.min(stroke * 7, Math.hypot(x2 - x1, y2 - y1) * 0.6)
  return [a + Math.PI - 0.5, a + Math.PI + 0.5].map((b) => [x2 + len * Math.cos(b), y2 + len * Math.sin(b)])
}

/** Write the marks into the pages of `doc`. Marks on pages that don't exist are ignored. */
export async function drawMarks(doc: PDFDocument, marks: Mark[]): Promise<void> {
  if (!marks.length) return
  const regular = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const images = new Map<Uint8Array, PDFImage>()
  const pages = doc.getPages()
  for (const m of marks) {
    const page = pages[m.page - 1]
    if (!page) continue
    const f = visualFrame(page)
    const color = rgb(...(MARK_COLORS[m.color].rgb.map((v) => v / 255) as [number, number, number]))
    const x = m.x * f.vw, w = m.w * f.vw, h = m.h * f.vh
    const top = (1 - m.y) * f.vh // measured up from the bottom, as PDF does
    const s = strokeOf(f.vw)
    const user = (px: number, py: number) => { const [ux, uy] = f.toUser(px, py); return { x: ux, y: uy } }
    const line = (x1: number, y1: number, x2: number, y2: number, thickness = s) =>
      page.drawLine({ start: user(x1, y1), end: user(x2, y2), thickness, color, lineCap: LineCapStyle.Round })
    if (m.kind === 'text') {
      m.text.split(/\r?\n/).forEach((t, i) => {
        if (t) drawVisual(page, safeText(regular, t.replace(/\t/g, '    ')), x, top - m.size * (0.95 + i * LINE), { font: regular, size: m.size, color })
      })
    } else if (m.kind === 'highlight') {
      page.drawRectangle({ ...user(x, top - h), width: w, height: h, rotate: degrees(f.rotate), color, blendMode: BlendMode.Multiply })
    } else if (m.kind === 'box') {
      page.drawRectangle({ ...user(x, top - h), width: w, height: h, rotate: degrees(f.rotate), borderColor: color, borderWidth: s })
    } else if (m.kind === 'underline') line(x, top - h, x + w, top - h)
    else if (m.kind === 'strike') line(x, top - h / 2, x + w, top - h / 2)
    else if (m.kind === 'arrow') {
      const x2 = x + w, y2 = top - h
      line(x, top, x2, y2)
      for (const [bx, by] of arrowHead(x, top, x2, y2, s)) line(x2, y2, bx, by)
    } else if (m.kind === 'stamp') {
      page.drawRectangle({ ...user(x, top - h), width: w, height: h, rotate: degrees(f.rotate), borderColor: color, borderWidth: s * 1.5 })
      const { size, subSize } = stampSizes(bold, m.text, m.sub, w, h)
      const centre = (t: string, z: number, y: number) => { const c = safeText(bold, t); drawVisual(page, c, x + (w - bold.widthOfTextAtSize(c, z)) / 2, y, { font: bold, size: z, color }) }
      if (m.sub) {
        centre(m.text, size, top - h / 2 - size * 0.1)
        centre(m.sub, subSize, top - h / 2 - size * 0.1 - subSize * 1.35)
      } else centre(m.text, size, top - h / 2 - size * 0.36)
    } else if (m.kind === 'ink') {
      for (const st of m.strokes) {
        const pts = st.map(([a, b]) => [x + a * w, top - b * h] as const)
        if (pts.length === 1) line(pts[0][0], pts[0][1], pts[0][0] + 0.01, pts[0][1], m.pen * h)
        for (let i = 1; i < pts.length; i++) line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], m.pen * h)
      }
    } else if (m.kind === 'image') {
      let img = images.get(m.image.bytes)
      if (!img) { img = m.image.kind === 'png' ? await doc.embedPng(m.image.bytes) : await doc.embedJpg(m.image.bytes); images.set(m.image.bytes, img) }
      page.drawImage(img, { ...user(x, top - h), width: w, height: h, rotate: degrees(f.rotate) })
    }
  }
}

/* ---------- pen strokes ---------- */

/** Drawn points (any units) → strokes cropped to their own box, with the box's shape (height ÷ width). Null if nothing was drawn. */
export function cropStrokes(raw: [number, number][][]): { strokes: [number, number][][]; ratio: number } | null {
  const pts = raw.flat()
  if (pts.length < 2) return null
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
  const x0 = Math.min(...xs), y0 = Math.min(...ys)
  const w = Math.max(...xs) - x0, h = Math.max(...ys) - y0
  if (Math.max(w, h) < 1e-6) return null
  // A flat line still needs a box with some height (and a vertical one, some width).
  const bw = Math.max(w, h * 0.1), bh = Math.max(h, w * 0.1)
  const ox = x0 - (bw - w) / 2, oy = y0 - (bh - h) / 2
  return { strokes: raw.filter((s) => s.length).map((s) => s.map(([x, y]) => [(x - ox) / bw, (y - oy) / bh])), ratio: bh / bw }
}

/** Drop points closer than `min` to the last kept one: a slow signature can have thousands. */
export function thin(stroke: [number, number][], min: number): [number, number][] {
  const out: [number, number][] = []
  stroke.forEach((p, i) => {
    const last = out[out.length - 1]
    if (!last || i === stroke.length - 1 || Math.hypot(p[0] - last[0], p[1] - last[1]) >= min) out.push(p)
  })
  return out
}
