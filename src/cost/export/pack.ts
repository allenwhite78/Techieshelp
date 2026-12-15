/**
 * The board pack: a PowerPoint built from a review board, one slide per card in the board's order, in the house
 * deck style (`src/apps/kit/export/pptx.ts`). Charts are native PowerPoint charts, so the reader can restyle or
 * re-colour them; tables are real tables. Built in the browser; nothing leaves the tab.
 */
import type PptxGenJS from 'pptxgenjs'
import { HOUSE, houseDeck } from '../../apps/kit/export/pptx'
import { daysInMonth } from '../insights'
import { WIDGETS, budgetWord, formatMoney, headline, monthLabel, type Board, type ReviewData, type Widget } from '../review'

const { NAVY, INK, RULE, HEAD_FILL, ACCENT, BODY } = HOUSE
const MUTED = '64748B'
const PREV = '94A3B8'
const SOURCE = 'Techies Help · techieshelp.com'

type Cell = PptxGenJS.TableCell
const border = { type: 'solid' as const, pt: 0.75, color: RULE }
const head = (labels: string[], right: number[] = []): Cell[] => labels.map((t, i) => ({ text: t, options: { bold: true, color: NAVY, fill: { color: HEAD_FILL }, border, align: right.includes(i) ? 'right' : 'left' } }))
const row = (cells: (string | number)[], right: number[] = []): Cell[] => cells.map((t, i) => ({ text: String(t), options: { border, align: right.includes(i) ? 'right' : 'left' } }))

function table(s: PptxGenJS.Slide, rows: Cell[][], colW: number[], name: string, y = BODY.y) {
  s.addTable(rows, { x: BODY.x, y, w: BODY.w, colW, fontSize: 11, color: INK, margin: [3, 5, 3, 5], valign: 'middle', objectName: name, autoPage: false })
}
function empty(s: PptxGenJS.Slide, text: string) {
  s.addText(text, { x: BODY.x, y: BODY.y, w: BODY.w, h: 0.6, fontSize: 16, color: MUTED, margin: 0, isTextBox: true, objectName: 'Nothing to show' })
}
const chartBase = (): PptxGenJS.IChartOpts => ({
  x: BODY.x, y: BODY.y, w: BODY.w, h: BODY.h,
  catAxisLabelColor: MUTED, valAxisLabelColor: MUTED, catAxisLabelFontSize: 10, valAxisLabelFontSize: 10,
  catAxisLabelFontFace: '+mn-lt', valAxisLabelFontFace: '+mn-lt', dataLabelFontFace: '+mn-lt', legendFontFace: '+mn-lt',
  valGridLine: { color: 'E2E8F0', size: 0.5 }, catGridLine: { style: 'none' },
})

/** One slide per card. Exported for tests: the slide titles in order. */
export function slideTitles(board: Board, d: ReviewData): string[] {
  return [`${d.project}: ${monthLabel(d.period)}`, ...board.widgets.map((w) => cardTitle(w, d))]
}
export function cardTitle(w: Pick<Widget, 'kind'>, d: Pick<ReviewData, 'period' | 'mapName'>): string {
  const m = monthLabel(d.period)
  switch (w.kind) {
    case 'headline': return `${m} at a glance`
    case 'summary': return 'In short'
    case 'trend': return `Daily cost, ${m}`
    case 'changes': return 'What changed, by service'
    case 'services': return `Top services, ${m}`
    case 'accounts': return `Top accounts, ${m}`
    case 'unusual': return 'Unusual days'
    case 'teams': return d.mapName ? `${d.mapName}: cost after sharing` : 'Teams'
    case 'tags': return 'Tag coverage'
    case 'commitments': return 'Commitments'
    case 'budgets': return 'Budgets'
    case 'notes': return `Notes for ${m}`
  }
}

function addCard(pres: PptxGenJS, w: Widget, d: ReviewData) {
  const money = formatMoney(d.currency)
  const s = pres.addSlide({ masterName: 'Content' })
  s.addText(cardTitle(w, d), { placeholder: 'title' })
  const notes: string[] = [WIDGETS[w.kind].about + '.']
  switch (w.kind) {
    case 'headline': {
      const h = headline(d)
      const cw = (BODY.w - 0.2 * 4) / 5
      h.forEach((x, i) => {
        const x0 = BODY.x + i * (cw + 0.2)
        s.addShape('rect', { x: x0, y: BODY.y + 0.2, w: cw, h: 2.4, fill: { color: 'F8FAFC' }, line: { color: RULE, width: 0.75 }, objectName: `Figure ${i + 1} card` })
        s.addText(x.label, { x: x0 + 0.12, y: BODY.y + 0.3, w: cw - 0.24, h: 0.6, fontSize: 10, color: MUTED, valign: 'top', margin: 0, isTextBox: true, objectName: `Figure ${i + 1} label` })
        s.addText(x.value, { x: x0 + 0.12, y: BODY.y + 0.95, w: cw - 0.24, h: 0.7, fontSize: x.value.length > 9 ? 15 : 20, bold: true, color: NAVY, valign: 'middle', margin: 0, isTextBox: true, objectName: `Figure ${i + 1} value`, fit: 'shrink' })
        s.addText(x.detail, { x: x0 + 0.12, y: BODY.y + 1.7, w: cw - 0.24, h: 0.8, fontSize: 10, color: INK, valign: 'top', margin: 0, isTextBox: true, objectName: `Figure ${i + 1} detail` })
      })
      notes.push(...h.map((x) => `${x.label}: ${x.value} (${x.detail}).`))
      break
    }
    case 'summary': {
      if (!d.summary.length) { empty(s, 'Nothing to summarise yet.'); break }
      s.addText(d.summary.map((t, i) => ({ text: t, options: { bullet: { indent: 18 }, paraSpaceAfter: 10, breakLine: i < d.summary.length - 1 } })), { x: BODY.x, y: BODY.y, w: BODY.w, h: BODY.h, fontSize: 18, color: INK, valign: 'top', margin: 0, isTextBox: true, objectName: 'Summary' })
      notes.push(...d.summary)
      break
    }
    case 'trend': {
      if (!d.current.length) { empty(s, 'No daily figures for this month.'); break }
      // The chosen month's days only: a longer comparison month is cut to fit rather than padding with zeros.
      const n = Math.max(d.current.length, daysInMonth(d.period))
      const labels = Array.from({ length: n }, (_, i) => String(i + 1))
      const data = [{ name: monthLabel(d.period), labels, values: d.current.map((x) => Math.round(x.cost * 100) / 100) }]
      if (d.previous.length && d.previousPeriod) data.push({ name: monthLabel(d.previousPeriod), labels, values: labels.map((_, i) => d.previous[i]?.cost ?? 0) })
      s.addChart('line', data, { ...chartBase(), chartColors: [ACCENT, PREV], lineSize: 2, lineDataSymbol: 'none', showLegend: data.length > 1, legendPos: 'b', legendFontSize: 10, catAxisTitle: 'Day of the month', showCatAxisTitle: true, catAxisTitleFontSize: 10, catAxisTitleColor: MUTED, valAxisLabelFormatCode: '#,##0', objectName: 'Daily cost chart' })
      notes.push(`Total ${money(d.total)}; ${d.forecast.complete ? 'the month is complete' : `estimated month end ${money(d.forecast.total)}`}.`)
      break
    }
    case 'changes': {
      const mv = [...d.movers].filter((m) => Math.abs(m.delta) >= 0.5).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 8).sort((a, b) => a.delta - b.delta)
      if (!mv.length) { empty(s, d.previousPeriod ? 'Nothing changed by more than a few pence.' : 'Add the month before to see what changed.'); break }
      const labels = mv.map((m) => m.key)
      s.addChart('bar', [
        { name: 'Increase', labels, values: mv.map((m) => (m.delta > 0 ? Math.round(m.delta * 100) / 100 : 0)) },
        { name: 'Decrease', labels, values: mv.map((m) => (m.delta < 0 ? Math.round(m.delta * 100) / 100 : 0)) },
      ], { ...chartBase(), w: BODY.w * 0.62, barDir: 'bar', barGrouping: 'stacked', chartColors: ['B45309', '0F766E'], catAxisLabelPos: 'low', showLegend: true, legendPos: 'b', legendFontSize: 10, valAxisLabelFormatCode: '#,##0', objectName: 'What changed chart' })
      s.addText(d.summary.slice(0, 2).join(' '), { x: BODY.x + BODY.w * 0.65, y: BODY.y, w: BODY.w * 0.35, h: BODY.h, fontSize: 13, color: INK, valign: 'top', margin: 0, isTextBox: true, objectName: 'What changed summary' })
      notes.push(...[...mv].reverse().map((m) => `${m.key}: ${m.delta > 0 ? '+' : '-'}${money(Math.abs(m.delta))}.`))
      break
    }
    case 'services':
    case 'accounts': {
      const top = (w.kind === 'services' ? d.services : d.accounts).slice(0, 10)
      if (!top.length) { empty(s, 'No spend this month.'); break }
      // Horizontal bars draw the first category at the bottom, so the biggest goes last.
      const items = [...top].reverse()
      s.addChart('bar', [{ name: 'Cost', labels: items.map((x) => x.name), values: items.map((x) => Math.round(x.cost * 100) / 100) }], { ...chartBase(), barDir: 'bar', chartColors: [ACCENT], showLegend: false, showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 9, dataLabelColor: INK, dataLabelFormatCode: '#,##0', valAxisLabelFormatCode: '#,##0', objectName: `${w.kind === 'services' ? 'Services' : 'Accounts'} chart` })
      notes.push(...top.map((x) => `${x.name}: ${money(x.cost)}.`))
      break
    }
    case 'unusual': {
      if (!d.anomalies.length) { empty(s, 'No unusual days this month.'); break }
      table(s, [head(['Day', 'Service', 'Spent', 'Usual'], [2, 3]), ...d.anomalies.slice(0, 10).map((a) => row([a.day, a.service, money(a.cost), money(a.expected)], [2, 3]))], [1.6, 4, 1.6, 1.6], 'Unusual days table')
      break
    }
    case 'teams': {
      if (!d.teams.length) { empty(s, 'No mapping yet. Map accounts, services or tags to teams in the Teams view.'); break }
      const r = [2, 3, 4, 5]
      table(s, [head(['Team', 'Own spend', 'Shared in', 'Total', 'Last month'], r.map((x) => x - 1)), ...d.teams.slice(0, 11).map((t) => row([t.team, money(t.direct), money(t.shared), money(t.total), t.previous === null ? '–' : money(t.previous)], [1, 2, 3, 4]))], [3, 1.45, 1.45, 1.45, 1.45], 'Teams table')
      break
    }
    case 'tags': {
      if (!d.tags.length) { empty(s, 'No tags in this month’s bill.'); break }
      const items = d.tags.slice(0, 8).reverse()
      s.addChart('bar', [{ name: 'Share of spend tagged', labels: items.map((t) => t.key), values: items.map((t) => Math.round(t.share * 1000) / 10) }], { ...chartBase(), barDir: 'bar', chartColors: [ACCENT], showLegend: false, valAxisMinVal: 0, valAxisMaxVal: 100, showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 9, dataLabelColor: INK, dataLabelFormatCode: '0"%"', valAxisLabelFormatCode: '0"%"', objectName: 'Tag coverage chart' })
      break
    }
    case 'commitments': {
      if (!d.commitments.length) { empty(s, 'No reservations or savings plans in this month’s bill.'); break }
      table(s, [head(['Commitment', 'Type', 'Used', 'Unused', 'Use', 'Ends'], [2, 3, 4]), ...d.commitments.slice(0, 10).map((c) => row([c.name, c.type, money(c.used), money(c.unused), c.utilisation == null ? '–' : `${Math.round(c.utilisation * 100)}%`, c.ends ?? 'Not known'], [2, 3, 4]))], [3, 1.4, 1.2, 1.2, 0.8, 1.2], 'Commitments table')
      if (d.coverage.share != null) notes.push(`Commitments covered ${Math.round(d.coverage.share * 100)}% of eligible usage.`)
      break
    }
    case 'budgets': {
      if (!d.budgets.length) { empty(s, 'No budgets yet. Add them in the Budgets view.'); break }
      table(s, [head(['Budget', 'Monthly', 'Spent', 'Month-end estimate', 'Status'], [1, 2, 3]), ...d.budgets.map((b) => row([b.name, money(b.monthly), money(b.spent), money(b.forecast), budgetWord(b)], [1, 2, 3]))], [2.8, 1.4, 1.4, 1.8, 1.4], 'Budgets table')
      break
    }
    case 'notes': {
      if (!d.notes.length) { empty(s, 'No notes this month. Add them from the Overview trend.'); break }
      s.addText(d.notes.map((n, i) => ({ text: `${n.day}: ${n.text}`, options: { bullet: { indent: 18 }, paraSpaceAfter: 6, breakLine: i < d.notes.length - 1 } })), { x: BODY.x, y: BODY.y, w: BODY.w, h: BODY.h, fontSize: 16, color: INK, valign: 'top', margin: 0, isTextBox: true, objectName: 'Notes' })
      break
    }
  }
  s.addNotes(notes.join('\n'))
}

export async function buildBoardPack(board: Board, d: ReviewData, Lib?: typeof PptxGenJS): Promise<PptxGenJS> {
  const P = Lib ?? (await import('pptxgenjs')).default
  const title = `${d.project}: ${monthLabel(d.period)}`
  const pres = houseDeck(P, title, SOURCE)
  const t = pres.addSlide({ masterName: 'Title' })
  t.addText(title, { placeholder: 'title' })
  t.addText(`${board.name} · ${d.basis === 'billed' ? 'invoiced (billed) cost' : 'amortized (effective) cost'} in ${d.currency}${d.currencies > 1 ? ' (other billing currencies left out)' : ''}`, { placeholder: 'body' })
  t.addNotes(`Built from the "${board.name}" board in Cloud Cost Explorer. Every figure comes from the bills loaded into the project.`)
  for (const w of board.widgets) addCard(pres, w, d)
  return pres
}
