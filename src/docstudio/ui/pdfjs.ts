'use client'
/**
 * Loads PDF.js on demand (only when a PDF is opened) with its worker and data from our own origin
 * (`/engines/pdfjs/<version>/`, copied by scripts/pdfjs-assets.mjs). No CDN, no scripting, no eval.
 */
import { PDFJS_BASE, PDFJS_OPTIONS } from '../pdfjs-config'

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
