/**
 * Builds a Word template (.docx and .dotx, A4 and US Letter) from a YAML content file in the house look.
 * docx-js writes the document; ooxml.ts then adds what it can't: theme colours and fonts, the "TH Grid"
 * table style, heading numbering linked to the styles, content controls and template file properties.
 */
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  LevelFormat,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  ShadingType,
  SimpleField,
  Table,
  TableCell,
  TableOfContents,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
  type IParagraphStyleOptions,
} from 'docx'
import { HOUSE } from './house'
import { CC, finishWord } from './ooxml'

export type WordBlock =
  | { p: string }
  | { prompt: string }
  | { guidance: string }
  | { bullets: string[] }
  | { table: { columns: string[]; rows: string[][] } }
  | { note: string }
  | { warning: string }
  | { figure: string }
export type WordSection = { title: string; blocks?: WordBlock[]; subsections?: WordSection[] }
export type WordTemplate = {
  slug: string
  name: string
  format: 'word'
  category: string
  version: string
  summary: string
  cover: { label: string; title: string; subtitle: string; fields: [string, string][] }
  howToUse: string[]
  sections: WordSection[]
  /** Defaults to CC BY 4.0. A template that adapts share-alike work (arc42) must carry that licence and its attribution. */
  licence?: 'cc-by-4.0' | 'cc-by-sa-4.0'
  /** Credit and change notice that must stay with the template when it's shared. Shown on the document-control page. */
  attribution?: string[]
}

export type PageSize = 'a4' | 'letter'
const PAGE = { a4: { width: 11906, height: 16838 }, letter: { width: 12240, height: 15840 } }
const MARGIN = { top: 1418, bottom: 1300, left: 1247, right: 1247, header: 600, footer: 560 }

const pt = (n: number) => n * 2 // half-points
const isPrompt = (s: string) => /^\[[\s\S]*\]$/.test(s.trim())

/** A run of text; a [bracketed] prompt becomes a content control later (ooxml.ts). */
function runs(text: string, opts: { bold?: boolean } = {}): TextRun[] {
  if (isPrompt(text)) return [new TextRun({ text: `${CC}${text}`, bold: opts.bold })]
  // Inline prompts inside fixed text: "Decision requested: [state …]".
  return text.split(/(\[[^\]]+\])/g).filter(Boolean).map((part) => new TextRun({ text: isPrompt(part) ? `${CC}${part}` : part, bold: opts.bold && !isPrompt(part) }))
}

const STYLES: IParagraphStyleOptions[] = [
  { id: 'Title', name: 'Title', basedOn: 'Normal', next: 'Normal', run: { font: HOUSE.headFont, size: pt(34), bold: true, color: HOUSE.ink }, paragraph: { spacing: { before: 120, after: 120, line: 860, lineRule: 'atLeast' as never } } },
  { id: 'Subtitle', name: 'Subtitle', basedOn: 'Normal', next: 'Normal', run: { font: HOUSE.headFont, size: pt(16), color: HOUSE.muted }, paragraph: { spacing: { before: 0, after: 240 } } },
  { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: HOUSE.headFont, size: pt(18), bold: true, color: HOUSE.ink }, paragraph: { spacing: { before: 360, after: 120 }, keepNext: true, keepLines: true, outlineLevel: 0 } },
  { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: HOUSE.headFont, size: pt(14), bold: true, color: HOUSE.cyan }, paragraph: { spacing: { before: 280, after: 100 }, keepNext: true, keepLines: true, outlineLevel: 1 } },
  { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: HOUSE.headFont, size: pt(12), bold: true, color: HOUSE.ink }, paragraph: { spacing: { before: 220, after: 80 }, keepNext: true, keepLines: true, outlineLevel: 2 } },
  { id: 'Heading4', name: 'Heading 4', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: HOUSE.headFont, size: pt(11), bold: true, italics: true, color: HOUSE.muted }, paragraph: { spacing: { before: 200, after: 60 }, keepNext: true, keepLines: true, outlineLevel: 3 } },
  { id: 'SectionLabel', name: 'Section Label', basedOn: 'Normal', next: 'Normal', run: { size: pt(9), bold: true, smallCaps: true, color: HOUSE.cyan, characterSpacing: 30 }, paragraph: { spacing: { before: 0, after: 80 } } },
  { id: 'TableText', name: 'Table Text', basedOn: 'Normal', run: { size: pt(10) }, paragraph: { spacing: { before: 40, after: 40, line: 252 } } },
  { id: 'Caption', name: 'caption', basedOn: 'Normal', next: 'Normal', run: { size: pt(9), italics: true, color: HOUSE.muted }, paragraph: { spacing: { before: 60, after: 200 } } },
  { id: 'Quote', name: 'Quote', basedOn: 'Normal', next: 'Normal', run: { italics: true, color: HOUSE.ink }, paragraph: { indent: { left: 567 }, border: { left: { style: BorderStyle.SINGLE, size: 18, color: HOUSE.cyan, space: 8 } }, spacing: { before: 160, after: 160 } } },
  { id: 'Code', name: 'Code', basedOn: 'Normal', run: { font: HOUSE.monoFont, size: pt(9.5), color: HOUSE.ink }, paragraph: { shading: { type: ShadingType.CLEAR, fill: HOUSE.panel, color: 'auto' }, spacing: { before: 0, after: 0, line: 252 }, indent: { left: 113, right: 113 } } },
  { id: 'Note', name: 'Note', basedOn: 'Normal', next: 'Normal', run: { size: pt(10.5), color: HOUSE.ink }, paragraph: { shading: { type: ShadingType.CLEAR, fill: HOUSE.cyanTint, color: 'auto' }, border: { left: { style: BorderStyle.SINGLE, size: 18, color: HOUSE.cyan, space: 8 } }, indent: { left: 170, right: 113 }, spacing: { before: 160, after: 160 } } },
  { id: 'Warning', name: 'Warning', basedOn: 'Normal', next: 'Normal', run: { size: pt(10.5), color: HOUSE.ink }, paragraph: { shading: { type: ShadingType.CLEAR, fill: HOUSE.amberTint, color: 'auto' }, border: { left: { style: BorderStyle.SINGLE, size: 18, color: HOUSE.amber, space: 8 } }, indent: { left: 170, right: 113 }, spacing: { before: 160, after: 160 } } },
  { id: 'Guidance', name: 'Guidance', basedOn: 'Normal', next: 'Normal', run: { size: pt(10), italics: true, color: HOUSE.muted }, paragraph: { spacing: { before: 60, after: 120 } } },
  { id: 'CoverField', name: 'Cover Field', basedOn: 'Normal', run: { size: pt(10.5) }, paragraph: { spacing: { before: 60, after: 60 } } },
  { id: 'TOCHeading', name: 'TOC Heading', basedOn: 'Normal', next: 'Normal', run: { font: HOUSE.headFont, size: pt(18), bold: true, color: HOUSE.ink }, paragraph: { spacing: { before: 0, after: 200 } } },
  { id: 'TemplateMark', name: 'Template Mark', basedOn: 'Normal', run: { size: pt(8), color: HOUSE.muted }, paragraph: { spacing: { before: 0, after: 0 } } },
]

function table(columns: string[], rows: string[][], contentWidth: number, opts: { header?: boolean; borders?: boolean } = {}): Table {
  // Borderless key/value tables (the cover) stay unstyled so TH Grid's header row doesn't apply.
  const header = opts.header !== false
  // Every column gets room for its longest word (so "Likelihood" never breaks mid-word), then the rest of the
  // width is shared by content: longer columns get more room.
  const CHAR = 105 // one character of TableText, in twentieths of a point, with a little slack
  const PAD = 240 // cell margins plus slack
  const longestWord = (i: number) => Math.max(...[columns[i] ?? '', ...rows.map((r) => r[i] ?? '')].flatMap((t) => t.split(/\s+/).map((w) => w.length)))
  const floor = columns.map((_, i) => longestWord(i) * CHAR + PAD)
  const weight = columns.map((c, i) => Math.max(c.length, ...rows.map((r) => Math.min((r[i] ?? '').length, 60)), 6))
  const floorSum = floor.reduce((a, b) => a + b, 0)
  let widths: number[]
  if (floorSum >= contentWidth) widths = floor.map((f) => Math.floor((f / floorSum) * contentWidth))
  else {
    const spare = contentWidth - floorSum
    const wsum = weight.reduce((a, b) => a + b, 0)
    widths = floor.map((f, i) => Math.floor(f + (weight[i]! / wsum) * spare))
  }
  widths[widths.length - 1]! += contentWidth - widths.reduce((a, b) => a + b, 0)
  const cell = (text: string, i: number, head: boolean) =>
    new TableCell({
      width: { size: widths[i]!, type: WidthType.DXA },
      shading: head ? { type: ShadingType.CLEAR, fill: HOUSE.cyanTint, color: 'auto' } : undefined,
      margins: { top: 60, bottom: 60, left: 100, right: 100 },
      verticalAlign: VerticalAlign.TOP,
      children: [new Paragraph({ style: 'TableText', children: runs(text, { bold: head }) })],
    })
  const tableRows = [
    ...(header ? [new TableRow({ tableHeader: true, cantSplit: true, children: columns.map((c, i) => cell(c, i, true)) })] : []),
    ...rows.map((r) => new TableRow({ cantSplit: true, children: columns.map((_, i) => cell(r[i] ?? '', i, false)) })),
  ]
  const line = { style: BorderStyle.SINGLE, size: 4, color: HOUSE.line }
  const none = { style: BorderStyle.NONE, size: 0, color: 'auto' }
  return new Table({
    style: opts.borders === false ? undefined : 'THGrid',
    width: { size: contentWidth, type: WidthType.DXA },
    columnWidths: widths,
    rows: tableRows,
    borders: opts.borders === false ? { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none } : { top: line, bottom: line, left: none, right: none, insideHorizontal: line, insideVertical: none },
  })
}

function figure(prompt: string, contentWidth: number): (Paragraph | Table)[] {
  const dash = { style: BorderStyle.DASHED, size: 6, color: HOUSE.muted }
  return [
    new Table({
      width: { size: contentWidth, type: WidthType.DXA },
      columnWidths: [contentWidth],
      borders: { top: dash, bottom: dash, left: dash, right: dash, insideHorizontal: dash, insideVertical: dash },
      rows: [
        new TableRow({
          height: { value: 3000, rule: 'atLeast' as never },
          children: [
            new TableCell({
              width: { size: contentWidth, type: WidthType.DXA },
              shading: { type: ShadingType.CLEAR, fill: HOUSE.panel, color: 'auto' },
              verticalAlign: VerticalAlign.CENTER,
              children: [new Paragraph({ alignment: AlignmentType.CENTER, style: 'TableText', children: runs(prompt) })],
            }),
          ],
        }),
      ],
    }),
    new Paragraph({ style: 'Caption', children: [new TextRun('Figure '), new SimpleField('SEQ Figure \\* ARABIC', '1'), new TextRun(': '), ...runs('[Caption]')] }),
  ]
}

function blocks(list: WordBlock[] | undefined, contentWidth: number): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = []
  for (const b of list ?? []) {
    if ('p' in b) out.push(new Paragraph({ children: runs(b.p) }))
    else if ('prompt' in b) out.push(new Paragraph({ children: runs(b.prompt) }))
    else if ('guidance' in b) out.push(new Paragraph({ style: 'Guidance', children: [new TextRun(`Guidance: ${b.guidance}`)] }))
    else if ('bullets' in b) for (const item of b.bullets) out.push(new Paragraph({ numbering: { reference: 'bullets', level: 0 }, children: runs(item) }))
    else if ('note' in b) out.push(new Paragraph({ style: 'Note', children: runs(b.note) }))
    else if ('warning' in b) out.push(new Paragraph({ style: 'Warning', children: runs(b.warning) }))
    else if ('figure' in b) out.push(...figure(b.figure, contentWidth))
    else if ('table' in b) out.push(table(b.table.columns, b.table.rows, contentWidth), new Paragraph({ spacing: { after: 120 }, children: [] }))
  }
  return out
}

function sections(list: WordSection[], contentWidth: number, depth = 0): (Paragraph | Table)[] {
  const level = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4][depth]!
  return list.flatMap((s) => [new Paragraph({ heading: level, children: [new TextRun(s.title)] }), ...blocks(s.blocks, contentWidth), ...sections(s.subsections ?? [], contentWidth, depth + 1)])
}

/** The cover's own fields, then Version, Date and Author unless the content already has a row for them. */
function coverFields(fields: [string, string][]): string[][] {
  const has = (k: string) => fields.some(([label]) => label.toLowerCase().includes(k.toLowerCase()))
  const extra: [string, string][] = [['Version', '[0.1]'], ['Date', '[Date]'], ['Author', '[Name]']]
  return [...fields, ...extra.filter(([k]) => !has(k))]
}

export async function buildWord(t: WordTemplate, size: PageSize, kind: 'docx' | 'dotx'): Promise<Buffer> {
  const page = PAGE[size]
  const contentWidth = page.width - MARGIN.left - MARGIN.right
  const mark = `techieshelp.com ${t.name} v${t.version}`
  const cover: (Paragraph | Table)[] = [
    new Paragraph({ spacing: { before: 2600 }, style: 'SectionLabel', children: [new TextRun(t.cover.label)] }),
    new Paragraph({ style: 'Title', children: runs(t.cover.title) }),
    new Paragraph({ style: 'Subtitle', border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: HOUSE.cyan, space: 12 } }, children: [new TextRun(t.cover.subtitle)] }),
    new Paragraph({ spacing: { after: 240 }, children: [] }),
    table(['', ''], coverFields(t.cover.fields), Math.floor(contentWidth * 0.7), { header: false, borders: false }),
    new Paragraph({ spacing: { before: 3200 }, style: 'TemplateMark', children: [new TextRun(t.attribution?.length ? 'Template: techieshelp.com, adapted from arc42 (arc42.org). Licence and credit are on the next page.' : 'Template: techieshelp.com. Delete this line in your own documents.')] }),
    new Paragraph({ children: [new PageBreak()] }),
  ]
  const control: (Paragraph | Table | TableOfContents)[] = [
    new Paragraph({ style: 'TOCHeading', children: [new TextRun('Document control')] }),
    table(['Item', 'Detail'], [['Version', '[0.1]'], ['Status', '[Draft]'], ['Date', '[Date]'], ['Author', '[Name]'], ['Reviewer', '[Name]'], ['Approver', '[Name]']], contentWidth),
    new Paragraph({ style: 'SectionLabel', spacing: { before: 240 }, children: [new TextRun('Version history')] }),
    table(['Version', 'Date', 'Author', 'Changes'], [['[0.1]', '[Date]', '[Name]', '[First draft]']], contentWidth),
    new Paragraph({ style: 'Guidance', spacing: { before: 240 }, children: [new TextRun('About this template:')] }),
    ...t.howToUse.map((h) => new Paragraph({ style: 'Guidance', numbering: { reference: 'bullets', level: 0 }, children: [new TextRun(h)] })),
    // Not Guidance style: "delete all guidance" (Select Text with Similar Formatting) must leave the licence notice in place.
    ...(t.attribution?.length
      ? [
          new Paragraph({ style: 'SectionLabel', spacing: { before: 240 }, children: [new TextRun('Licence and credit')] }),
          ...t.attribution.map((a) => new Paragraph({ style: 'Note', children: [new TextRun(a)] })),
        ]
      : []),
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({ style: 'TOCHeading', children: [new TextRun('Contents')] }),
    new TableOfContents('Contents', { hyperlink: true, headingStyleRange: '1-3' }),
    new Paragraph({ children: [new PageBreak()] }),
  ]

  const muted = { size: pt(8), color: HOUSE.muted }
  const doc = new Document({
    creator: '',
    lastModifiedBy: '',
    title: t.name,
    description: t.summary,
    customProperties: [{ name: 'Version', value: '0.1' }, { name: 'Template', value: mark }],
    features: { updateFields: true },
    styles: {
      default: {
        document: { run: { font: HOUSE.bodyFont, size: pt(11), color: HOUSE.ink }, paragraph: { spacing: { after: 120, line: 276 } } },
        heading1: { run: { font: HOUSE.headFont, size: pt(18), bold: true, color: HOUSE.ink }, paragraph: { spacing: { before: 360, after: 120 }, keepNext: true } },
        heading2: { run: { font: HOUSE.headFont, size: pt(14), bold: true, color: HOUSE.cyan }, paragraph: { spacing: { before: 280, after: 100 }, keepNext: true } },
        heading3: { run: { font: HOUSE.headFont, size: pt(12), bold: true, color: HOUSE.ink }, paragraph: { spacing: { before: 220, after: 80 }, keepNext: true } },
        heading4: { run: { font: HOUSE.headFont, size: pt(11), bold: true, italics: true, color: HOUSE.muted }, paragraph: { spacing: { before: 200, after: 60 }, keepNext: true } },
        title: { run: { font: HOUSE.headFont, size: pt(34), bold: true, color: HOUSE.ink } },
      },
      paragraphStyles: STYLES,
    },
    numbering: {
      config: [
        {
          reference: 'bullets',
          levels: [
            { level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 260 } }, run: { color: HOUSE.cyan } } },
            { level: 1, format: LevelFormat.BULLET, text: '–', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 260 } } } },
          ],
        },
      ],
    },
    sections: [
      {
        properties: { titlePage: true, page: { size: page, margin: MARGIN } },
        headers: {
          default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ ...muted, text: '' }), new SimpleField('TITLE', t.name)] })] }),
          first: new Header({ children: [new Paragraph({ children: [] })] }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                border: { top: { style: BorderStyle.SINGLE, size: 4, color: HOUSE.line, space: 4 } },
                children: [new TextRun({ ...muted, text: 'Version ' }), new SimpleField('DOCPROPERTY Version', '0.1'), new TextRun({ ...muted, text: '   ·   Page ' }), new TextRun({ ...muted, children: [PageNumber.CURRENT] }), new TextRun({ ...muted, text: ' of ' }), new TextRun({ ...muted, children: [PageNumber.TOTAL_PAGES] })],
              }),
              new Paragraph({ style: 'TemplateMark', children: [new TextRun('Template: techieshelp.com')] }),
            ],
          }),
          first: new Footer({ children: [new Paragraph({ children: [] })] }),
        },
        children: [...cover, ...control, ...sections(t.sections, contentWidth)],
      },
    ],
  })
  const buf = await Packer.toBuffer(doc)
  return finishWord(buf, { kind, templateMark: mark })
}
