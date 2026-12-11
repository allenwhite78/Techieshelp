/**
 * Studio → PDF (decision-studio-exports.md §3): a house cover page, then one view per page, A4 or A3, landscape
 * or portrait. Built in the browser with pdf-lib (loaded on click). Views go in as PNGs drawn at 2× so lines and
 * labels stay sharp when printed.
 */
import type * as PdfLib from 'pdf-lib'
import { HOUSE } from '../../../templates/build/house'
import { NOTATION_LABELS, type StudioProject } from '../model'
import type { ViewImage } from './report'
import { notationsUsed } from './report'
import { SOURCE_LINE } from './svg'

export type PdfOptions = { size?: 'A4' | 'A3'; orientation?: 'landscape' | 'portrait'; today?: string; lib?: typeof PdfLib }

const MM = 72 / 25.4
const SIZES = { A4: [210, 297], A3: [297, 420] } as const
const hex = (h: string, rgb: typeof PdfLib.rgb) => { const n = parseInt(h.replace('#', ''), 16); return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255) }

/** The standard PDF fonts only cover Western European text: anything else becomes "?" rather than failing. */
const WIN_ANSI_EXTRA = new Set('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ')
export const pdfSafe = (s: string) => [...s].map((c) => (c.charCodeAt(0) < 256 && c.charCodeAt(0) >= 32) || WIN_ANSI_EXTRA.has(c) ? c : '?').join('')

export async function buildPdf(p: StudioProject, images: ViewImage[], o: PdfOptions = {}): Promise<Uint8Array> {
  const L = o.lib ?? (await import('pdf-lib'))
  const doc = await L.PDFDocument.create()
  doc.setTitle(pdfSafe(p.name || 'Architecture diagrams'))
  doc.setCreator(SOURCE_LINE)
  doc.setProducer('Techies Help Diagram Studio')
  const regular = await doc.embedFont(L.StandardFonts.Helvetica)
  const bold = await doc.embedFont(L.StandardFonts.HelveticaBold)
  const [a, b] = SIZES[o.size ?? 'A4']
  const [W, H] = (o.orientation ?? 'landscape') === 'landscape' ? [b * MM, a * MM] : [a * MM, b * MM]
  const m = 15 * MM
  const ink = hex(HOUSE.ink, L.rgb), muted = hex(HOUSE.muted, L.rgb), accent = hex(HOUSE.cyan, L.rgb)
  const today = o.today ?? new Date().toISOString().slice(0, 10)
  const foot = (page: PdfLib.PDFPage, n: number) => {
    page.drawText(SOURCE_LINE, { x: m, y: m * 0.55, size: 8, font: regular, color: muted })
    page.drawText(String(n), { x: W - m - regular.widthOfTextAtSize(String(n), 8), y: m * 0.55, size: 8, font: regular, color: muted })
  }

  // Cover
  const cover = doc.addPage([W, H])
  cover.drawRectangle({ x: m, y: H * 0.55, width: 20 * MM, height: 1.6 * MM, color: accent })
  cover.drawText(pdfSafe(p.name || 'Architecture diagrams'), { x: m, y: H * 0.55 + 8 * MM, size: 28, font: bold, color: ink, maxWidth: W - 2 * m })
  const used = notationsUsed(p)
  cover.drawText(pdfSafe(`Architecture diagrams · ${(used.length ? used : [p.notation]).map((n) => NOTATION_LABELS[n]).join(', ')} · ${today}`), { x: m, y: H * 0.55 - 9 * MM, size: 13, font: regular, color: muted })
  cover.drawText(pdfSafe(`${images.length} view${images.length === 1 ? '' : 's'}: ${images.map((i) => p.views.find((v) => v.id === i.viewId)?.name ?? '').join(', ')}`), { x: m, y: H * 0.55 - 16 * MM, size: 10, font: regular, color: muted, maxWidth: W - 2 * m, lineHeight: 13 })
  foot(cover, 1)

  // One view per page
  for (const [i, img] of images.entries()) {
    const page = doc.addPage([W, H])
    const name = p.views.find((v) => v.id === img.viewId)?.name ?? `View ${i + 1}`
    page.drawText(pdfSafe(name), { x: m, y: H - m - 14, size: 16, font: bold, color: ink, maxWidth: W - 2 * m })
    page.drawRectangle({ x: m, y: H - m - 22, width: 14 * MM, height: 1.1 * MM, color: accent })
    const png = await doc.embedPng(img.png)
    const box = { x: m, y: m * 1.2, w: W - 2 * m, h: H - 2 * m - 34 - m * 0.2 }
    const k = Math.min(box.w / img.width, box.h / img.height)
    const w = img.width * k, h = img.height * k
    page.drawImage(png, { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, width: w, height: h })
    foot(page, i + 2)
  }
  return doc.save()
}
