'use client'
/**
 * Runs an IT Calendar export in the browser (handoff §7). The heavy libraries (docx, pptxgenjs, jszip) load only
 * when an export is chosen. Measured by type only.
 */
import { downloadBlob, downloadText } from '@/apps/kit/download'
import { track } from '@/lib/track'
import type { TimelineRow } from '../logic'
import { timelinePng } from '../ui/paint'
import { deckMarkdown, deckSources, eventsJson, fileName, reportMarkdown, toCsv, workbookSheets, type ExportContext } from './content'

export type ExportType = 'csv' | 'xlsx' | 'docx' | 'pdf' | 'pptx' | 'png' | 'json'

export const EXPORTS: { type: ExportType; label: string; hint: string }[] = [
  { type: 'xlsx', label: 'Excel workbook', hint: 'Dates, by month, my stack register, sources' },
  { type: 'docx', label: 'Word report', hint: 'Lifecycle report by horizon, with sources' },
  { type: 'pdf', label: 'PDF report', hint: 'The same report, to print or save as PDF' },
  { type: 'pptx', label: 'PowerPoint briefing', hint: 'Monthly briefing deck with the timeline' },
  { type: 'csv', label: 'CSV', hint: 'One row per date, for other tools' },
  { type: 'png', label: 'Timeline picture (PNG)', hint: 'The lifecycle timeline as an image' },
  { type: 'json', label: 'JSON', hint: 'The dates in the site’s data format' },
]

const SOURCE = 'Techies Help IT Calendar (techieshelp.com)'
const timelineAlt = (ctx: ExportContext, n: number) => `Lifecycle timeline of ${n} product versions for ${ctx.title}, from a year ago to three years ahead.`

export async function runExport(type: ExportType, ctx: ExportContext, rows: TimelineRow[]): Promise<void> {
  track('itcal_export', { type })
  switch (type) {
    case 'csv':
      downloadText(fileName(ctx, 'csv'), toCsv(ctx), 'text/csv')
      return
    case 'json':
      downloadText(fileName(ctx, 'json'), eventsJson(ctx), 'application/json')
      return
    case 'xlsx': {
      const [{ buildXlsx }, JSZip] = await Promise.all([import('./xlsx'), import('jszip').then((m) => m.default)])
      downloadBlob(fileName(ctx, 'xlsx'), (await buildXlsx(workbookSheets(ctx), JSZip, { title: `IT Calendar: ${ctx.title}` })) as Blob)
      return
    }
    case 'docx': {
      const { docxBlob } = await import('@/apps/kit/export/docx')
      downloadBlob(fileName(ctx, 'docx'), await docxBlob(reportMarkdown(ctx), { title: `IT lifecycle report: ${ctx.title}`, source: SOURCE }))
      return
    }
    case 'pdf': {
      const { printDocument } = await import('./print')
      const tl = rows.length ? timelinePng(rows.slice(0, 40), ctx.today, 4, 1200) : null
      const html = printDocument(reportMarkdown(ctx), { title: `IT lifecycle report: ${ctx.title}`, timeline: tl ? { image: tl.image, alt: timelineAlt(ctx, Math.min(rows.length, 40)) } : undefined })
      const w = window.open('', '_blank')
      if (!w) {
        // Pop-ups blocked: download the page instead; opening it and printing gives the same PDF.
        downloadText(fileName(ctx, 'html'), html, 'text/html')
        return
      }
      w.document.open()
      w.document.write(html)
      w.document.close()
      return
    }
    case 'pptx': {
      const [{ buildPptx, packPptx }, JSZip] = await Promise.all([import('@/apps/kit/export/pptx'), import('jszip').then((m) => m.default)])
      const pres = await buildPptx(deckMarkdown(ctx, { sources: !rows.length }), { title: `IT lifecycle briefing: ${ctx.title}`, source: SOURCE })
      if (rows.length) {
        // The timeline picture, then the sources slide last.
        const tl = timelinePng(rows.slice(0, 14), ctx.today, 4, 1050)
        const s = pres.addSlide({ masterName: 'Content' })
        s.addText(`Timeline: ${ctx.title}`, { placeholder: 'title' })
        const area = { x: 0.6, y: 1.2, w: 8.8, h: 3.9 }
        const k = Math.min(area.w / tl.width, area.h / tl.height)
        s.addImage({ data: tl.image, x: area.x + (area.w - tl.width * k) / 2, y: area.y, w: tl.width * k, h: tl.height * k, altText: timelineAlt(ctx, Math.min(rows.length, 14)) })
        s.addNotes('Supported, extended support (hatched), paid updates (dotted) and ended (faded); the vertical line marks today.')
        const src = pres.addSlide({ masterName: 'Content' })
        src.addText('Sources', { placeholder: 'title' })
        src.addText(deckSources(ctx).map((t) => ({ text: t, options: { bullet: true, breakLine: true } })), { x: 0.6, y: 1.25, w: 8.8, h: 3.85, fontSize: 12, color: '1F2937', valign: 'top', fontFace: 'Calibri' })
      }
      downloadBlob(fileName(ctx, 'pptx'), await packPptx(pres, JSZip, 'blob'))
      return
    }
    case 'png': {
      const tl = timelinePng(rows.slice(0, 80), ctx.today)
      const blob = await (await fetch(tl.image)).blob()
      downloadBlob(fileName(ctx, 'png'), blob)
      return
    }
  }
}

