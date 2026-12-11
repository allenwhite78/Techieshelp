/**
 * Studio's export actions, in the browser (decision-studio-exports.md). Every library loads on first click, and
 * everything is built here: diagram content never goes to a server or to analytics.
 */
import type { StudioProject } from '../model'
import { exportStem, exportSvg, type SvgExportOptions } from './svg'
import type { ViewImage } from './report'

export type ExportKind = 'docx' | 'pptx' | 'png' | 'svg' | 'pdf'
export type ExportRequest = {
  kind: ExportKind
  viewId: string
  /** PNG/SVG: the current selection only. */
  selection?: string[]
  /** PNG: 1, 2 or 4. */
  scale?: number
  transparent?: boolean
  /** The source line on images (default on). Documents always carry it in their footer. */
  source?: boolean
  /** PDF: every view, or the current one. */
  allViews?: boolean
  size?: 'A4' | 'A3'
  orientation?: 'landscape' | 'portrait'
}

const SOURCE = 'Techies Help · techieshelp.com'
const toBytes = async (b: Blob) => new Uint8Array(await b.arrayBuffer())

async function png(p: StudioProject, viewId: string, scale: number, o: SvgExportOptions = {}): Promise<{ blob: Blob; width: number; height: number }> {
  const { svg, width, height } = await exportSvg(p, viewId, o)
  const { svgToPng } = await import('../../apps/kit/export/image')
  return { blob: await svgToPng(svg, width, height, scale), width, height }
}

/** Every requested view as a 2× PNG for documents (no source line: the document's footer carries it). */
async function viewImages(p: StudioProject, viewIds: string[]): Promise<ViewImage[]> {
  const out: ViewImage[] = []
  for (const id of viewIds) {
    const r = await png(p, id, 2, { source: false })
    out.push({ viewId: id, png: await toBytes(r.blob), width: r.width, height: r.height })
  }
  return out
}

const dataUrl = (b: Blob) => new Promise<string>((res, rej) => { const f = new FileReader(); f.onload = () => res(String(f.result)); f.onerror = () => rej(f.error); f.readAsDataURL(b) })

export async function runExport(p: StudioProject, r: ExportRequest): Promise<{ name: string; blob: Blob }> {
  const view = p.views.find((v) => v.id === r.viewId) ?? p.views[0]!
  const stem = exportStem(p, r.kind === 'png' || r.kind === 'svg' || (r.kind === 'pdf' && !r.allViews) ? view.name : undefined)
  switch (r.kind) {
    case 'svg': {
      const { svg } = await exportSvg(p, view.id, { selection: r.selection, transparent: r.transparent, source: r.source })
      return { name: `${stem}.svg`, blob: new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }) }
    }
    case 'png': {
      const { blob } = await png(p, view.id, r.scale ?? 2, { selection: r.selection, transparent: r.transparent, source: r.source })
      return { name: `${stem}.png`, blob }
    }
    case 'docx': {
      const [d, { buildReport }] = await Promise.all([import('docx'), import('./report')])
      const doc = await buildReport(p, await viewImages(p, p.views.map((v) => v.id)), { lib: d })
      return { name: `${stem}.docx`, blob: await d.Packer.toBlob(doc) }
    }
    case 'pptx': {
      const [{ buildImageDeck, packPptx }, JSZip] = await Promise.all([import('../../apps/kit/export/pptx'), import('jszip').then((m) => m.default)])
      const { deckFor } = await import('./deck')
      const slides = []
      for (const v of p.views) {
        const img = await png(p, v.id, 2, { source: false })
        slides.push({ view: v, image: await dataUrl(img.blob), width: img.width, height: img.height })
      }
      const pres = await buildImageDeck(deckFor(p, slides), { source: SOURCE })
      return { name: `${stem}.pptx`, blob: await packPptx(pres, JSZip, 'blob') }
    }
    case 'pdf': {
      const { buildPdf } = await import('./pdf')
      const ids = r.allViews ? p.views.map((v) => v.id) : [view.id]
      const bytes = await buildPdf(p, await viewImages(p, ids), { size: r.size, orientation: r.orientation })
      return { name: `${stem}.pdf`, blob: new Blob([bytes as BlobPart], { type: 'application/pdf' }) }
    }
  }
}
