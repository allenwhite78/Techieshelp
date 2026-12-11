/**
 * Studio → Word: the architecture report (decision-studio-exports.md §3). Built in the browser with `docx`
 * (loaded on click), in the house look shared with the guide runbook (src/guides/export/style.ts, from
 * templates/build/house.ts), so the report pasted into the SAD template keeps its formatting.
 *
 * Cover (project, date, notations) · contents · each view as an image with a caption · element catalogue ·
 * relationship table · trademark and attribution notice for the notations used (vendor icons named).
 */
import type * as Docx from 'docx'
import { noticeText, type NoticeNotation } from '../../components/TrademarkNotice'
import { COLOURS, PAGE, TEXT_WIDTH, documentDefaults, runbookStyles } from '../../guides/export/style'
import { ELEMENT, RELATION } from '../../notation/archimate'
import { groupStyle } from '../cloud'
import { C4_NAMES } from '../edit'
import { NOTATION_LABELS, type StudioElement, type StudioProject, type StudioRelationship } from '../model'
import { SOURCE_LINE } from './svg'

/** A view already drawn to PNG: bytes and pixel size (at 1×). */
export type ViewImage = { viewId: string; png: Uint8Array; width: number; height: number }

export const typeName = (e: Pick<StudioElement, 'notation' | 'type' | 'technology'>) =>
  e.notation === 'archimate' ? ELEMENT[e.type]?.label ?? e.type
    : e.notation === 'c4' ? C4_NAMES[e.type] ?? e.type
    : groupStyle(e.notation, e.type)?.label ?? e.technology ?? e.type
export const relName = (r: StudioRelationship) => (r.notation === 'archimate' ? RELATION[r.type]?.label ?? r.type : 'Relationship')
export const notationsUsed = (p: StudioProject) => [...new Set(p.elements.map((e) => e.notation))] as NoticeNotation[]

/** docx sizes images in pixels (96 dpi); a page measure in twips is 15 per pixel. */
const TWIP_PX = 15

export async function buildReport(p: StudioProject, images: ViewImage[], opts: { lib?: typeof Docx; today?: string } = {}): Promise<Docx.Document> {
  const d = opts.lib ?? (await import('docx'))
  const today = opts.today ?? new Date().toISOString().slice(0, 10)
  const used = notationsUsed(p)
  const out: (Docx.Paragraph | Docx.Table | Docx.TableOfContents)[] = []
  const para = (text: string, style?: string) => new d.Paragraph({ style, children: [new d.TextRun(text)] })
  const h = (text: string, level: 1 | 2) => new d.Paragraph({ heading: level === 1 ? d.HeadingLevel.HEADING_1 : d.HeadingLevel.HEADING_2, children: [new d.TextRun(text)] })
  const border = { style: d.BorderStyle.SINGLE, size: 4, color: COLOURS.line }
  const split = (fr: number[]) => { const w = fr.map((x) => Math.floor((TEXT_WIDTH * x) / fr.reduce((a, b) => a + b, 0))); w[w.length - 1]! += TEXT_WIDTH - w.reduce((a, b) => a + b, 0); return w }
  const table = (header: string[], rows: string[][], fr: number[]) => {
    const widths = split(fr)
    const cell = (text: string, w: number, head: boolean) => new d.TableCell({
      width: { size: w, type: d.WidthType.DXA },
      shading: head ? { type: d.ShadingType.CLEAR, color: 'auto', fill: COLOURS.panel } : undefined,
      margins: { top: 60, bottom: 60, left: 100, right: 100 },
      borders: { top: border, bottom: border, left: border, right: border },
      children: [new d.Paragraph({ style: 'TableText', children: [new d.TextRun({ text, bold: head })] })],
    })
    return new d.Table({
      width: { size: TEXT_WIDTH, type: d.WidthType.DXA }, columnWidths: widths,
      rows: [header, ...rows].map((r, i) => new d.TableRow({ tableHeader: i === 0, cantSplit: true, children: r.map((c, k) => cell(c, widths[k]!, i === 0)) })),
    })
  }

  // Cover
  out.push(new d.Paragraph({ style: 'Title', children: [new d.TextRun(p.name || 'Architecture diagrams')] }))
  out.push(para(`Architecture report · ${used.map((n) => NOTATION_LABELS[n]).join(', ') || NOTATION_LABELS[p.notation]} · ${today}`, 'Subtitle'))
  out.push(para(`${p.views.length} view${p.views.length === 1 ? '' : 's'}, ${p.elements.length} element${p.elements.length === 1 ? '' : 's'} and ${p.relationships.length} relationship${p.relationships.length === 1 ? '' : 's'}.`))

  // Contents (Word fills this in when the document is opened and fields are updated)
  out.push(h('Contents', 1))
  out.push(new d.TableOfContents('Contents', { hyperlink: true, headingStyleRange: '1-2' }))
  out.push(para('Right-click the contents and choose Update Field if it’s empty.', 'Caption'))

  // Views
  out.push(h('Views', 1))
  const maxW = TEXT_WIDTH / TWIP_PX
  const maxH = (PAGE.height - 2 * PAGE.margin) / TWIP_PX * 0.62
  p.views.forEach((v, i) => {
    out.push(h(v.name, 2))
    const img = images.find((x) => x.viewId === v.id)
    if (img) {
      const k = Math.min(1, maxW / img.width, maxH / img.height)
      // An explicit automatic line height: the house default line spacing would clip a picture in some readers.
      out.push(new d.Paragraph({ alignment: d.AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 60, line: 240, lineRule: d.LineRuleType.AUTO }, children: [new d.ImageRun({ type: 'png', data: img.png, transformation: { width: Math.round(img.width * k), height: Math.round(img.height * k) }, altText: { name: v.name, title: v.name, description: `${p.name}: ${v.name}` } })] }))
    }
    out.push(para(`Figure ${i + 1}: ${v.name}`, 'Caption'))
  })

  // Element catalogue
  out.push(h('Element catalogue', 1))
  const els = [...p.elements].sort((a, b) => typeName(a).localeCompare(typeName(b)) || a.name.localeCompare(b.name))
  out.push(els.length
    ? table(['Name', 'Type', 'Notation', 'Documentation'], els.map((e) => [e.name || '(unnamed)', typeName(e), NOTATION_LABELS[e.notation], [e.description, e.documentation].filter(Boolean).join(' ') || '']), [3, 2, 1.4, 5])
    : para('No elements yet.'))

  // Relationships
  out.push(h('Relationships', 1))
  const name = (id: string) => p.elements.find((e) => e.id === id)?.name || '(unnamed)'
  out.push(p.relationships.length
    ? table(['From', 'Relationship', 'To', 'Description'], p.relationships.map((r) => [name(r.source), relName(r), name(r.target), [r.name, r.technology ? `[${r.technology}]` : ''].filter(Boolean).join(' ')]), [3, 2, 3, 4])
    : para('No relationships yet.'))

  // Attribution
  out.push(h('Trademarks and attribution', 1))
  for (const line of noticeText(used.length ? used : [p.notation as NoticeNotation])) out.push(para(line))
  const shapes = [used.includes('aws') && 'AWS Architecture Icons', used.includes('azure') && 'Azure icons'].filter(Boolean)
  if (shapes.length) out.push(para(`Shapes: ${shapes.join(' / ')}, shown unchanged.`))
  out.push(para(`Created with ${SOURCE_LINE} on ${today}.`, 'Caption'))

  return new d.Document({
    creator: 'Techies Help',
    title: p.name,
    features: { updateFields: true },
    styles: { default: { document: documentDefaults }, paragraphStyles: runbookStyles(d) },
    sections: [{
      properties: { page: { size: { width: PAGE.width, height: PAGE.height }, margin: { top: PAGE.margin, bottom: PAGE.margin, left: PAGE.margin, right: PAGE.margin } } },
      footers: { default: new d.Footer({ children: [new d.Paragraph({ style: 'Caption', children: [new d.TextRun(SOURCE_LINE)] })] }) },
      children: out,
    }],
  })
}
