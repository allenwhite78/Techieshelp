'use client'
/**
 * Loads PDF.js on demand (only when a PDF is opened) with its worker and data from our own origin
 * (`/engines/pdfjs/<version>/`, copied by scripts/pdfjs-assets.mjs). No CDN, no scripting, no eval.
 */
import { PDFJS_BASE, PDFJS_OPTIONS } from '../pdfjs-config'
import { pdfPageUnit, type Measure, type PdfTextItem, type TextUnit } from '../units'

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

export type PageGeometry = { width: number; height: number; toView: (r: { x: number; y: number; w: number; h: number }) => { x: number; y: number; w: number; h: number } }

/**
 * Every page's text as a text unit (with the map back to text items) and its geometry at scale 1, for detection and
 * for drawing matches on the page. `toView` turns a box in PDF space into fractions of the page as displayed.
 */
export async function pdfUnits(doc: PdfDoc): Promise<{ units: TextUnit[]; pages: PageGeometry[] }> {
  const units: TextUnit[] = []
  const pages: PageGeometry[] = []
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i)
    const vp = page.getViewport({ scale: 1 })
    const tc = await page.getTextContent()
    const items = tc.items.filter((it) => 'str' in it) as PdfTextItem[]
    const fonts = Object.fromEntries(Object.entries(tc.styles ?? {}).map(([k, v]) => [k, (v as { fontFamily?: string }).fontFamily ?? 'sans-serif']))
    units.push(pdfPageUnit(i, items, fonts))
    pages.push({
      width: vp.width, height: vp.height,
      toView: (r) => {
        const [x1, y1] = vp.convertToViewportPoint(r.x, r.y) as number[]
        const [x2, y2] = vp.convertToViewportPoint(r.x + r.w, r.y + r.h) as number[]
        return { x: Math.min(x1, x2) / vp.width, y: Math.min(y1, y2) / vp.height, w: Math.abs(x2 - x1) / vp.width, h: Math.abs(y2 - y1) / vp.height }
      },
    })
    page.cleanup()
  }
  return { units, pages }
}

let ctx2d: CanvasRenderingContext2D | null | undefined
/** Text width in a browser font of the PDF font's family, for placing highlights within a text item. */
export const measureText: Measure = (text, font = 'sans-serif') => {
  if (ctx2d === undefined) ctx2d = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null
  if (!ctx2d) return 0
  ctx2d.font = `100px ${font}`
  return ctx2d.measureText(text).width
}
