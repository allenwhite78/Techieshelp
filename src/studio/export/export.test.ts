import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import JSZip from 'jszip'
import * as Docx from 'docx'
import PptxGenJS from 'pptxgenjs'
import * as PdfLib from 'pdf-lib'
import sharp from 'sharp'
import { buildImageDeck, packPptx } from '../../apps/kit/export/pptx'
import { SAMPLES as SAMPLE_PROJECTS, TEMPLATES, projectFromTemplate } from '../templates'
import type { StudioProject } from '../model'
import { exportStem, exportSvg, inlineIcons, selectView, SOURCE_LINE } from './svg'
import { buildReport, type ViewImage } from './report'
import { deckFor } from './deck'
import { buildPdf, pdfSafe } from './pdf'

const loadIcon = (href: string) => readFile(path.join(process.cwd(), 'public', href), 'utf8')
const tpl = (id: string) => projectFromTemplate(TEMPLATES.find((t) => t.id === id)!, new Date('2026-12-11T12:00:00Z'))
/** One template per notation, as the decision doc asks. */
const SAMPLES = ['aws-three-tier', 'azure-aks-baseline', 'c4-context-online-shop', 'am-layered-view'].map(tpl)
/** Plus the governance sample project: ArchiMate 4 with six views, so every multi-view export is exercised. */
SAMPLES.push(projectFromTemplate(SAMPLE_PROJECTS.find((t) => t.id === 'sample-governance-contoso-retail')!, new Date('2026-12-11T12:00:00Z')))

/** Draws the export with librsvg (via sharp): proves the SVG is well formed and stands alone. */
async function rasterise(p: StudioProject): Promise<ViewImage[]> {
  const out: ViewImage[] = []
  for (const v of p.views) {
    const { svg, width, height } = await exportSvg(p, v.id, { source: false, loadIcon })
    const png = await sharp(Buffer.from(svg)).png().toBuffer()
    out.push({ viewId: v.id, png: new Uint8Array(png), width, height })
  }
  return out
}

describe('SVG and PNG export', () => {
  it.each(SAMPLES.map((p) => [p.notation, p] as const))('%s: a standalone, well-formed SVG with icons embedded and the source line', async (_n, p) => {
    const { svg, width, height } = await exportSvg(p, p.views[0]!.id, { loadIcon })
    expect(svg.startsWith('<?xml')).toBe(true)
    expect(svg).not.toMatch(/href="\/icons\//)
    if (p.notation === 'aws' || p.notation === 'azure') expect(svg).toMatch(/xlink:href="data:image\/svg\+xml;base64,/)
    expect(svg).toContain(SOURCE_LINE)
    expect(svg).toContain('fill="#FFFFFF"')
    const meta = await sharp(Buffer.from(svg)).metadata()
    expect([meta.width, meta.height]).toEqual([width, height])
  })
  it('leaves the background out when transparent, and the source line out when asked', async () => {
    const p = SAMPLES[2]!
    const { svg } = await exportSvg(p, p.views[0]!.id, { transparent: true, source: false, loadIcon })
    expect(svg).not.toContain(SOURCE_LINE)
    expect(svg.slice(0, 900)).not.toContain('fill="#FFFFFF"/>')
  })
  it('exports just a selection, with only the lines between selected shapes', async () => {
    const p = SAMPLES[2]!
    const v = p.views[0]!
    const pick = v.nodes.slice(0, 2).map((n) => n.element)
    const sel = selectView(p, v.id, pick)
    expect(sel.nodes.map((n) => n.element)).toEqual(pick)
    const { svg } = await exportSvg(p, v.id, { selection: pick, loadIcon })
    expect((svg.match(/data-el=/g) ?? []).length).toBe(2)
  })
  it('only ever embeds our own icon files', async () => {
    const seen: string[] = []
    const out = await inlineIcons('<image href="/icons/aws/studio/amazon-ec2.svg"/><image href="https://evil.example/x.svg"/><image href="/icons/aws/studio/../../x.svg"/>', async (h) => { seen.push(h); return '<svg/>' })
    expect(seen).toEqual(['/icons/aws/studio/amazon-ec2.svg'])
    expect(out).toContain('https://evil.example/x.svg')
  })
  it('names files from the project and view', () => {
    expect(exportStem(tpl('aws-serverless-api'), 'Main view')).toBe('Contoso-bookings-serverless-API-Main-view')
  })
})

describe('Word, PowerPoint and PDF', () => {
  it.each(SAMPLES.map((p) => [p.notation, p] as const))('%s: Word report with views, catalogue, relationships and attribution', async (_n, p) => {
    const doc = await buildReport(p, await rasterise(p), { lib: Docx, today: '2026-12-11' })
    const zip = await JSZip.loadAsync(await Docx.Packer.toBuffer(doc))
    const xml = await zip.file('word/document.xml')!.async('string')
    const styles = await zip.file('word/styles.xml')!.async('string')
    expect(Object.keys(zip.files).filter((f) => f.startsWith('word/media/')).length).toBe(p.views.length)
    expect(styles).toContain('w:styleId="Heading1"')
    expect(styles).toContain('w:styleId="TableText"')
    for (const heading of ['Element catalogue', 'Relationships', 'Trademarks and attribution']) expect(xml).toContain(heading)
    expect(xml).toContain(p.elements[0]!.name.replace(/&/g, '&amp;'))
    if (p.notation === 'aws') expect(xml).toContain('Shapes: AWS Architecture Icons')
    if (p.notation === 'archimate') expect(xml).toContain('The Open Group')
    expect(xml).not.toContain('Arriva')
  }, 30_000) // Builds a full Word file with icons; slow CI runners have timed out at the 5-second default (14 Dec).

  it.each(SAMPLES.map((p) => [p.notation, p] as const))('%s: PowerPoint deck with a title slide and one slide per view', async (_n, p) => {
    const imgs = await rasterise(p)
    const views = p.views.map((v, i) => ({ view: v, image: `data:image/png;base64,${Buffer.from(imgs[i]!.png).toString('base64')}`, width: imgs[i]!.width, height: imgs[i]!.height }))
    const pres = await buildImageDeck(deckFor(p, views), { source: SOURCE_LINE }, PptxGenJS)
    const zip = await JSZip.loadAsync(await packPptx(pres, JSZip, 'nodebuffer'))
    const slides = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))
    expect(slides.length).toBe(1 + p.views.length)
    expect(Object.keys(zip.files).some((f) => f.startsWith('ppt/media/'))).toBe(true)
    expect(Object.keys(zip.files).some((f) => /^ppt\/notesSlides\//.test(f))).toBe(true)
    expect(await zip.file('ppt/slides/slide2.xml')!.async('string')).toContain(p.views[0]!.name.replace(/&/g, '&amp;'))
  })

  it.each(SAMPLES.map((p) => [p.notation, p] as const))('%s: PDF with a cover and one page per view', async (_n, p) => {
    const bytes = await buildPdf(p, await rasterise(p), { lib: PdfLib, size: 'A4', orientation: 'landscape', today: '2026-12-11' })
    const doc = await PdfLib.PDFDocument.load(bytes)
    expect(doc.getPageCount()).toBe(1 + p.views.length)
    const [w, h] = [doc.getPage(1).getWidth(), doc.getPage(1).getHeight()]
    expect(w).toBeGreaterThan(h)
    expect(doc.getTitle()).toBe(pdfSafe(p.name))
  })

  it('A3 portrait works, and text outside the standard fonts doesn’t break the PDF', async () => {
    const p = { ...SAMPLES[2]!, name: 'Contoso 東京 → shop' }
    const bytes = await buildPdf(p, await rasterise(p), { lib: PdfLib, size: 'A3', orientation: 'portrait' })
    const doc = await PdfLib.PDFDocument.load(bytes)
    expect(doc.getPage(0).getHeight()).toBeGreaterThan(doc.getPage(0).getWidth())
    expect(Math.round(doc.getPage(0).getWidth())).toBe(842)
    expect(pdfSafe('Café → 東京 – ok')).toBe('Café ? ?? – ok')
  })
})
