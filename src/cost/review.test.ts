import { describe, expect, it } from 'vitest'
import JSZip from 'jszip'
import * as PdfLib from 'pdf-lib'
import PptxGenJS from 'pptxgenjs'
import { nodeEngine } from '../engines/sql/node'
import { packPptx } from '../apps/kit/export/pptx'
import { importFile } from './import/import'
import { sampleCsv } from './sample'
import { newProject, projectPeriods, type CostProject } from './project'
import type { BusinessMap } from './business'
import { WIDGET_KINDS, pin, addWidget, boardsOf, defaultBoard, headline, moveWidget, removeWidget, resizeWidget, reviewData, saveBoard } from './review'
import { buildBoardPack, slideTitles } from './export/pack'
import { workbookSheets, buildWorkbook } from './export/workbook'
import { buildTeamPdf, buildTeamPdfs, teamFileName } from './export/teams'
import { buildDashboardHtml, scriptJson } from './export/html'

const ANCHOR = new Date(Date.UTC(2026, 11, 14))

const MAP: BusinessMap = {
  id: 'm1', name: 'Teams',
  rules: [
    { id: 'r1', target: 'Web', field: 'service', op: 'starts', value: 'Amazon' },
    { id: 'r2', target: 'Data', field: 'service', op: 'contains', value: 'SQL' },
    { id: 'r3', target: 'Shared platform', field: 'service', op: 'is', value: 'Tax' },
  ],
  shares: [{ id: 's1', source: 'Shared platform', method: 'even', to: ['Web', 'Data'] }],
}

async function setup() {
  const e = await nodeEngine()
  const csv = sampleCsv(ANCHOR)
  const r = await importFile(e, 'f1', new TextEncoder().encode(csv))
  if (!r.ok) throw new Error(r.error)
  const p: CostProject = {
    ...newProject('Contoso: sample', ANCHOR, 'p1'),
    files: [{ id: 'f1', name: 'sample.csv', format: r.format, periods: r.periods, accounts: [], importedAt: ANCHOR.toISOString(), size: csv.length, reconciliation: r.reconciliation, sample: true } as never],
    maps: [MAP], activeMap: 'm1',
    budgets: [{ id: 'b1', name: 'Everything', monthly: 5000, scope: { kind: 'all' }, amber: 0.8, red: 1 }],
    annotations: [{ id: 'n1', day: '2026-11-10', text: 'Started the Graviton move' }],
  }
  const periods = r.periods.slice().sort()
  return { e, p, periods }
}

describe('boards', () => {
  it('starts with a monthly review and edits immutably', () => {
    const b = defaultBoard('Board pack', 'b')
    expect(b.widgets.map((w) => w.kind)).toEqual(['headline', 'summary', 'unusual', 'trend', 'changes', 'services', 'teams', 'commitments', 'budgets', 'tags', 'notes'])
    const moved = moveWidget(b, 'b-3', 0)
    expect(moved.widgets[0]!.kind).toBe('trend')
    expect(b.widgets[0]!.kind).toBe('headline')
    expect(moveWidget(b, 'b-0', 99).widgets.at(-1)!.kind).toBe('headline')
    expect(moveWidget(b, 'nope', 1)).toBe(b)
    expect(removeWidget(b, 'b-1').widgets).toHaveLength(10)
    expect(resizeWidget(b, 'b-1', 3).widgets[1]!.size).toBe(3)
    expect(addWidget(b, 'accounts', 'x').widgets.at(-1)).toEqual({ id: 'x', kind: 'accounts', size: 1 })
  })
  it('saves the default board into the project on first change', () => {
    const p = newProject('x', ANCHOR, 'p')
    const [b] = boardsOf(p)
    const p2 = saveBoard(p, removeWidget(b!, b!.widgets[0]!.id))
    expect(p2.boards).toHaveLength(1)
    expect(p2.activeBoard).toBe(b!.id)
    expect(saveBoard(p2, defaultBoard('Platform team', 'b2')).boards).toHaveLength(2)
  })
})

describe('pinning', () => {
  it('adds a card once per board', () => {
    const p = newProject('x', ANCHOR, 'p')
    const a = pin(p, 'accounts')
    expect(a.already).toBe(false)
    expect(a.board.widgets.at(-1)!.kind).toBe('accounts')
    const again = pin(a.project, 'accounts')
    expect(again.already).toBe(true)
    expect(again.project).toBe(a.project)
  })
})

describe('review data and exports', async () => {
  const { e, p, periods } = await setup()
  const last = periods.at(-1)!
  const d = await reviewData(e, p, last, periods)

  it('gathers the month with teams after sharing, budgets and notes', () => {
    expect(d.period).toBe(last)
    expect(d.previousPeriod).toBe(periods.at(-2))
    expect(d.total).toBeGreaterThan(0)
    expect(d.summary.length).toBeGreaterThan(0)
    expect(d.services[0]!.cost).toBeGreaterThanOrEqual(d.services[1]!.cost)
    const teamTotal = d.teams.reduce((a, t) => a + Math.round(t.total * 100), 0)
    expect(teamTotal).toBe(Math.round(d.total * 100)) // sharing moves money; it never creates or loses any
    const shared = d.teams.find((t) => t.team === 'Web')!
    expect(shared.shared).toBeGreaterThan(0)
    expect(shared.services.some((s) => s.name === 'Share of Shared platform')).toBe(true)
    expect(d.teams.find((t) => t.team === 'Shared platform')).toBeUndefined()
    expect(d.budgets).toHaveLength(1)
    expect(d.notes.map((n) => n.text)).toEqual(['Started the Graviton move'])
    expect(headline(d)).toHaveLength(5)
  })

  it('board pack: a title slide and one slide per card, and a package PowerPoint opens', async () => {
    const board = defaultBoard('Monthly review', 'b')
    for (const k of WIDGET_KINDS) if (!board.widgets.some((w) => w.kind === k)) board.widgets.push({ id: k, kind: k, size: 1 })
    const pres = await buildBoardPack(board, d, PptxGenJS)
    const buf = await packPptx(pres, JSZip, 'nodebuffer')
    const zip = await JSZip.loadAsync(buf)
    const slides = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))
    expect(slides).toHaveLength(board.widgets.length + 1)
    expect(slideTitles(board, d)).toHaveLength(board.widgets.length + 1)
    const charts = Object.keys(zip.files).filter((f) => /^ppt\/charts\/chart\d+\.xml$/.test(f))
    expect(charts.length).toBeGreaterThanOrEqual(4) // trend, changes, services, accounts, tags: native charts
    const all = (await Promise.all(slides.map((s) => zip.file(s)!.async('string')))).join('')
    expect(all).toContain('Shared in')
  }, 60_000)

  it('workbook: summary, breakdowns and a sheet per team, with numbers as numbers', async () => {
    const sheets = workbookSheets(d)
    const names = sheets.map((s) => s.name)
    expect(names.slice(0, 5)).toEqual(['Summary', 'Services', 'Accounts', 'Daily', 'What changed'])
    expect(names).toContain('Team Web')
    expect(names).toContain('Budgets')
    expect(typeof sheets[1]!.rows[0]![1]).toBe('number')
    const bytes = (await buildWorkbook(d, JSZip)) as Uint8Array
    const zip = await JSZip.loadAsync(bytes)
    expect(Object.keys(zip.files).filter((f) => f.startsWith('xl/worksheets/sheet'))).toHaveLength(sheets.length)
    expect(await zip.file('docProps/core.xml')!.async('string')).toContain('Cloud Cost Explorer')
  })

  it('team PDFs: one per team in a zip, each a real PDF', async () => {
    const web = d.teams.find((t) => t.team === 'Web')!
    const pdf = await buildTeamPdf(d, web, PdfLib, '2026-12-15')
    const doc = await PdfLib.PDFDocument.load(pdf)
    expect(doc.getPageCount()).toBeGreaterThanOrEqual(1)
    expect(doc.getTitle()).toContain('Web')
    const out = await buildTeamPdfs(d, PdfLib, JSZip, '2026-12-15')
    expect(out!.count).toBe(d.teams.filter((t) => t.team !== 'Not mapped').length)
    const zip = await JSZip.loadAsync(out!.zip as Uint8Array)
    expect(Object.keys(zip.files)).toContain(teamFileName(d, 'Web'))
    expect(teamFileName(d, 'Platform & Ops')).toBe(`platform-ops-showback-${last}.pdf`)
    expect(await buildTeamPdfs({ ...d, teams: [] }, PdfLib, JSZip)).toBeNull()
  }, 60_000)

  it('dashboard: one offline file with every month, and nothing that loads from elsewhere', async () => {
    const months = []
    for (const m of projectPeriods(p)) months.push(await reviewData(e, p, m, periods))
    const html = buildDashboardHtml(defaultBoard('Monthly review', 'b'), months, '2026-12-15')
    expect(html).toContain("default-src 'none'")
    expect(html).not.toMatch(/<script[^>]+src=|<link[^>]+href=|<img[^>]+src="http|@import|url\(http/)
    expect(html.replace("http://www.w3.org/2000/svg", "")).not.toMatch(/https?:\/\//) // the SVG namespace is a name, not a request
    const json = html.match(/<script type="application\/json" id="cost-data">([\s\S]*?)<\/script>/)![1]!
    expect(JSON.parse(json)).toHaveLength(months.length)
    expect(scriptJson({ a: '</script><img src=x>' })).not.toContain('</script>')
  }, 60_000)
})
