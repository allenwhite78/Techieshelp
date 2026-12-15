/**
 * The Excel workbook: the month's summary, breakdowns, allocations and one sheet per team, written with the
 * site's small .xlsx writer (`src/itcal/export/xlsx.ts`). Amounts are numbers, so they total and chart in Excel.
 */
import { buildXlsx, sheetName, type Sheet } from '../../itcal/export/xlsx'
import { budgetWord, headline, monthLabel, type ReviewData } from '../review'

const r2 = (n: number) => Math.round(n * 100) / 100

export function workbookSheets(d: ReviewData): Sheet[] {
  const cur = d.currency
  const prev = d.previousPeriod ? monthLabel(d.previousPeriod) : 'Previous month'
  const sheets: Sheet[] = [
    {
      name: 'Summary', table: false,
      columns: [{ header: `${d.project}: ${monthLabel(d.period)}`, width: 34 }, { header: '', width: 26 }, { header: '', width: 40 }],
      rows: [
        ['Cost basis', d.basis === 'billed' ? 'Invoiced (billed)' : 'Amortized (effective)', `Amounts in ${cur}${d.currencies > 1 ? '; other billing currencies left out' : ''}`],
        [],
        ...headline(d).map((h) => [h.label, h.value, h.detail]),
        [],
        ['In short', '', ''],
        ...d.summary.map((s) => [s, '', '']),
        [],
        ['Made with Cloud Cost Explorer, techieshelp.com. Every figure comes from the bills in this project.', '', ''],
      ],
    },
    { name: 'Services', columns: [{ header: 'Service', width: 36 }, { header: `Cost (${cur})`, width: 16 }], rows: d.services.map((s) => [s.name, r2(s.cost)]) },
    { name: 'Accounts', columns: [{ header: 'Account', width: 36 }, { header: `Cost (${cur})`, width: 16 }], rows: d.accounts.map((s) => [s.name, r2(s.cost)]) },
    { name: 'Daily', columns: [{ header: 'Day', width: 14 }, { header: `Cost (${cur})`, width: 16 }], rows: d.current.map((x) => [{ date: x.day }, r2(x.cost)]) },
    {
      name: 'What changed',
      columns: [{ header: 'Service', width: 36 }, { header: monthLabel(d.period), width: 16 }, { header: prev, width: 16 }, { header: 'Change', width: 14 }],
      rows: [...d.movers].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).map((m) => [m.key, r2(m.current), r2(m.previous), r2(m.delta)]),
    },
  ]
  if (d.teams.length) {
    sheets.push({
      name: d.mapName ? `Teams (${d.mapName})` : 'Teams',
      columns: [{ header: 'Team', width: 30 }, { header: 'Own spend', width: 14 }, { header: 'Shared in', width: 14 }, { header: 'Total', width: 14 }, { header: prev, width: 14 }],
      rows: d.teams.map((t) => [t.team, r2(t.direct), r2(t.shared), r2(t.total), t.previous === null ? null : r2(t.previous)]),
    })
    const used = new Set(sheets.map((s) => sheetName(s.name)))
    for (const t of d.teams) {
      let name = sheetName(`Team ${t.team}`)
      for (let i = 2; used.has(name); i++) name = sheetName(`${sheetName(`Team ${t.team}`).slice(0, 27)} ${i}`)
      used.add(name)
      sheets.push({ name, columns: [{ header: 'Service or share', width: 40 }, { header: `Cost (${cur})`, width: 16 }], rows: t.services.map((s) => [s.name, r2(s.cost)]) })
    }
  }
  if (d.tags.length) sheets.push({ name: 'Tag coverage', columns: [{ header: 'Tag key', width: 24 }, { header: 'Tagged', width: 14 }, { header: 'Total', width: 14 }, { header: 'Share', width: 10 }], rows: d.tags.map((t) => [t.key, r2(t.tagged), r2(t.total), Math.round(t.share * 1000) / 10]) })
  if (d.commitments.length) sheets.push({ name: 'Commitments', columns: [{ header: 'Commitment', width: 34 }, { header: 'Type', width: 16 }, { header: 'Provider', width: 14 }, { header: 'Used', width: 12 }, { header: 'Unused', width: 12 }, { header: 'Use %', width: 8 }, { header: 'Ends', width: 14 }], rows: d.commitments.map((c) => [c.name, c.type, c.provider, r2(c.used), r2(c.unused), c.utilisation == null ? null : Math.round(c.utilisation * 100), c.ends ? { date: c.ends } : 'Not known']) })
  if (d.budgets.length) sheets.push({ name: 'Budgets', columns: [{ header: 'Budget', width: 28 }, { header: 'Monthly', width: 12 }, { header: 'Spent', width: 12 }, { header: 'Month-end estimate', width: 18 }, { header: 'Status', width: 14 }], rows: d.budgets.map((b) => [b.name, r2(b.monthly), r2(b.spent), r2(b.forecast), budgetWord(b)]) })
  if (d.anomalies.length) sheets.push({ name: 'Unusual days', columns: [{ header: 'Day', width: 14 }, { header: 'Service', width: 30 }, { header: 'Spent', width: 12 }, { header: 'Usual', width: 12 }], rows: d.anomalies.map((a) => [{ date: a.day }, a.service, r2(a.cost), r2(a.expected)]) })
  if (d.notes.length) sheets.push({ name: 'Notes', columns: [{ header: 'Day', width: 14 }, { header: 'Note', width: 60 }], rows: d.notes.map((n) => [{ date: n.day }, n.text]) })
  return sheets
}

export async function buildWorkbook(d: ReviewData, JSZip: typeof import('jszip')) {
  return buildXlsx(workbookSheets(d), JSZip, { title: `${d.project}: ${monthLabel(d.period)}`, creator: 'Techies Help Cloud Cost Explorer' })
}
