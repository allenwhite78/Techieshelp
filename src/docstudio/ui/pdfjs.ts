'use client'
/**
 * Loads PDF.js on demand (only when a PDF is opened) with its worker and data from our own origin
 * (`/engines/pdfjs/<version>/`, copied by scripts/pdfjs-assets.mjs). No CDN, no scripting, no eval.
 */
import { PDFJS_BASE, PDFJS_OPTIONS } from '../pdfjs-config'
import { pdfPageData, type Measure, type PageGeometry, type PdfAnnotation, type PdfTextItem, type TextUnit } from '../units'

type PdfJs = typeof import('pdfjs-dist')
let lib: Promise<PdfJs> | null = null

export function loadPdfJs(): Promise<PdfJs> {
  lib ??= import('pdfjs-dist').then((m) => {
    m.GlobalWorkerOptions.workerSrc = `${PDFJS_BASE}/pdf.worker.min.mjs`
    return m
  })
  return lib
}

/**
 * Open a PDF from bytes. PDF.js takes ownership of the buffer it's given, so it gets a copy. Call `close()` when
 * done: it ends the loading task and frees the worker's copy of the document.
 */
export async function openPdf(bytes: Uint8Array) {
  const pdfjs = await loadPdfJs()
  const task = pdfjs.getDocument({ ...PDFJS_OPTIONS, data: bytes.slice() })
  const doc = await task.promise
  return { doc, close: () => task.destroy() }
}

export type PdfDoc = Awaited<ReturnType<typeof openPdf>>['doc']

/** Pages with no text items: probably scanned (handoff §2.4 step 6: "scanned: draw boxes by hand"). */
export async function scannedPages(doc: PdfDoc): Promise<number[]> {
  const out: number[] = []
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i)
    const tc = await page.getTextContent()
    if (!tc.items.some((it) => 'str' in it && it.str.trim())) out.push(i)
    page.cleanup()
  }
  return out
}

export type { PageGeometry }

/**
 * Every page's text as a text unit (with the map back to text items), then the text of every annotation and form
 * field, and each page's geometry at scale 1, for detection and for drawing matches on the page.
 */
export async function pdfUnits(doc: PdfDoc): Promise<{ units: TextUnit[]; pages: PageGeometry[] }> {
  const units: TextUnit[] = []
  const annots: TextUnit[] = []
  const pages: PageGeometry[] = []
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i)
    const vp = page.getViewport({ scale: 1 })
    const tc = await page.getTextContent()
    const items = tc.items.filter((it) => 'str' in it) as PdfTextItem[]
    const fonts = Object.fromEntries(Object.entries(tc.styles ?? {}).map(([k, v]) => [k, (v as { fontFamily?: string }).fontFamily ?? 'sans-serif']))
    const d = pdfPageData(i, vp as unknown as Parameters<typeof pdfPageData>[1], items, fonts, (await page.getAnnotations()) as PdfAnnotation[])
    units.push(d.unit); annots.push(...d.annots); pages.push(d.geometry)
    page.cleanup()
  }
  return { units: [...units, ...annots], pages }
}

let ctx2d: CanvasRenderingContext2D | null | undefined
/** Text width in a browser font of the PDF font's family, for placing highlights within a text item. */
export const measureText: Measure = (text, font = 'sans-serif') => {
  if (ctx2d === undefined) ctx2d = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null
  if (!ctx2d) return 0
  ctx2d.font = `100px ${font}`
  return ctx2d.measureText(text).width
}

/**
 * Compare versions: each page's text as lines (PDF.js items joined until an item ends a line), with each line's
 * position, for rebuilding paragraphs (compare.ts pdfParagraphs).
 */
export async function pdfLines(doc: PdfDoc): Promise<{ text: string; y: number; height: number }[][]> {
  const pages: { text: string; y: number; height: number }[][] = []
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i)
    const tc = await page.getTextContent()
    const lines: { text: string; y: number; height: number }[] = []
    let cur: { text: string; y: number; height: number } | null = null
    for (const it of tc.items) {
      if (!('str' in it)) continue
      const t = it as { str: string; hasEOL?: boolean; transform: number[]; height: number }
      const y = t.transform[5]
      // A new line when PDF.js says so, or when the baseline jumps (some PDFs never set hasEOL).
      if (cur && Math.abs(cur.y - y) > Math.max(2, (t.height || cur.height) * 0.5)) { lines.push(cur); cur = null }
      if (!cur) cur = { text: '', y, height: t.height || 0 }
      cur.text += t.str
      if (t.hasEOL) { lines.push(cur); cur = null }
    }
    if (cur) lines.push(cur)
    pages.push(lines.filter((l) => l.text.trim()))
    page.cleanup()
  }
  return pages
}
