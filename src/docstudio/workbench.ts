/**
 * PDF workbench (handoff §4): organise, merge, split, page numbers and headers, watermarks, lossless compression,
 * images to PDF and document properties. Everything here is pdf-lib on bytes the reader dropped in, so it runs the
 * same in the browser and in tests. Rendering (thumbnails, pages to images, lossy compression) is in the UI, which
 * has PDF.js and a canvas.
 *
 * Not here on purpose: password protection or removal (handoff §4: pdf-lib can't encrypt, and we don't remove other
 * people's passwords).
 */
import {
  degrees, PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber, PDFRef, PDFString, rgb, StandardFonts,
  type PDFFont, type PDFImage, type PDFPage,
} from 'pdf-lib'
import { pruneUnreachable } from './clean'

export type Rotation = 0 | 90 | 180 | 270
export const PAGE_SIZES = { A4: [595.28, 841.89], Letter: [612, 792] } as const
export type PageSizeName = keyof typeof PAGE_SIZES

/* ---------------------------------------------------------------- page ranges */

/**
 * "1-3, 5, 8-" → [[0,1,2],[4],[7,8,9]] for a 10-page file: one group per comma, 0-based, in the order written.
 * "-3" means 1–3 and "8-" means 8 to the end. Throws a plain-English error for anything it can't read.
 */
export function parseRanges(spec: string, total: number): number[][] {
  const groups: number[][] = []
  for (const raw of spec.split(/[,;]/)) {
    const part = raw.trim()
    if (!part) continue
    const m = /^(\d*)\s*(?:[-–]\s*(\d*))?$/.exec(part)
    if (!m || (!m[1] && !m[2] && !part.includes('-') && !part.includes('–'))) throw new Error(`“${part}” isn’t a page or a range like 3-7.`)
    const dash = /[-–]/.test(part)
    const from = m[1] ? Number(m[1]) : 1
    const to = dash ? (m[2] ? Number(m[2]) : total) : from
    if (from < 1 || to < 1) throw new Error('Pages start at 1.')
    if (from > total || to > total) throw new Error(`This file has ${total} page${total === 1 ? '' : 's'}; “${part}” goes past the end.`)
    const step = from <= to ? 1 : -1
    const g: number[] = []
    for (let p = from; step > 0 ? p <= to : p >= to; p += step) g.push(p - 1)
    groups.push(g)
  }
  if (!groups.length) throw new Error('Type the pages, for example 1-3, 5, 8-.')
  return groups
}

/** Which pages a choice applies to, 0-based. */
export type PageChoice = { kind: 'all' } | { kind: 'first' } | { kind: 'odd' } | { kind: 'even' } | { kind: 'ranges'; spec: string }
export function choosePages(c: PageChoice, total: number): number[] {
  const all = Array.from({ length: total }, (_, i) => i)
  if (c.kind === 'all') return all
  if (c.kind === 'first') return total ? [0] : []
  if (c.kind === 'odd') return all.filter((i) => i % 2 === 0)
  if (c.kind === 'even') return all.filter((i) => i % 2 === 1)
  return [...new Set(parseRanges(c.spec, total).flat())].sort((a, b) => a - b)
}

/* ---------------------------------------------------------------- organise */

/** One page of the output: a page from a source file (with a rotation added to its own), or a blank page. */
export type PageOp = { src: number; page: number; rotate: Rotation } | { blank: true; width: number; height: number }

const load = (bytes: Uint8Array) => PDFDocument.load(bytes, { updateMetadata: false })
const save = (doc: PDFDocument) => doc.save({ useObjectStreams: true })

/**
 * A new PDF from pages of one or more source PDFs, in the given order: the result of reordering, rotating,
 * deleting, duplicating, inserting blank pages or extracting. Document properties come from the first source.
 */
export async function organise(sources: Uint8Array[], ops: PageOp[]): Promise<Uint8Array> {
  if (!ops.length) throw new Error('There are no pages left. Keep at least one.')
  const docs = await Promise.all(sources.map(load))
  const out = await PDFDocument.create({ updateMetadata: false })
  copyInfo(docs[0], out)
  for (const op of ops) {
    if ('blank' in op) { out.addPage([op.width, op.height]); continue }
    const [p] = await out.copyPages(docs[op.src], [op.page])
    if (op.rotate) p.setRotation(degrees(((p.getRotation().angle + op.rotate) % 360 + 360) % 360))
    out.addPage(p)
  }
  return save(out)
}

function copyInfo(from: PDFDocument | undefined, to: PDFDocument) {
  if (!from) return
  const t = from.getTitle(), a = from.getAuthor(), s = from.getSubject(), k = from.getKeywords()
  if (t) to.setTitle(t)
  if (a) to.setAuthor(a)
  if (s) to.setSubject(s)
  if (k) to.setKeywords([k])
}

/* ---------------------------------------------------------------- bookmarks (outlines) */

export type OutlineEntry = { title: string; page: number; children?: OutlineEntry[] }

/** Write a bookmark tree (replacing any existing one). Pages are 0-based indexes into the document. */
export function setOutline(doc: PDFDocument, entries: OutlineEntry[]) {
  const ctx = doc.context
  const pages = doc.getPages()
  const root = ctx.obj({ Type: 'Outlines' }) as PDFDict
  const rootRef = ctx.register(root)
  const build = (items: OutlineEntry[], parent: PDFRef): { first?: PDFRef; last?: PDFRef; count: number } => {
    const refs = items.map(() => ctx.nextRef())
    let count = 0
    items.forEach((it, i) => {
      const page = pages[Math.max(0, Math.min(pages.length - 1, it.page))]
      const d = ctx.obj({}) as PDFDict
      d.set(PDFName.of('Title'), PDFHexString.fromText(it.title))
      d.set(PDFName.of('Parent'), parent)
      d.set(PDFName.of('Dest'), ctx.obj([page.ref, PDFName.of('Fit')]))
      if (i > 0) d.set(PDFName.of('Prev'), refs[i - 1])
      if (i < items.length - 1) d.set(PDFName.of('Next'), refs[i + 1])
      if (it.children?.length) {
        const kids = build(it.children, refs[i])
        d.set(PDFName.of('First'), kids.first!)
        d.set(PDFName.of('Last'), kids.last!)
        d.set(PDFName.of('Count'), PDFNumber.of(kids.count))
        count += kids.count
      }
      ctx.assign(refs[i], d)
      count++
    })
    return { first: refs[0], last: refs[refs.length - 1], count }
  }
  const top = build(entries, rootRef)
  if (top.first) { root.set(PDFName.of('First'), top.first); root.set(PDFName.of('Last'), top.last!) }
  root.set(PDFName.of('Count'), PDFNumber.of(top.count))
  doc.catalog.set(PDFName.of('Outlines'), rootRef)
}

/** The top-level bookmarks with the page each opens at (0-based), in document order. Entries without a page are skipped. */
export async function readOutline(bytes: Uint8Array): Promise<OutlineEntry[]> {
  const doc = await load(bytes)
  const pageIndex = new Map(doc.getPages().map((p, i) => [p.ref.toString(), i]))
  const outlines = doc.catalog.lookupMaybe(PDFName.of('Outlines'), PDFDict)
  if (!outlines) return []
  const named = namedDests(doc)
  const out: OutlineEntry[] = []
  const seen = new Set<string>()
  let ref = outlines.get(PDFName.of('First'))
  while (ref instanceof PDFRef && !seen.has(ref.toString()) && out.length < 5000) {
    seen.add(ref.toString())
    const item = doc.context.lookup(ref, PDFDict)
    const title = textOf(item.lookup(PDFName.of('Title')))
    let dest = item.lookup(PDFName.of('Dest'))
    const action = item.lookupMaybe(PDFName.of('A'), PDFDict)
    if (!dest && action && action.lookup(PDFName.of('S')) === PDFName.of('GoTo')) dest = action.lookup(PDFName.of('D'))
    if (dest instanceof PDFName || dest instanceof PDFString || dest instanceof PDFHexString) dest = named(textOf(dest))
    if (dest instanceof PDFDict) dest = dest.lookup(PDFName.of('D'))
    const target = dest instanceof PDFArray ? dest.get(0) : undefined
    const page = target instanceof PDFRef ? pageIndex.get(target.toString()) : undefined
    if (page !== undefined) out.push({ title: title || `Bookmark ${out.length + 1}`, page })
    ref = item.get(PDFName.of('Next'))
  }
  return out
}

function textOf(o: unknown): string {
  if (o instanceof PDFString || o instanceof PDFHexString) return o.decodeText()
  if (o instanceof PDFName) return o.decodeText()
  return ''
}

/** Named destinations: the old /Dests dictionary or the /Names /Dests name tree. */
function namedDests(doc: PDFDocument): (name: string) => PDFArray | PDFDict | undefined {
  const ctx = doc.context
  const old = doc.catalog.lookupMaybe(PDFName.of('Dests'), PDFDict)
  const tree = doc.catalog.lookupMaybe(PDFName.of('Names'), PDFDict)?.lookupMaybe(PDFName.of('Dests'), PDFDict)
  const map = new Map<string, PDFArray | PDFDict>()
  const walk = (node: PDFDict, depth: number) => {
    if (depth > 20) return
    const names = node.lookupMaybe(PDFName.of('Names'), PDFArray)
    if (names) for (let i = 0; i + 1 < names.size(); i += 2) {
      const v = ctx.lookup(names.get(i + 1))
      if (v instanceof PDFArray || v instanceof PDFDict) map.set(textOf(ctx.lookup(names.get(i))), v)
    }
    const kids = node.lookupMaybe(PDFName.of('Kids'), PDFArray)
    if (kids) for (let i = 0; i < kids.size(); i++) { const k = kids.lookup(i); if (k instanceof PDFDict) walk(k, depth + 1) }
  }
  if (tree) walk(tree, 0)
  return (name) => {
    if (map.has(name)) return map.get(name)
    const v = old?.lookup(PDFName.of(name))
    return v instanceof PDFArray || v instanceof PDFDict ? v : undefined
  }
}

/* ---------------------------------------------------------------- images to pages */

export type ImageInput = { name: string; kind: 'png' | 'jpeg'; bytes: Uint8Array }
export type ImagePageOptions = {
  /** A named page size, or 'image' for a page the size of the picture (at 96 dpi). */
  pageSize: PageSizeName | 'image'
  /** Margin in millimetres (named page sizes only). */
  marginMm: number
  /** Turn the page to landscape when the picture is wider than it is tall. */
  autoOrient: boolean
}
export const IMAGE_PAGE_DEFAULT: ImagePageOptions = { pageSize: 'A4', marginMm: 10, autoOrient: true }

export const MM = 72 / 25.4

export async function addImagePage(doc: PDFDocument, img: ImageInput, o: ImagePageOptions): Promise<PDFPage> {
  const embedded: PDFImage = img.kind === 'png' ? await doc.embedPng(img.bytes) : await doc.embedJpg(img.bytes)
  if (o.pageSize === 'image') {
    const w = embedded.width * 0.75, h = embedded.height * 0.75
    const page = doc.addPage([w, h])
    page.drawImage(embedded, { x: 0, y: 0, width: w, height: h })
    return page
  }
  let [pw, ph]: number[] = [...PAGE_SIZES[o.pageSize]]
  if (o.autoOrient && embedded.width > embedded.height) [pw, ph] = [ph, pw]
  const m = Math.max(0, Math.min(50, o.marginMm)) * MM
  const page = doc.addPage([pw, ph])
  // Fit inside the margins, never enlarged past its own size at 96 dpi... unless that leaves it tiny (under a third).
  const natural = { w: embedded.width * 0.75, h: embedded.height * 0.75 }
  const box = { w: pw - 2 * m, h: ph - 2 * m }
  let scale = Math.min(box.w / natural.w, box.h / natural.h)
  if (scale > 1 && natural.w > box.w / 3 && natural.h > box.h / 3) scale = 1
  const w = natural.w * scale, h = natural.h * scale
  page.drawImage(embedded, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h })
  return page
}

/** One page per picture. */
export async function imagesToPdf(images: ImageInput[], o: ImagePageOptions = IMAGE_PAGE_DEFAULT): Promise<Uint8Array> {
  if (!images.length) throw new Error('Add at least one picture.')
  const doc = await PDFDocument.create({ updateMetadata: false })
  for (const img of images) await addImagePage(doc, img, o)
  return save(doc)
}

/* ---------------------------------------------------------------- merge */

export type MergeInput = { name: string } & ({ kind: 'pdf'; bytes: Uint8Array } | ImageInput)

/** "Q3 report.pdf" → "Q3 report". */
export const baseName = (name: string) => name.replace(/\.[^.]+$/, '') || name

/** Several PDFs and pictures into one PDF, in order; optionally a bookmark per source file (opening at its first page). */
export async function merge(items: MergeInput[], o: { bookmarks: boolean; images: ImagePageOptions }): Promise<Uint8Array> {
  if (items.length < 2) throw new Error('Choose at least two files to merge.')
  const out = await PDFDocument.create({ updateMetadata: false })
  const marks: OutlineEntry[] = []
  for (const it of items) {
    const start = out.getPageCount()
    if (it.kind === 'pdf') {
      const src = await load(it.bytes)
      const pages = await out.copyPages(src, src.getPageIndices())
      pages.forEach((p) => out.addPage(p))
    } else {
      await addImagePage(out, it, o.images)
    }
    if (out.getPageCount() > start) marks.push({ title: baseName(it.name), page: start })
  }
  if (o.bookmarks) setOutline(out, marks)
  return save(out)
}

/* ---------------------------------------------------------------- split */

export type SplitMode =
  | { kind: 'ranges'; spec: string }
  | { kind: 'every'; n: number }
  | { kind: 'bookmarks' }
  | { kind: 'size'; mb: number }

export type SplitPart = { label: string; pages: number[]; bytes: Uint8Array }

async function pagesToPdf(src: PDFDocument, pages: number[]): Promise<Uint8Array> {
  const out = await PDFDocument.create({ updateMetadata: false })
  copyInfo(src, out)
  const copied = await out.copyPages(src, pages)
  copied.forEach((p) => out.addPage(p))
  return save(out)
}

const label = (pages: number[]) => (pages.length === 1 ? `page ${pages[0] + 1}` : `pages ${pages[0] + 1}-${pages[pages.length - 1] + 1}`)

/** Split one PDF into several. Every page ends up in exactly one part, except with ranges (which can overlap or leave pages out). */
export async function split(bytes: Uint8Array, mode: SplitMode): Promise<SplitPart[]> {
  const src = await load(bytes)
  const total = src.getPageCount()
  let groups: { label: string; pages: number[] }[]
  if (mode.kind === 'ranges') {
    groups = parseRanges(mode.spec, total).map((g) => ({ label: label(g), pages: g }))
  } else if (mode.kind === 'every') {
    const n = Math.floor(mode.n)
    if (!(n >= 1)) throw new Error('Choose how many pages go in each file (1 or more).')
    groups = []
    for (let i = 0; i < total; i += n) { const g = range(i, Math.min(total, i + n)); groups.push({ label: label(g), pages: g }) }
  } else if (mode.kind === 'bookmarks') {
    const marks = (await readOutline(bytes)).filter((m, i, a) => a.findIndex((x) => x.page === m.page) === i).sort((a, b) => a.page - b.page)
    if (!marks.length) throw new Error('This PDF has no bookmarks to split at.')
    groups = []
    if (marks[0].page > 0) groups.push({ label: 'before the first bookmark', pages: range(0, marks[0].page) })
    marks.forEach((m, i) => groups.push({ label: m.title, pages: range(m.page, i + 1 < marks.length ? marks[i + 1].page : total) }))
  } else {
    if (!(mode.mb > 0)) throw new Error('Choose a size in MB.')
    return splitBySize(src, total, mode.mb * 1048576)
  }
  const parts: SplitPart[] = []
  for (const g of groups) parts.push({ ...g, bytes: await pagesToPdf(src, g.pages) })
  return parts
}

const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

/**
 * Files of roughly the given size: pages are added in order while the file stays under the limit. Each candidate
 * is saved to measure it, so the sizes are real; a single page bigger than the limit gets a file of its own.
 */
async function splitBySize(src: PDFDocument, total: number, limit: number): Promise<SplitPart[]> {
  const parts: SplitPart[] = []
  let start = 0
  while (start < total) {
    let best = await pagesToPdf(src, [start])
    let end = start + 1
    // Grow by doubling, then narrow down, so a 300-page file takes about log2 saves per part, not 300.
    let step = 1
    while (end < total) {
      const tryEnd = Math.min(total, end + step)
      const bytes = await pagesToPdf(src, range(start, tryEnd))
      if (bytes.length > limit) {
        if (step === 1) break
        step = Math.max(1, step >> 1)
        continue
      }
      best = bytes; end = tryEnd; step *= 2
    }
    const pages = range(start, end)
    parts.push({ label: label(pages), pages, bytes: best })
    start = end
  }
  return parts
}

/* ---------------------------------------------------------------- stamping: page numbers, headers, footers */

export type Spot = 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right'
export type StampLine = { spot: Spot; text: string }
export type StampOptions = {
  lines: StampLine[]
  size: number
  /** The number the first numbered page gets. */
  start: number
  /** Leave the first page (a cover) unstamped and out of the count. */
  skipFirst: boolean
  /** Margin from the page edge, in millimetres. */
  marginMm: number
  file: string
  date: string
}
export const STAMP_DEFAULT: Omit<StampOptions, 'file' | 'date'> = { lines: [{ spot: 'bottom-center', text: 'Page {page} of {pages}' }], size: 10, start: 1, skipFirst: false, marginMm: 10 }

/** "Page {page} of {pages}" with the values filled in. {file} and {date} work too. */
export function fillStamp(text: string, v: { page: number; pages: number; file: string; date: string }): string {
  return text.replace(/\{(page|pages|file|date)\}/gi, (_, k: string) => String(v[k.toLowerCase() as keyof typeof v]))
}

/** Text in a standard font: characters it can't draw become "?" rather than failing the whole file. */
export function safeText(font: PDFFont, text: string): string {
  const chars = new Set(font.getCharacterSet())
  return [...text].map((ch) => (chars.has(ch.codePointAt(0)!) ? ch : '?')).join('')
}

/**
 * A page as the reader sees it: width and height after /Rotate, and a function from a point on the visible page
 * (origin bottom-left) to the page's own coordinates, plus the rotation text needs to read the right way up.
 */
export function visualFrame(page: PDFPage) {
  const box = page.getCropBox()
  const r = (((page.getRotation().angle % 360) + 360) % 360) as Rotation
  const W = box.width, H = box.height
  const vw = r % 180 ? H : W, vh = r % 180 ? W : H
  const toUser = (vx: number, vy: number): [number, number] => {
    const [x, y] = r === 0 ? [vx, vy] : r === 90 ? [W - vy, vx] : r === 180 ? [W - vx, H - vy] : [vy, H - vx]
    return [box.x + x, box.y + y]
  }
  return { vw, vh, rotate: r, toUser }
}

/** Draw text with its visual baseline-left at (vx, vy) on the page as seen, turned by `angle` degrees as seen. */
export function drawVisual(page: PDFPage, text: string, vx: number, vy: number, o: { font: PDFFont; size: number; angle?: number; opacity?: number; color?: ReturnType<typeof rgb> }) {
  const f = visualFrame(page)
  const [x, y] = f.toUser(vx, vy)
  page.drawText(text, { x, y, font: o.font, size: o.size, rotate: degrees((o.angle ?? 0) + f.rotate), opacity: o.opacity, color: o.color ?? rgb(0, 0, 0) })
}

/** Page numbers, headers and footers on every page (or every page but the first). */
export async function stamp(bytes: Uint8Array, o: StampOptions): Promise<Uint8Array> {
  const doc = await load(bytes)
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const pages = doc.getPages()
  const first = o.skipFirst ? 1 : 0
  const count = pages.length - first
  const m = Math.max(0, o.marginMm) * MM
  pages.forEach((page, i) => {
    if (i < first) return
    const f = visualFrame(page)
    for (const line of o.lines) {
      const text = safeText(font, fillStamp(line.text, { page: o.start + i - first, pages: o.start + count - 1, file: o.file, date: o.date }))
      if (!text.trim()) continue
      const w = font.widthOfTextAtSize(text, o.size)
      const [v, h] = line.spot.split('-') as ['top' | 'bottom', 'left' | 'center' | 'right']
      const vx = h === 'left' ? m : h === 'right' ? f.vw - m - w : (f.vw - w) / 2
      const vy = v === 'top' ? f.vh - m - font.heightAtSize(o.size, { descender: false }) : m
      drawVisual(page, text, vx, vy, { font, size: o.size })
    }
  })
  return save(doc)
}

/* ---------------------------------------------------------------- watermark */

export type WatermarkOptions = {
  /** Text, or the reader's picture. */
  text?: string
  image?: ImageInput
  /** 0–1. */
  opacity: number
  /** Degrees, anticlockwise, as the page is seen. */
  angle: number
  /** Text size in points; 0 picks one that spans about half the page's diagonal. Pictures span half the page's width. */
  size: number
  pages: PageChoice
  color: 'grey' | 'red'
}
export const WATERMARK_DEFAULT: WatermarkOptions = { text: 'CONFIDENTIAL', opacity: 0.18, angle: 45, size: 0, pages: { kind: 'all' }, color: 'grey' }

export async function watermark(bytes: Uint8Array, o: WatermarkOptions): Promise<Uint8Array> {
  const doc = await load(bytes)
  const pages = doc.getPages()
  const which = choosePages(o.pages, pages.length)
  const font = await doc.embedFont(StandardFonts.HelveticaBold)
  const img = o.image ? (o.image.kind === 'png' ? await doc.embedPng(o.image.bytes) : await doc.embedJpg(o.image.bytes)) : undefined
  const text = o.text ? safeText(font, o.text) : ''
  if (!img && !text.trim()) throw new Error('Type the watermark text or choose a picture.')
  const a = (o.angle * Math.PI) / 180
  const opacity = Math.max(0.02, Math.min(1, o.opacity))
  for (const i of which) {
    const page = pages[i]
    const f = visualFrame(page)
    if (img) {
      const w = f.vw * 0.5, h = (img.height / img.width) * w
      // Centre the picture: its bottom-left corner sits half its size back from the centre, turned with it.
      const vx = f.vw / 2 - (w / 2) * Math.cos(a) + (h / 2) * Math.sin(a)
      const vy = f.vh / 2 - (w / 2) * Math.sin(a) - (h / 2) * Math.cos(a)
      const [x, y] = f.toUser(vx, vy)
      page.drawImage(img, { x, y, width: w, height: h, rotate: degrees(o.angle + f.rotate), opacity })
      continue
    }
    const diag = Math.hypot(f.vw, f.vh)
    const size = o.size > 0 ? o.size : Math.max(12, Math.min(200, (diag * 0.5) / Math.max(1, font.widthOfTextAtSize(text, 1))))
    const w = font.widthOfTextAtSize(text, size), h = font.heightAtSize(size, { descender: false })
    const vx = f.vw / 2 - (w / 2) * Math.cos(a) + (h / 2) * Math.sin(a)
    const vy = f.vh / 2 - (w / 2) * Math.sin(a) - (h / 2) * Math.cos(a)
    drawVisual(page, text, vx, vy, { font, size, angle: o.angle, opacity, color: o.color === 'red' ? rgb(0.75, 0.1, 0.1) : rgb(0.4, 0.4, 0.4) })
  }
  return save(doc)
}

/* ---------------------------------------------------------------- compress (lossless) */

/**
 * Lossless: drop objects nothing refers to and pack the rest into object streams. Nothing on the page changes.
 * Returns the original when that isn't smaller (the page says so rather than offering a bigger file).
 */
export async function compressLossless(bytes: Uint8Array): Promise<{ bytes: Uint8Array; smaller: boolean }> {
  const doc = await load(bytes)
  pruneUnreachable(doc)
  const out = await doc.save({ useObjectStreams: true, updateFieldAppearances: false })
  return out.length < bytes.length ? { bytes: out, smaller: true } : { bytes, smaller: false }
}

/* ---------------------------------------------------------------- properties */

export type Properties = { title: string; author: string; subject: string; keywords: string }

export async function readProperties(bytes: Uint8Array): Promise<Properties> {
  const doc = await load(bytes)
  return { title: doc.getTitle() ?? '', author: doc.getAuthor() ?? '', subject: doc.getSubject() ?? '', keywords: doc.getKeywords() ?? '' }
}

/** Set the four properties; an empty one is removed (not left as an empty string). */
export async function setProperties(bytes: Uint8Array, p: Properties): Promise<Uint8Array> {
  const doc = await load(bytes)
  const infoRef = doc.context.trailerInfo.Info
  const info = infoRef ? doc.context.lookupMaybe(infoRef, PDFDict) : undefined
  const put = (key: string, v: string, set: () => void) => (v.trim() ? set() : info?.delete(PDFName.of(key)))
  put('Title', p.title, () => doc.setTitle(p.title.trim()))
  put('Author', p.author, () => doc.setAuthor(p.author.trim()))
  put('Subject', p.subject, () => doc.setSubject(p.subject.trim()))
  put('Keywords', p.keywords, () => doc.setKeywords([p.keywords.trim()]))
  return save(doc)
}

/** Page count and each page's size as seen (after rotation), for the organiser. */
export async function pageSizes(bytes: Uint8Array): Promise<{ width: number; height: number; rotate: Rotation }[]> {
  const doc = await load(bytes)
  return doc.getPages().map((p) => { const f = visualFrame(p); return { width: f.vw, height: f.vh, rotate: f.rotate } })
}
