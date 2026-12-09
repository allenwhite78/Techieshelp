/**
 * Markdown to a Word document, built in the browser with the `docx` package (loaded only when someone
 * clicks Word). Real Word styles throughout, so headings show in the navigation pane and the document
 * picks up a company theme when pasted into one.
 */
import type * as Docx from 'docx'
import { colWidths, parseInline, parseMarkdown, titleOf, type Block, type Run } from './md'

const FONT = 'Calibri'
const INK = '1F2937'
const ACCENT = '1F3A5F'
const RULE = 'CBD5E1'
const HEAD_FILL = 'E8EEF5'
// A4 with 2 cm margins: 11906 wide, 1134 per margin.
const TEXT_WIDTH = 11906 - 2 * 1134

export type DocxOptions = { title?: string; source?: string }

export async function buildDocx(markdown: string, opts: DocxOptions = {}, lib?: typeof Docx): Promise<Docx.Document> {
  const d = lib ?? (await import('docx'))
  const blocks = parseMarkdown(markdown)
  const title = opts.title ?? titleOf(blocks, 'Document')

  const runs = (text: string, extra: Partial<Docx.IRunOptions> = {}): Docx.ParagraphChild[] =>
    parseInline(text).flatMap((r: Run) => r.text.split('\n').map((t, i) => ({ ...r, text: t, brk: i > 0 }))).map((r: Run & { brk: boolean }) => {
      const base: Docx.IRunOptions = {
        text: r.text,
        break: r.brk ? 1 : undefined,
        bold: r.bold || (extra as { bold?: boolean }).bold,
        italics: r.italic,
        font: r.code ? 'Consolas' : undefined,
        size: r.code ? 19 : undefined,
        ...(r.href ? { style: 'Hyperlink' } : {}),
      }
      const run = new d.TextRun({ ...extra, ...base })
      return r.href && /^https?:\/\//.test(r.href) ? new d.ExternalHyperlink({ link: r.href, children: [run] }) : run
    })

  const HEADINGS = [d.HeadingLevel.HEADING_1, d.HeadingLevel.HEADING_2, d.HeadingLevel.HEADING_3, d.HeadingLevel.HEADING_4]
  const children: (Docx.Paragraph | Docx.Table)[] = []
  let usedTitle = false
  const hasH1 = blocks.some((b) => b.type === 'heading' && b.level === 1)

  const table = (b: Extract<Block, { type: 'table' }>) => {
    // Width by content length, with a floor so short columns (R, A, C, I) stay readable.
    const widths = colWidths([b.header, ...b.rows], TEXT_WIDTH, 125, 260).map(Math.floor)
    widths[widths.length - 1] += TEXT_WIDTH - widths.reduce((a, x) => a + x, 0)
    const align = (k: number) => (b.align[k] === 'center' ? d.AlignmentType.CENTER : b.align[k] === 'right' ? d.AlignmentType.RIGHT : d.AlignmentType.LEFT)
    const border = { style: d.BorderStyle.SINGLE, size: 4, color: RULE }
    const cell = (text: string, k: number, head: boolean) =>
      new d.TableCell({
        width: { size: widths[k], type: d.WidthType.DXA },
        shading: head ? { type: d.ShadingType.CLEAR, color: 'auto', fill: HEAD_FILL } : undefined,
        margins: { top: 60, bottom: 60, left: 100, right: 100 },
        borders: { top: border, bottom: border, left: border, right: border },
        children: [new d.Paragraph({ alignment: align(k), spacing: { before: 0, after: 0 }, children: runs(text, head ? { bold: true } : {}) })],
      })
    return new d.Table({
      width: { size: TEXT_WIDTH, type: d.WidthType.DXA },
      columnWidths: widths,
      rows: [
        new d.TableRow({ tableHeader: true, children: b.header.map((h, k) => cell(h, k, true)) }),
        ...b.rows.map((r) => new d.TableRow({ cantSplit: true, children: r.map((c, k) => cell(c, k, false)) })),
      ],
    })
  }

  for (const b of blocks) {
    switch (b.type) {
      case 'heading':
        if ((b.level === 1 || !hasH1) && !usedTitle) {
          usedTitle = true
          children.push(new d.Paragraph({ heading: d.HeadingLevel.TITLE, children: runs(b.text) }))
        } else {
          children.push(new d.Paragraph({ heading: HEADINGS[Math.min(3, b.level - 1)], children: runs(b.text) }))
        }
        break
      case 'para':
        children.push(new d.Paragraph({ children: runs(b.text) }))
        break
      case 'list':
        for (const it of b.items)
          children.push(new d.Paragraph({ numbering: { reference: b.ordered ? 'numbers' : 'bullets', level: it.depth }, children: runs(it.text) }))
        break
      case 'table':
        children.push(table(b))
        children.push(new d.Paragraph({ spacing: { before: 0, after: 120 }, children: [] }))
        break
      case 'code':
        for (const line of b.text.split('\n'))
          children.push(new d.Paragraph({ style: 'Code', children: [new d.TextRun({ text: line || ' ' })] }))
        break
      case 'quote':
        children.push(new d.Paragraph({ style: 'Quote', children: runs(b.text) }))
        break
      case 'hr':
        children.push(new d.Paragraph({ border: { bottom: { style: d.BorderStyle.SINGLE, size: 6, color: RULE, space: 1 } }, children: [] }))
        break
    }
  }
  if (!usedTitle) children.unshift(new d.Paragraph({ heading: d.HeadingLevel.TITLE, children: [new d.TextRun(title)] }))

  const level = (i: number, format: (typeof Docx.LevelFormat)[keyof typeof Docx.LevelFormat], text: string) => ({
    level: i,
    format,
    text,
    alignment: d.AlignmentType.LEFT,
    style: { paragraph: { indent: { left: 360 * (i + 1), hanging: 360 } } },
  })
  const bulletChars = ['•', '◦', '▪', '•']

  return new d.Document({
    title,
    creator: 'Techies Help',
    description: opts.source ? `Created with ${opts.source}` : undefined,
    styles: {
      default: { document: { run: { font: FONT, size: 22, color: INK }, paragraph: { spacing: { after: 120, line: 276 } } } },
      paragraphStyles: [
        { id: 'Title', name: 'Title', basedOn: 'Normal', next: 'Normal', run: { font: FONT, size: 44, bold: true, color: ACCENT }, paragraph: { spacing: { before: 0, after: 240 }, keepNext: true } },
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 32, bold: true, color: ACCENT }, paragraph: { spacing: { before: 360, after: 120 }, keepNext: true, outlineLevel: 0 } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 28, bold: true, color: ACCENT }, paragraph: { spacing: { before: 300, after: 100 }, keepNext: true, outlineLevel: 1 } },
        { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 24, bold: true, color: INK }, paragraph: { spacing: { before: 240, after: 80 }, keepNext: true, outlineLevel: 2 } },
        { id: 'Heading4', name: 'Heading 4', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 22, bold: true, italics: true, color: INK }, paragraph: { spacing: { before: 200, after: 60 }, keepNext: true, outlineLevel: 3 } },
        { id: 'Code', name: 'Code', basedOn: 'Normal', run: { font: 'Consolas', size: 19 }, paragraph: { spacing: { before: 0, after: 0, line: 240 }, shading: { type: d.ShadingType.CLEAR, color: 'auto', fill: 'F1F5F9' } } },
        { id: 'Quote', name: 'Quote', basedOn: 'Normal', run: { italics: true, color: '475569' }, paragraph: { indent: { left: 567 }, border: { left: { style: d.BorderStyle.SINGLE, size: 12, color: RULE, space: 8 } } } },
      ],
    },
    numbering: {
      config: [
        { reference: 'bullets', levels: bulletChars.map((c, i) => level(i, d.LevelFormat.BULLET, c)) },
        { reference: 'numbers', levels: [0, 1, 2, 3].map((i) => level(i, i % 2 ? d.LevelFormat.LOWER_LETTER : d.LevelFormat.DECIMAL, `%${i + 1}.`)) },
      ],
    },
    sections: [
      {
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
        footers: opts.source
          ? { default: new d.Footer({ children: [new d.Paragraph({ alignment: d.AlignmentType.RIGHT, children: [new d.TextRun({ text: `Created with ${opts.source}`, size: 16, color: '94A3B8' })] })] }) }
          : undefined,
        children,
      },
    ],
  })
}

/** Builds the document and returns it as a Blob ready to download. */
export async function docxBlob(markdown: string, opts: DocxOptions = {}): Promise<Blob> {
  const d = await import('docx')
  return d.Packer.toBlob(await buildDocx(markdown, opts, d))
}
