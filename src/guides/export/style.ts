/**
 * The runbook export's look, in one module (setup guides part 2 §1.3). It uses the house colours and fonts
 * from templates/build/house.ts and the same paragraph style ids as the Runbook / SOP Word template
 * (templates/build/word.ts: Title, Subtitle, Heading1–3, TableText, Code, Note, Warning, Caption), so a
 * runbook pasted into the template keeps its formatting. If the templates pipeline later exports its style
 * list, swap RUNBOOK_STYLES for it here: nothing else needs to change.
 */
import type * as Docx from 'docx'
import { HOUSE } from '../../../templates/build/house'

export const pt = (n: number) => Math.round(n * 2)
export const FONTS = { head: HOUSE.headFont, body: HOUSE.bodyFont, mono: HOUSE.monoFont }
export const COLOURS = { ink: HOUSE.ink, muted: HOUSE.muted, line: HOUSE.line, panel: HOUSE.panel, accent: HOUSE.cyan, accentTint: HOUSE.cyanTint, amber: HOUSE.amber, amberTint: HOUSE.amberTint }
/** A4, 2 cm margins. */
export const PAGE = { width: 11906, height: 16838, margin: 1134 }
export const TEXT_WIDTH = PAGE.width - 2 * PAGE.margin

export function runbookStyles(d: typeof Docx): Docx.IParagraphStyleOptions[] {
  return [
    { id: 'Title', name: 'Title', basedOn: 'Normal', next: 'Normal', run: { font: FONTS.head, size: pt(28), bold: true, color: COLOURS.ink }, paragraph: { spacing: { before: 120, after: 120 } } },
    { id: 'Subtitle', name: 'Subtitle', basedOn: 'Normal', next: 'Normal', run: { font: FONTS.head, size: pt(14), color: COLOURS.muted }, paragraph: { spacing: { before: 0, after: 240 } } },
    { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONTS.head, size: pt(18), bold: true, color: COLOURS.ink }, paragraph: { spacing: { before: 360, after: 120 }, keepNext: true, keepLines: true, outlineLevel: 0 } },
    { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONTS.head, size: pt(14), bold: true, color: COLOURS.accent }, paragraph: { spacing: { before: 280, after: 100 }, keepNext: true, keepLines: true, outlineLevel: 1 } },
    { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONTS.head, size: pt(12), bold: true, color: COLOURS.ink }, paragraph: { spacing: { before: 220, after: 80 }, keepNext: true, keepLines: true, outlineLevel: 2 } },
    { id: 'TableText', name: 'Table Text', basedOn: 'Normal', run: { size: pt(10) }, paragraph: { spacing: { before: 40, after: 40, line: 252 } } },
    { id: 'Caption', name: 'caption', basedOn: 'Normal', next: 'Normal', run: { size: pt(9), italics: true, color: COLOURS.muted }, paragraph: { spacing: { before: 60, after: 200 } } },
    { id: 'Code', name: 'Code', basedOn: 'Normal', run: { font: FONTS.mono, size: pt(9.5), color: COLOURS.ink }, paragraph: { shading: { type: d.ShadingType.CLEAR, fill: COLOURS.panel, color: 'auto' }, spacing: { before: 0, after: 0, line: 252 }, indent: { left: 113, right: 113 } } },
    { id: 'Note', name: 'Note', basedOn: 'Normal', next: 'Normal', run: { size: pt(10.5), color: COLOURS.ink }, paragraph: { shading: { type: d.ShadingType.CLEAR, fill: COLOURS.accentTint, color: 'auto' }, border: { left: { style: d.BorderStyle.SINGLE, size: 18, color: COLOURS.accent, space: 8 } }, indent: { left: 170, right: 113 }, spacing: { before: 160, after: 160 } } },
    { id: 'Warning', name: 'Warning', basedOn: 'Normal', next: 'Normal', run: { size: pt(10.5), color: COLOURS.ink }, paragraph: { shading: { type: d.ShadingType.CLEAR, fill: COLOURS.amberTint, color: 'auto' }, border: { left: { style: d.BorderStyle.SINGLE, size: 18, color: COLOURS.amber, space: 8 } }, indent: { left: 170, right: 113 }, spacing: { before: 160, after: 160 } } },
  ]
}

export const documentDefaults = { run: { font: FONTS.body, size: pt(10.5), color: COLOURS.ink }, paragraph: { spacing: { after: 120, line: 276 } } }
