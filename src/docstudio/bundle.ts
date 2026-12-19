/**
 * Bundle builder (handoff §5): documents in titled sections become one PDF with a cover, an index with page
 * ranges, continuous page numbers or Bates-style numbers on every document page, an optional watermark,
 * bookmarks per section and document, and an evidence manifest (SHA-256 of every source file) as a page and a
 * CSV. pdf-lib only, so it runs the same in tests.
 *
 * Word files: there's no Word layout engine in the browser (and no server), so a Word file goes in as plain
 * text pages. The UI says so and suggests saving it as PDF first for an exact copy.
 */
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from 'pdf-lib'
import {
  addImagePage, baseName, drawVisual, IMAGE_PAGE_DEFAULT, MM, PAGE_SIZES, safeText, setOutline, visualFrame, watermark,
  type ImagePageOptions, type OutlineEntry, type PageSizeName, type Spot,
} from './workbench'

export type BundleDoc = {
  name: string
  kind: 'pdf' | 'png' | 'jpeg' | 'docx'
  bytes: Uint8Array
  /** The title shown in the index and bookmarks (defaults to the file name without its extension). */
  title?: string
  /** A Word file's paragraphs (read by the caller), for plain text pages. */
  paragraphs?: string[]
  /** The file as the reader added it, when `bytes` is a converted copy (a WebP redrawn as PNG): hashed for the manifest. */
  original?: Uint8Array
  /** Steps applied in the studio, e.g. "Redacted (12 items)", for the appendix. */
  steps?: string[]
}
export type BundleSection = { title: string; docs: BundleDoc[] }

export type Numbering =
  | { kind: 'none' }
  | { kind: 'pages'; start: number }
  | { kind: 'bates'; prefix: string; start: number; digits: number }

export type BundleOptions = {
  cover: { title: string; reference: string; date: string; preparedBy: string } | null
  index: boolean
  numbering: Numbering
  numberSpot: Spot
  watermark: string
  /** Add the evidence manifest as the last pages of the bundle (the CSV is always made). */
  manifestPage: boolean
  pageSize: PageSizeName
  images: ImagePageOptions
}
export const BUNDLE_DEFAULT: BundleOptions = {
  cover: { title: '', reference: '', date: '', preparedBy: '' },
  index: true,
  numbering: { kind: 'pages', start: 1 },
  numberSpot: 'bottom-right',
  watermark: '',
  manifestPage: true,
  pageSize: 'A4',
  images: IMAGE_PAGE_DEFAULT,
}

export type ManifestRow = { section: string; title: string; file: string; bytes: number; sha256: string; pages: number; from: string; to: string; steps: string }
export type BundleResult = { bytes: Uint8Array; manifest: ManifestRow[]; csv: string; pages: number }

/** "DSAR-0001" / "12". */
export function pageLabel(n: Numbering, i: number): string {
  if (n.kind === 'pages') return String(n.start + i)
  if (n.kind === 'bates') return `${n.prefix}${String(n.start + i).padStart(Math.max(1, Math.min(12, n.digits)), '0')}`
  return ''
}

export async function sha256(bytes: Uint8Array): Promise<string> {
  const d = await globalThis.crypto.subtle.digest('SHA-256', bytes.slice())
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** The step a redacted output carries, so a bundle can list counts (never values). */
export const redactedStep = (n: number) => `Redacted (${n} item${n === 1 ? '' : 's'})`

/** "Redacted (12 items)" from a file's steps, for the appendix; counts only, never values. */
export function redactedCount(steps: string[] = []): number | null {
  let total: number | null = null
  for (const s of steps) {
    const m = /^Redacted \((\d+) items?\)$/.exec(s)
    if (m) total = (total ?? 0) + Number(m[1])
  }
  return total
}

const csvCell = (v: string | number) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v))
export function manifestCsv(rows: ManifestRow[]): string {
  const head = ['Section', 'Document', 'File name', 'Size (bytes)', 'SHA-256', 'Pages', 'First page', 'Last page', 'Steps in Document Studio']
  return [head, ...rows.map((r) => [r.section, r.title, r.file, r.bytes, r.sha256, r.pages, r.from, r.to, r.steps])].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

/* ---------------------------------------------------------------- simple text layout */

type Fonts = { regular: PDFFont; bold: PDFFont }

function wrap(font: PDFFont, text: string, size: number, width: number): string[] {
  const out: string[] = []
  for (const para of safeText(font, text).split('\n')) {
    let line = ''
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word
      if (font.widthOfTextAtSize(next, size) <= width) { line = next; continue }
      if (line) out.push(line)
      // A single word wider than the line is cut into pieces.
      let w = word
      while (font.widthOfTextAtSize(w, size) > width && w.length > 1) {
        let n = w.length
        while (n > 1 && font.widthOfTextAtSize(w.slice(0, n), size) > width) n--
        out.push(w.slice(0, n)); w = w.slice(n)
      }
      line = w
    }
    out.push(line)
  }
  return out
}

/** A writer that fills A4/Letter pages top to bottom and starts a new page when one is full. */
function writer(doc: PDFDocument, size: [number, number], fonts: Fonts) {
  const margin = 20 * MM
  let page: PDFPage | null = null
  let y = 0
  const pages: PDFPage[] = []
  const newPage = () => { page = doc.addPage(size); pages.push(page); y = size[1] - margin }
  const width = size[0] - 2 * margin
  return {
    pages,
    width,
    margin,
    gap(h: number) { if (!page) newPage(); y -= h },
    text(text: string, o: { size?: number; bold?: boolean; indent?: number; right?: string; color?: number } = {}) {
      const s = o.size ?? 11, font = o.bold ? fonts.bold : fonts.regular, indent = o.indent ?? 0
      const rightW = o.right ? fonts.regular.widthOfTextAtSize(safeText(fonts.regular, o.right), s) + 12 : 0
      const lines = wrap(font, text, s, width - indent - rightW)
      lines.forEach((l, i) => {
        if (!page || y - s * 1.35 < margin) newPage()
        y -= s * 1.35
        page!.drawText(l, { x: margin + indent, y, size: s, font, color: o.color !== undefined ? rgb(o.color, o.color, o.color) : rgb(0, 0, 0) })
        if (o.right && i === 0) page!.drawText(safeText(fonts.regular, o.right), { x: margin + width - rightW + 12, y, size: s, font: fonts.regular })
      })
    },
  }
}

/** A Word file as plain text pages, with its name at the top. */
function textPages(doc: PDFDocument, size: [number, number], fonts: Fonts, title: string, paragraphs: string[]) {
  const w = writer(doc, size, fonts)
  w.text(title, { size: 14, bold: true })
  w.text('Plain text copy of a Word file: formatting, tables and pictures aren’t shown.', { size: 9, color: 0.35 })
  w.gap(8)
  for (const p of paragraphs) { if (p.trim()) w.text(p); w.gap(5) }
  if (!w.pages.length) w.text(' ')
  return w.pages.length
}

/* ---------------------------------------------------------------- build */

type Placed = { section: number; doc: BundleDoc; title: string; first: number; count: number }

export async function buildBundle(sections: BundleSection[], o: BundleOptions): Promise<BundleResult> {
  const docs = sections.flatMap((s) => s.docs)
  if (!docs.length) throw new Error('Add at least one document to a section.')
  const size = [...PAGE_SIZES[o.pageSize]] as [number, number]

  // 1. The documents' pages, in order, in a document of their own (so the cover and index can go in front).
  const content = await PDFDocument.create({ updateMetadata: false })
  const fonts: Fonts = { regular: await content.embedFont(StandardFonts.Helvetica), bold: await content.embedFont(StandardFonts.HelveticaBold) }
  const placed: Placed[] = []
  for (const [si, s] of sections.entries()) {
    for (const d of s.docs) {
      const first = content.getPageCount()
      const title = (d.title ?? '').trim() || baseName(d.name)
      if (d.kind === 'pdf') {
        const src = await PDFDocument.load(d.bytes, { updateMetadata: false })
        for (const p of await content.copyPages(src, src.getPageIndices())) content.addPage(p)
      } else if (d.kind === 'docx') {
        textPages(content, size, fonts, title, d.paragraphs ?? [])
      } else {
        await addImagePage(content, { name: d.name, kind: d.kind, bytes: d.bytes }, { ...o.images, pageSize: o.images.pageSize === 'image' ? 'image' : o.pageSize })
      }
      placed.push({ section: si, doc: d, title, first, count: content.getPageCount() - first })
    }
  }
  const total = content.getPageCount()

  // 2. Numbers on every document page.
  if (o.numbering.kind !== 'none') {
    const m = 10 * MM
    content.getPages().forEach((page, i) => {
      const f = visualFrame(page)
      const label = pageLabel(o.numbering, i)
      const s = 9, w = fonts.bold.widthOfTextAtSize(label, s)
      const [v, h] = o.numberSpot.split('-') as ['top' | 'bottom', 'left' | 'center' | 'right']
      const vx = h === 'left' ? m : h === 'right' ? f.vw - m - w : (f.vw - w) / 2
      const vy = v === 'top' ? f.vh - m - s : m
      // A white plate under the number, so it stays readable over a scan.
      const corners = [f.toUser(vx - 3, vy - 3), f.toUser(vx + w + 3, vy + s + 3)]
      const x = Math.min(corners[0][0], corners[1][0]), y = Math.min(corners[0][1], corners[1][1])
      page.drawRectangle({ x, y, width: Math.abs(corners[0][0] - corners[1][0]), height: Math.abs(corners[0][1] - corners[1][1]), color: rgb(1, 1, 1) })
      drawVisual(page, label, vx, vy, { font: fonts.bold, size: s })
    })
  }
  const range = (p: Placed) => (o.numbering.kind === 'none' ? '' : p.count === 1 ? pageLabel(o.numbering, p.first) : `${pageLabel(o.numbering, p.first)} – ${pageLabel(o.numbering, p.first + p.count - 1)}`)

  // 3. Manifest rows (hashes of the files as they were added).
  const manifest: ManifestRow[] = []
  for (const p of placed) {
    manifest.push({
      section: sections[p.section].title, title: p.title, file: p.doc.name, bytes: (p.doc.original ?? p.doc.bytes).length, sha256: await sha256(p.doc.original ?? p.doc.bytes), pages: p.count,
      from: o.numbering.kind === 'none' ? String(p.first + 1) : pageLabel(o.numbering, p.first),
      to: o.numbering.kind === 'none' ? String(p.first + p.count) : pageLabel(o.numbering, p.first + p.count - 1),
      steps: (p.doc.steps ?? []).join('; '),
    })
  }

  // 4. The finished bundle: cover, index, documents, appendix and manifest.
  const out = await PDFDocument.create({ updateMetadata: false })
  const f2: Fonts = { regular: await out.embedFont(StandardFonts.Helvetica), bold: await out.embedFont(StandardFonts.HelveticaBold) }
  const marks: OutlineEntry[] = []
  if (o.cover) {
    const page = out.addPage(size)
    const c = o.cover
    const t = safeText(f2.bold, c.title.trim() || 'Document bundle')
    let y = size[1] * 0.62
    for (const line of wrap(f2.bold, t, 26, size[0] - 40 * MM)) { page.drawText(line, { x: 20 * MM, y, size: 26, font: f2.bold }); y -= 34 }
    y -= 16
    for (const [k, v] of [['Reference', c.reference], ['Date', c.date], ['Prepared by', c.preparedBy]] as const) {
      if (!v.trim()) continue
      page.drawText(`${k}:`, { x: 20 * MM, y, size: 12, font: f2.bold })
      page.drawText(safeText(f2.regular, v.trim()), { x: 20 * MM + 90, y, size: 12, font: f2.regular })
      y -= 20
    }
    page.drawText(`${placed.length} document${placed.length === 1 ? '' : 's'}, ${total} page${total === 1 ? '' : 's'}`, { x: 20 * MM, y: 20 * MM, size: 10, font: f2.regular, color: rgb(0.35, 0.35, 0.35) })
    marks.push({ title: 'Cover', page: 0 })
  }
  if (o.index) {
    const start = out.getPageCount()
    const w = writer(out, size, f2)
    w.text('Index', { size: 18, bold: true })
    w.gap(6)
    if (o.numbering.kind !== 'none') w.text('Document', { size: 9, color: 0.35, right: 'Pages' })
    let n = 0
    sections.forEach((s, si) => {
      const inSec = placed.filter((p) => p.section === si)
      if (!inSec.length) return
      w.gap(6)
      w.text(`${si + 1}. ${s.title.trim() || `Section ${si + 1}`}`, { bold: true, size: 12 })
      for (const p of inSec) { n++; w.text(`${n}. ${p.title}`, { indent: 14, right: range(p) }) }
    })
    marks.push({ title: 'Index', page: start })
  }
  const front = out.getPageCount()
  for (const p of await out.copyPages(content, content.getPageIndices())) out.addPage(p)
  sections.forEach((s, si) => {
    const inSec = placed.filter((p) => p.section === si)
    if (!inSec.length) return
    marks.push({ title: s.title.trim() || `Section ${si + 1}`, page: front + inSec[0].first, children: inSec.map((p) => ({ title: p.title, page: front + p.first })) })
  })
  const redacted = placed.map((p) => ({ p, n: redactedCount(p.doc.steps) })).filter((x) => x.n !== null)
  if (redacted.length) {
    const start = out.getPageCount()
    const w = writer(out, size, f2)
    w.text('Appendix: redactions', { size: 16, bold: true })
    w.text('Documents redacted in Document Studio before they were added, and how many items were removed from each. The values themselves aren’t listed.', { size: 10, color: 0.3 })
    w.gap(8)
    for (const { p, n } of redacted) w.text(p.title, { right: `${n} item${n === 1 ? '' : 's'}` })
    marks.push({ title: 'Appendix: redactions', page: start })
  }
  if (o.manifestPage) {
    const start = out.getPageCount()
    const w = writer(out, size, f2)
    w.text('Evidence manifest', { size: 16, bold: true })
    w.text('Every source file as it was added, with its SHA-256 hash. Anyone with the original files can recompute the hashes to check they are the same files.', { size: 10, color: 0.3 })
    w.gap(8)
    manifest.forEach((r, i) => {
      w.text(`${i + 1}. ${r.title}`, { bold: true, size: 10, right: r.pages === 1 ? r.from : `${r.from} – ${r.to}` })
      w.text(`${r.file}, ${r.bytes.toLocaleString('en-GB')} bytes, ${r.pages} page${r.pages === 1 ? '' : 's'}`, { size: 9, indent: 14 })
      w.text(`SHA-256 ${r.sha256}`, { size: 8, indent: 14, color: 0.25 })
      w.gap(6)
    })
    marks.push({ title: 'Evidence manifest', page: start })
  }
  setOutline(out, marks)
  if (o.cover?.title.trim()) out.setTitle(o.cover.title.trim())
  let bytes = await out.save({ useObjectStreams: true })
  if (o.watermark.trim()) bytes = await watermark(bytes, { text: o.watermark.trim(), opacity: 0.15, angle: 45, size: 0, pages: { kind: 'all' }, color: 'grey' })
  return { bytes, manifest, csv: manifestCsv(manifest), pages: out.getPageCount() }
}
