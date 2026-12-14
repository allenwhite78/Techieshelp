import { describe, expect, it } from 'vitest'
import JSZip from 'jszip'
import { writeFileSync } from 'node:fs'
import { deckMarkdown, eventsJson, fileName, reportMarkdown, toCsv, whatToDo, workbookSheets, type ExportContext } from './content'
import { buildXlsx, excelDate, sheetName } from './xlsx'
import { markdownToHtml, printDocument } from './print'
import { buildDocx } from '../../apps/kit/export/docx'
import { paginate } from '../../apps/kit/export/pptx'
import type { ItEvent, ProductInfo } from '../model'

const ev = (id: string, date: string, over: Partial<ItEvent> = {}): ItEvent => {
  const [product, cycle, milestone] = id.split('/')
  return { id, product: product!, cycle, vendor: 'Contoso', category: 'linux', kind: milestone === 'ga' ? 'arrives' : 'ends', milestone: (milestone ?? 'end-of-support') as ItEvent['milestone'], date, precision: 'day', certainty: 'confirmed', source: 'https://example.com/lifecycle', lastChecked: '2026-12-12', origin: { type: 'curated', by: 't' }, ...over }
}
const EVENTS = [
  ev('os/1/end-of-support', '2026-12-20', { help: [{ label: 'Upgrade Contoso OS', href: '/guides/contoso-os-upgrade' }] }),
  ev('db/9/end-of-support', '2027-02-28', { precision: 'month', certainty: 'announced', notes: 'Move to DB 10, "with care", | test first.' }),
  ev('os/2/ga', '2027-06-01'),
  ev('rt/3/esu-end', '2029-01-31', { source: 'https://example.org/rt' }),
]
const PRODUCTS = new Map<string, ProductInfo>([['os', { id: 'os', name: 'Contoso OS', vendor: 'Contoso', category: 'linux', cycles: [{ id: '1', label: '1' }, { id: '2', label: '2' }] } as ProductInfo]])
const CTX: ExportContext = {
  title: 'Fabrikam servers', events: EVENTS, products: PRODUCTS, today: '2026-12-14', deadlineLabel: 'end of support', filters: 'Ends and arrives, confirmed and announced, all categories',
  register: [{ item: { product: 'os', cycle: '1' }, e: EVENTS[0] }, { item: { product: 'nope', cycle: 'x' } }],
  risk: { total: 1, ended: [], within90: [{ item: { product: 'os', cycle: '1' }, e: EVENTS[0]! }], withinYear: [], exposure: [], unknown: [{ product: 'nope', cycle: 'x' }] },
}

describe('IT Calendar exports', () => {
  it('names files after the stack and the date', () => {
    expect(fileName(CTX, 'xlsx')).toBe('it-calendar-fabrikam-servers-2026-12-14.xlsx')
  })
  it('writes CSV with a byte-order mark, quoting and every traceability column', () => {
    const csv = toCsv(CTX)
    expect(csv.startsWith('﻿Date,Date shown,Precision')).toBe(true)
    expect(csv).toContain('Certainty,Source,Vendor page,Last checked,Our guide')
    expect(csv).toContain('2027-02-28,February 2027,Month only')
    expect(csv).toContain('https://techieshelp.com/guides/contoso-os-upgrade')
    expect(csv.trim().split('\r\n')).toHaveLength(EVENTS.length + 1)
  })
  it('uses our own note as "what to do" when there is one', () => {
    expect(whatToDo(EVENTS[1]!)).toMatch(/^Move to DB 10/)
    expect(whatToDo(EVENTS[3]!)).toMatch(/Paid updates stop/)
  })
  it('builds a report with a summary, horizons and a sources appendix, never showing a month date as a day', () => {
    const md = reportMarkdown(CTX)
    expect(md).toMatch(/^# IT lifecycle report: Fabrikam servers/)
    for (const h of ['## Summary', '## This month', '## Next three months', '## Next year', '## Further ahead', '## Sources']) expect(md).toContain(h)
    expect(md).toContain('| February 2027 |')
    expect(md).not.toContain('28 February 2027')
    expect(md).toContain('/ test first.') // table pipes escaped
    expect(md).toContain('**1** reach their end of support within 90 days')
  })
  it('turns the report into a Word document with real headings and a table per horizon', async () => {
    const d = await import('docx')
    const doc = await buildDocx(reportMarkdown(CTX), { title: 'x', source: 'Techies Help IT Calendar' }, d)
    const buf = await d.Packer.toBuffer(doc)
    const xml = await (await JSZip.loadAsync(buf)).file('word/document.xml')!.async('string')
    expect(xml).toContain('Heading2')
    expect((xml.match(/<w:tbl>/g) ?? []).length).toBeGreaterThanOrEqual(5)
    if (process.env.ITCAL_EXPORT_OUT) writeFileSync(`${process.env.ITCAL_EXPORT_OUT}/report.docx`, buf)
  })
  it('lays the briefing out as slides', () => {
    const p = paginate(deckMarkdown(CTX), 'x')
    expect(p.title).toMatch(/IT lifecycle briefing: December 2026/)
    expect(p.pages.map((x) => x.title)).toEqual(expect.arrayContaining(['Risk horizon', 'This month', 'Next three months', 'Needs action', 'Sources']))
  })
  it('builds a workbook with real dates, a frozen filtered header, a status drop-down and links', async () => {
    expect(excelDate('1900-03-01')).toBe(61)
    expect(sheetName('a/b:c'.repeat(10)).length).toBeLessThanOrEqual(31)
    const sheets = workbookSheets(CTX)
    expect(sheets.map((s) => s.name)).toEqual(['Dates', 'By month', 'My stack', 'Sources', 'About'])
    const out = (await buildXlsx(sheets, JSZip, { title: 'x' })) as Uint8Array
    const zip = await JSZip.loadAsync(out)
    const s1 = await zip.file('xl/worksheets/sheet1.xml')!.async('string')
    expect(s1).toContain('state="frozen"')
    expect(s1).toContain('<autoFilter ref="A1:N5"/>')
    expect(s1).toContain(`<v>${excelDate('2026-12-20')}</v>`)
    expect(s1).toContain('<hyperlinks>')
    const s3 = await zip.file('xl/worksheets/sheet3.xml')!.async('string')
    expect(s3).toContain('type="list"')
    expect(s3).toContain('Not started,Planned,In progress,Done,Not affected')
    expect(Object.keys(zip.files).some((f) => f.endsWith('/'))).toBe(false)
    if (process.env.ITCAL_EXPORT_OUT) writeFileSync(`${process.env.ITCAL_EXPORT_OUT}/workbook.xlsx`, out)
  })
  it('prints the report as HTML with table headers and the timeline figure', () => {
    expect(markdownToHtml('| A | B |\n|---|---|\n| 1 | [x](https://e.com) |')).toContain('<th scope="col">A</th>')
    const html = printDocument(reportMarkdown(CTX), { title: 'R', timeline: { image: 'data:image/png;base64,AA', alt: 'Timeline' } })
    expect(html).toContain('<figure><img src="data:image/png;base64,AA" alt="Timeline">')
    expect(html).toContain('<html lang="en-GB">')
    expect(html).not.toMatch(/<script[^>]*src=/)
  })
  it('exports the events in the site data shape', () => {
    const j = JSON.parse(eventsJson(CTX))
    expect(j.schema).toBe(1)
    expect(j.events).toHaveLength(EVENTS.length)
  })
})
