/**
 * Markdown to a PowerPoint deck, built in the browser with pptxgenjs (loaded only when someone clicks
 * PowerPoint). The first heading is the title slide; each level-2 heading starts a slide; long text and
 * tables run onto continuation slides rather than shrinking. Titles use a real title placeholder, so the
 * deck behaves in PowerPoint's outline view and with Designer.
 */
import type PptxGenJS from 'pptxgenjs'
import { colWidths, parseInline, parseMarkdown, plain, titleOf, type Block } from './md'

/** House colours and the content area, shared with decks built outside this file. */
export const HOUSE = { NAVY: '1F3A5F', INK: '1F2937', RULE: 'CBD5E1', HEAD_FILL: 'E8EEF5', ACCENT: '0EA5A4', BODY: { x: 0.6, y: 1.25, w: 8.8, h: 3.85 } } as const
const { NAVY, INK, RULE, HEAD_FILL, ACCENT, BODY } = HOUSE
const LINE_IN = 0.3 // height of one 16pt line, with spacing
const CHARS_PER_LINE = 88
const CHAR_IN = 0.095 // one 12pt character in a table cell, in inches
const CELL_PAD = 0.15
const tableCols = (rows: string[][]) => colWidths(rows, BODY.w, CHAR_IN, CELL_PAD)

export type PptxOptions = { title?: string; source?: string }

type TextPara = { text: string; bullet?: boolean; numbered?: boolean; depth?: number; sub?: boolean }
type Page = { title: string; paras: TextPara[]; table?: Extract<Block, { type: 'table' }>; tableH?: number; after?: TextPara[] }

const lines = (p: TextPara) => Math.max(1, Math.ceil((plain(p.text).length + (p.depth ?? 0) * 4 + (p.bullet ? 3 : 0)) / CHARS_PER_LINE)) + (p.sub ? 0.4 : 0.25)

/** Splits the Markdown into slide-sized pages. Exported for tests. */
export function paginate(markdown: string, fallbackTitle = 'Document'): { title: string; subtitle: string; pages: Page[] } {
  const blocks = parseMarkdown(markdown)
  const title = titleOf(blocks, fallbackTitle)
  let subtitle = ''
  const pages: Page[] = []
  const maxLines = Math.floor(BODY.h / LINE_IN)
  let cur: Page | null = null
  let used = 0
  let sectionTitle = title
  let seenTitle = false

  const start = (t: string) => {
    cur = { title: t, paras: [] }
    pages.push(cur)
    used = 0
  }
  const next = () => (pages.some((p) => p.title === sectionTitle) ? `${sectionTitle} (continued)` : sectionTitle)
  let lastTable: Page | null = null
  const addPara = (p: TextPara) => {
    const n = lines(p)
    // A short note straight after a table (a legend, a total) stays on the table's slide if it fits.
    if (!cur && !p.sub && lastTable && lastTable.tableH !== undefined) {
      const usedAfter = (lastTable.after ?? []).reduce((a, x) => a + lines(x), 0)
      const lead = lastTable.paras.reduce((a, x) => a + lines(x), 0) * LINE_IN
      if (lead + lastTable.tableH + (usedAfter + n) * LINE_IN + 0.2 <= BODY.h) {
        ;(lastTable.after ??= []).push(p)
        return
      }
    }
    lastTable = null
    // A sub-heading needs room for at least a line after it, so it never sits alone at the bottom.
    const need = n + (p.sub ? 1.5 : 0)
    if (!cur || cur.table || (used + need > maxLines && cur.paras.length)) start(next())
    cur!.paras.push(p)
    used += n
  }
  const addTable = (t: Extract<Block, { type: 'table' }>) => {
    // Rows per slide from the wrapped height of each row; the header repeats on every slide.
    const perCol = tableCols([t.header, ...t.rows]).map((w) => (w - CELL_PAD) / CHAR_IN)
    const rowH = (r: string[]) => 0.14 + 0.22 * Math.max(1, ...r.map((c, k) => Math.ceil(plain(c).length / Math.max(3, perCol[k]))))
    // A table shares a slide only with a short lead-in (three lines or fewer); otherwise it starts its own.
    const shares = cur !== null && !(cur as Page).table && used <= 3
    if (!shares) start(next())
    let page: Page = cur!
    let budget = BODY.h - rowH(t.header) - (page.paras.length ? used * LINE_IN + 0.15 : 0)
    let chunk: string[][] = []
    let h = 0
    for (const r of t.rows) {
      const rh = rowH(r)
      if (chunk.length && h + rh > budget) {
        page.table = { ...t, rows: chunk }
        start(next())
        page = cur!
        budget = BODY.h - rowH(t.header)
        chunk = []
        h = 0
      }
      chunk.push(r)
      h += rh
    }
    page.table = { ...t, rows: chunk }
    page.tableH = rowH(t.header) + h
    lastTable = page
    cur = null
  }

  for (const b of blocks) {
    if (b.type === 'heading' && b.level === 1 && !seenTitle) { seenTitle = true; continue }
    if (b.type === 'heading' && b.level <= 2) {
      lastTable = null
      sectionTitle = plain(b.text)
      start(sectionTitle)
      continue
    }
    if (!pages.length && b.type === 'para' && !subtitle) { subtitle = plain(b.text); continue }
    switch (b.type) {
      case 'heading': addPara({ text: `**${plain(b.text)}**`, sub: true }); break
      case 'para': addPara({ text: b.text }); break
      case 'quote': addPara({ text: `_${b.text}_` }); break
      case 'code': for (const l of b.text.split('\n')) addPara({ text: '`' + (l || ' ') + '`' }); break
      case 'list': for (const it of b.items) addPara({ text: it.text, bullet: !b.ordered, numbered: b.ordered, depth: it.depth }); break
      case 'table': addTable(b); break
      case 'hr': break
    }
  }
  return { title, subtitle, pages: pages.filter((p) => p.paras.length || p.table) }
}

/** The house deck: 16:9, Calibri, the navy title master and the white content master. Shared by every deck. */
/** The house deck: 16:9, Calibri, a navy 'Title' master and a white 'Content' master with the source footer. */
export function houseDeck(P: typeof PptxGenJS, title: string, source?: string): PptxGenJS {
  const pres = new P()
  pres.layout = 'LAYOUT_16x9'
  pres.title = title
  pres.author = 'Techies Help'
  pres.theme = { headFontFace: 'Calibri', bodyFontFace: 'Calibri' }
  const footer = source ? `Created with ${source}` : ''

  pres.defineSlideMaster({
    title: 'Title',
    background: { color: NAVY },
    objects: [
      { rect: { x: 0.6, y: 3.05, w: 1.2, h: 0.06, fill: { color: ACCENT } } },
      { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 1.35, w: 8.8, h: 1.6, fontSize: 36, bold: true, color: 'FFFFFF', valign: 'bottom', align: 'left', margin: 0 }, text: '' } },
      { placeholder: { options: { name: 'body', type: 'body', x: 0.6, y: 3.3, w: 8.8, h: 1.2, fontSize: 16, color: 'CADCFC', valign: 'top', align: 'left', margin: 0 }, text: '' } },
      ...(footer ? [{ text: { text: footer, options: { x: 0.6, y: 5.1, w: 8.8, h: 0.3, fontSize: 9, color: '94A3B8', margin: 0 } } }] : []),
    ],
  })
  pres.defineSlideMaster({
    title: 'Content',
    background: { color: 'FFFFFF' },
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.35, w: 8.8, h: 0.7, fontSize: 24, bold: true, color: NAVY, valign: 'bottom', align: 'left', margin: 0 }, text: '' } },
      { rect: { x: 0.6, y: 1.1, w: 0.8, h: 0.045, fill: { color: ACCENT } } },
      ...(footer ? [{ text: { text: footer, options: { x: 0.6, y: 5.22, w: 7, h: 0.25, fontSize: 8, color: '94A3B8', margin: 0 } } }] : []),
    ],
    slideNumber: { x: 9.0, y: 5.22, w: 0.4, h: 0.25, fontSize: 8, color: '94A3B8', align: 'right' },
  })
  return pres
}

export async function buildPptx(markdown: string, opts: PptxOptions = {}, Lib?: typeof PptxGenJS): Promise<PptxGenJS> {
  const P = Lib ?? (await import('pptxgenjs')).default
  const { title, subtitle, pages } = paginate(markdown, opts.title ?? 'Document')
  const pres = houseDeck(P, opts.title ?? title, opts.source)

  const t = pres.addSlide({ masterName: 'Title' })
  t.addText(title, { placeholder: 'title' })
  if (subtitle) t.addText(subtitle, { placeholder: 'body' })

  const toRuns = (text: string, base: PptxGenJS.TextPropsOptions = {}) =>
    parseInline(text).flatMap((r) => r.text.split('\n').map((t, i) => ({ ...r, text: t, brk: i > 0 }))).map((r) => ({
      text: r.text,
      options: { ...base, softBreakBefore: r.brk || undefined, bold: r.bold || base.bold, italic: r.italic, fontFace: r.code ? 'Consolas' : undefined, ...(r.href && /^https?:\/\//.test(r.href) ? { hyperlink: { url: r.href } } : {}) },
    }))

  for (const page of pages) {
    const s = pres.addSlide({ masterName: 'Content' })
    s.addText(page.title, { placeholder: 'title' })
    let y = BODY.y
    const textItems = (paras: TextPara[]) => {
      const items: PptxGenJS.TextProps[] = []
      paras.forEach((p, i) => {
        // Paragraph options go on the first run only: on later runs pptxgenjs starts a new paragraph.
        const runs = toRuns(p.text, { color: p.sub ? NAVY : INK })
        if (runs.length)
          runs[0].options = {
            ...runs[0].options,
            bullet: p.bullet ? { indent: 18 } : p.numbered ? { type: 'number', indent: 18 } : false,
            indentLevel: p.depth ?? 0,
            paraSpaceAfter: p.sub ? 2 : 6,
            paraSpaceBefore: p.sub && i ? 6 : 0,
          }
        if (i < paras.length - 1 && runs.length) runs[runs.length - 1].options = { ...runs[runs.length - 1].options, breakLine: true }
        items.push(...runs)
      })
      return items
    }
    const textH = (paras: TextPara[]) => paras.reduce((a, p) => a + lines(p), 0) * LINE_IN
    if (page.paras.length) {
      const h = page.table ? Math.min(BODY.h * 0.4, textH(page.paras)) : BODY.h
      s.addText(textItems(page.paras), { x: BODY.x, y, w: BODY.w, h, fontSize: 16, color: INK, valign: 'top', margin: 0, isTextBox: true, objectName: 'Body text' })
      y += h + 0.15
    }
    if (page.after?.length) {
      const h = textH(page.after)
      s.addText(textItems(page.after), { x: BODY.x, y: BODY.y + BODY.h - h, w: BODY.w, h, fontSize: 12, color: INK, valign: 'bottom', margin: 0, isTextBox: true, objectName: 'Note' })
    }
    if (page.table) {
      const tb = page.table
      const colW = tableCols([tb.header, ...tb.rows])
      const align = (k: number) => tb.align[k]
      const border = { type: 'solid' as const, pt: 0.75, color: RULE }
      const rows: PptxGenJS.TableRow[] = [
        tb.header.map((h, k) => ({ text: toRuns(h, { bold: true, color: NAVY }), options: { fill: { color: HEAD_FILL }, align: align(k), border } })),
        ...tb.rows.map((r) => r.map((c, k) => ({ text: toRuns(c || ' '), options: { align: align(k), border } }))),
      ]
      s.addTable(rows, { x: BODY.x, y, w: BODY.w, colW, fontSize: 12, color: INK, margin: [3, 5, 3, 5], valign: 'middle', objectName: 'Table' })
    }
  }
  if (!pages.length) {
    const s = pres.addSlide({ masterName: 'Content' })
    s.addText(title, { placeholder: 'title' })
  }
  return pres
}

/** One picture slide: a title, an image (PNG data URL with its pixel size) and optional speaker notes. */
export type ImageSlide = { title: string; image: string; width: number; height: number; notes?: string }

/**
 * A deck of pictures in the house look: a title slide, then one slide per image, fitted inside the content area
 * without stretching. Used by Diagram Studio (one slide per view); any tool can use it for charts or diagrams.
 */
export async function buildImageDeck(deck: { title: string; subtitle?: string; slides: ImageSlide[] }, opts: PptxOptions = {}, Lib?: typeof PptxGenJS): Promise<PptxGenJS> {
  const P = Lib ?? (await import('pptxgenjs')).default
  const pres = houseDeck(P, deck.title, opts.source)
  const t = pres.addSlide({ masterName: 'Title' })
  t.addText(deck.title, { placeholder: 'title' })
  if (deck.subtitle) t.addText(deck.subtitle, { placeholder: 'body' })
  const area = { x: BODY.x, y: BODY.y - 0.05, w: BODY.w, h: BODY.h + 0.05 }
  for (const sl of deck.slides) {
    const s = pres.addSlide({ masterName: 'Content' })
    s.addText(sl.title, { placeholder: 'title' })
    const k = Math.min(area.w / sl.width, area.h / sl.height)
    const w = sl.width * k, h = sl.height * k
    s.addImage({ data: sl.image, x: area.x + (area.w - w) / 2, y: area.y + (area.h - h) / 2, w, h, altText: sl.title })
    if (sl.notes) s.addNotes(sl.notes)
  }
  return pres
}

/**
 * pptxgenjs 4.0.1 writes a paragraph-properties element before every run, so a paragraph with mixed
 * styles (a bold label then plain text) holds a:pPr after a:r, which PowerPoint may refuse. Keep only
 * the first one in each paragraph. Exported for tests.
 */
export function fixParagraphProps(xml: string): string {
  return xml.replace(/<a:p>([\s\S]*?)<\/a:p>/g, (whole, body: string) => {
    const first = body.search(/<a:(r|fld|br)\b/)
    if (first < 0) return whole
    const tail = body.slice(first).replace(/<a:pPr\b[^>]*?(\/>|>[\s\S]*?<\/a:pPr>)/g, '')
    return `<a:p>${body.slice(0, first)}${tail}</a:p>`
  })
}

type ZipOut = 'blob' | 'nodebuffer'
/** Writes the deck, repairs the paragraph properties and drops the zip's folder entries. */
export async function packPptx<T extends ZipOut>(pres: PptxGenJS, JSZip: typeof import('jszip'), type: T): Promise<T extends 'blob' ? Blob : Buffer> {
  const raw = (await pres.write({ outputType: type === 'blob' ? 'arraybuffer' : 'nodebuffer' })) as ArrayBuffer | Buffer
  const zip = await JSZip.loadAsync(raw)
  // A fresh zip with files only (JSZip's remove() on a folder would take its contents too).
  const out = new JSZip()
  for (const f of Object.values(zip.files)) {
    if (f.dir) continue
    const isSlideXml = /^ppt\/(slides|slideLayouts|slideMasters)\/[^/]+\.xml$/.test(f.name)
    out.file(f.name, isSlideXml ? fixParagraphProps(await f.async('string')) : await f.async('uint8array'), { createFolders: false })
  }
  return out.generateAsync({ type, mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', compression: 'DEFLATE' }) as never
}

/** Builds the deck and returns it as a Blob ready to download. */
export async function pptxBlob(markdown: string, opts: PptxOptions = {}): Promise<Blob> {
  const JSZip = (await import('jszip')).default
  return packPptx(await buildPptx(markdown, opts), JSZip, 'blob')
}
