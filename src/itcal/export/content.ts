/**
 * What goes into every IT Calendar export (handoff §7): built from exactly what the reader is looking at (the
 * current stack, filters and range), with certainty, precision, the source and its last-checked date on every
 * date, so an exported date can always be traced. Pure functions: no DOM, so they run in tests.
 */
import { CATEGORIES, CERTAINTY_LABEL, KIND_LABEL, MILESTONE_LABEL, displayDate, type ItEvent, type ProductInfo } from '../model'
import { HORIZON_LABEL, horizonOf, type Horizon, type Risk } from '../logic'
import type { CellValue, Sheet } from './xlsx'
import { STATUS_LABEL, itemKey, type ItemNote } from '../register'

export const SITE = 'https://techieshelp.com'

export type ExportItem = { product: string; cycle?: string }
export type ExportContext = {
  /** Stack name, or "All products" with no stack. */
  title: string
  /** The dates on screen, after filters. */
  events: ItEvent[]
  products: Map<string, ProductInfo>
  today: string
  /** e.g. "end of support". */
  deadlineLabel: string
  /** One line describing the filters in force. */
  filters: string
  risk?: Risk | null
  /** The stack's items with the deadline chosen for each, when a stack is active. */
  register?: { item: ExportItem; e?: ItEvent; note?: ItemNote }[]
  /** The reader's notes and status, by item (product version or own date). */
  notes?: Map<string, ItemNote>
}

export const STATUS_CHOICES = Object.values(STATUS_LABEL)

const productName = (ctx: ExportContext, e: Pick<ItEvent, 'product'> & { title?: string }) => e.title ?? ctx.products.get(e.product)?.name ?? e.product
const cycleLabel = (ctx: ExportContext, e: { product: string; cycle?: string }) => (e.cycle ? ctx.products.get(e.product)?.cycles.find((c) => c.id === e.cycle)?.label ?? e.cycle : '')
const precisionLabel = (e: ItEvent) => (e.precision === 'day' ? 'Day' : e.precision === 'month' ? 'Month only' : 'Quarter only')
const guide = (e: ItEvent) => e.help?.[0]
const abs = (href: string) => (href.startsWith('http') ? href : `${SITE}${href}`)
const fmtLong = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const cell = (s: string) => s.replace(/\|/g, '/').replace(/\s+/g, ' ').trim()
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'it-calendar'

/** File names: `it-calendar-<stack>-<date>.<ext>`. */
export const fileName = (ctx: Pick<ExportContext, 'title' | 'today'>, ext: string) => `it-calendar-${slug(ctx.title)}-${ctx.today}.${ext}`

/** A plain-English "what to do" for the report: our own note if C2 wrote one, otherwise by kind. */
export function whatToDo(e: ItEvent): string {
  if (e.kind === 'own') return e.notes ?? 'Your own date.'
  if (e.notes) return e.notes
  if (e.kind === 'ends') return e.milestone === 'esu-end' ? 'Paid updates stop: finish the move before this date.' : 'Plan the upgrade, migration or retirement before this date.'
  if (e.kind === 'arrives') return 'Check compatibility and plan when to adopt it.'
  if (e.kind === 'changes') return 'Check whether it applies to you and what must change.'
  return 'Schedule the work for this date.'
}

/** The columns of the CSV and the Excel events sheet. */
export const EVENT_COLUMNS = ['Date', 'Date shown', 'Precision', 'Product', 'Version', 'Vendor', 'Category', 'Kind', 'Milestone', 'Certainty', 'Source', 'Vendor page', 'Last checked', 'Our guide', 'Your status', 'Owner', 'Ticket', 'Your notes'] as const

function eventCells(ctx: ExportContext, e: ItEvent): CellValue[] {
  const g = guide(e)
  const n = ctx.notes?.get(itemKey(e))
  const own = e.kind === 'own'
  return [
    // A month or quarter date is shown as a month, never as the day it's stored on.
    { date: e.date, month: e.precision !== 'day' }, displayDate(e), precisionLabel(e), productName(ctx, e), cycleLabel(ctx, e), e.vendor, CATEGORIES[e.category] ?? e.category,
    KIND_LABEL[e.kind], MILESTONE_LABEL[e.milestone], own ? 'Your own date' : CERTAINTY_LABEL[e.certainty], own ? 'You' : { link: e.source }, e.vendorSource ? { link: e.vendorSource } : '', own ? '' : { date: e.lastChecked }, g ? { link: abs(g.href), text: g.label } : '',
    n ? STATUS_LABEL[n.status] : '', n?.owner ?? '', n?.ticket ?? '', [own ? e.notes : '', n?.notes].filter(Boolean).join(' / '),
  ]
}

const csvField = (v: CellValue) => {
  const s = v === null || v === undefined ? '' : typeof v === 'object' ? ('date' in v ? v.date : v.link) : String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** CSV with a byte-order mark so Excel reads the UTF-8 (en dashes, accents) correctly. */
export function toCsv(ctx: ExportContext): string {
  const lines = [EVENT_COLUMNS.join(','), ...ctx.events.map((e) => eventCells(ctx, e).map(csvField).join(','))]
  return `﻿${lines.join('\r\n')}\r\n`
}

/** The workbook (§7): events, by month, my stack register (with a status drop-down), sources. */
export function workbookSheets(ctx: ExportContext): Sheet[] {
  const widths = [13, 18, 12, 30, 12, 18, 22, 11, 26, 12, 40, 40, 13, 34, 14, 18, 18, 40]
  const sheets: Sheet[] = [
    { name: 'Dates', columns: EVENT_COLUMNS.map((h, i) => ({ header: h, width: widths[i] })), rows: ctx.events.map((e) => eventCells(ctx, e)), lists: [{ col: 14, values: STATUS_CHOICES }] },
  ]
  const months = new Map<string, Record<string, number>>()
  for (const e of ctx.events) {
    const m = e.date.slice(0, 7)
    const r = months.get(m) ?? { ends: 0, arrives: 0, changes: 0, recurring: 0 }
    r[e.kind] = (r[e.kind] ?? 0) + 1
    months.set(m, r)
  }
  sheets.push({
    name: 'By month',
    columns: [{ header: 'Month', width: 14 }, { header: 'Ends', width: 8 }, { header: 'Arrives', width: 9 }, { header: 'Changes', width: 9 }, { header: 'Recurring', width: 10 }, { header: 'Total', width: 8 }],
    rows: [...months.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([m, r]) => [{ date: `${m}-01`, month: true }, r.ends!, r.arrives!, r.changes!, r.recurring!, r.ends! + r.arrives! + r.changes! + r.recurring!]),
  })
  if (ctx.register?.length) {
    sheets.push({
      name: 'My stack',
      columns: [{ header: 'Product', width: 30 }, { header: 'Version', width: 12 }, { header: `Deadline (${ctx.deadlineLabel})`, width: 22 }, { header: 'Date shown', width: 14 }, { header: 'Certainty', width: 12 }, { header: 'Status', width: 14 }, { header: 'Owner', width: 18 }, { header: 'Ticket', width: 16 }, { header: 'Notes', width: 40 }, { header: 'Our guide', width: 34 }, { header: 'Source', width: 40 }],
      rows: ctx.register.map(({ item, e, note }) => [
        productName(ctx, item), cycleLabel(ctx, item), e ? { date: e.date, month: e.precision !== 'day' } : undatedNote(ctx, item) ? 'No end dates published' : 'No date published', e ? displayDate(e) : '', e ? CERTAINTY_LABEL[e.certainty] : '', STATUS_LABEL[note?.status ?? 'not-started'], note?.owner ?? '', note?.ticket ?? '', note?.notes ?? '',
        e && guide(e) ? { link: abs(guide(e)!.href), text: guide(e)!.label } : '', e ? { link: e.source } : undatedNote(ctx, item) ? { link: undatedNote(ctx, item)!.source } : '',
      ]),
      lists: [{ col: 5, values: STATUS_CHOICES }],
    })
  }
  const undated = undatedInStack(ctx)
  if (undated.length) sheets.push({ name: 'No end dates', columns: [{ header: 'Product', width: 30 }, { header: 'What the vendor says', width: 70 }, { header: 'Source', width: 50 }, { header: 'Last checked', width: 14 }], rows: undated.map((p) => [p.name, p.lifecycleNote!.text, { link: p.lifecycleNote!.source }, { date: p.lifecycleNote!.lastChecked }]) })
  sheets.push({ name: 'Sources', columns: [{ header: 'Source', width: 60 }, { header: 'Last checked', width: 14 }, { header: 'Dates', width: 8 }], rows: sourcesOf(ctx).map((s) => [{ link: s.url }, { date: s.checked }, s.count]) })
  sheets.push({ name: 'About', table: false, columns: [{ header: 'IT Calendar export', width: 100 }], rows: aboutLines(ctx).map((l) => [l]) })
  return sheets
}

export function sourcesOf(ctx: ExportContext): { url: string; checked: string; count: number }[] {
  const m = new Map<string, { url: string; checked: string; count: number }>()
  for (const e of ctx.events) {
    if (e.kind === 'own') continue
    const s = m.get(e.source) ?? { url: e.source, checked: e.lastChecked, count: 0 }
    s.count++
    if (e.lastChecked < s.checked) s.checked = e.lastChecked
    m.set(e.source, s)
  }
  return [...m.values()].sort((a, b) => b.count - a.count || a.url.localeCompare(b.url))
}

function aboutLines(ctx: ExportContext): string[] {
  return [
    `${ctx.title}: exported ${fmtLong(ctx.today)} from the Techies Help IT Calendar (${SITE}/apps/it-deadline-calendar).`,
    `What's included: ${ctx.filters}.`,
    'Every date has a source and the date we last checked it. A month or quarter date is only known to that month or quarter: it shows as a month, and sorts on that period’s last day.',
    '"Confirmed" means the vendor publishes the date; "Announced" means the vendor has said it without a dated page; "Expected" is a pattern, not a promise.',
    'Imported dates come from endoflife.date (MIT licence); check the vendor page before acting on a date.',
  ]
}

const undatedNote = (ctx: ExportContext, item: ExportItem) => ctx.products.get(item.product)?.lifecycleNote

/** Products in the stack whose vendor publishes no end dates: what it says instead, and where. */
export function undatedInStack(ctx: ExportContext): ProductInfo[] {
  const ids = new Set((ctx.register ?? []).filter((r) => !r.e).map((r) => r.item.product))
  return [...ids].flatMap((id) => { const p = ctx.products.get(id); return p?.lifecycleNote ? [p] : [] }).sort((a, b) => a.name.localeCompare(b.name))
}

const risks = (ctx: ExportContext) => ctx.risk && (ctx.risk.total || ctx.risk.unknown.length)
  ? [
    `**${ctx.risk.ended.length}** out of support now`,
    `**${ctx.risk.within90.length}** reach their ${ctx.deadlineLabel} within 90 days`,
    `**${ctx.risk.withinYear.length}** reach it within a year`,
    ...(ctx.risk.unknown.length ? [`**${ctx.risk.unknown.length}** have no published date yet`] : []),
  ]
  : []

function byHorizon(ctx: ExportContext): [Horizon, ItEvent[]][] {
  const order: Horizon[] = ['this-month', 'next-3-months', 'this-year', 'next-year', 'later']
  return order.map((h) => [h, ctx.events.filter((e) => horizonOf(e.date, ctx.today) === h)] as [Horizon, ItEvent[]]).filter(([, l]) => l.length)
}

const tableOf = (ctx: ExportContext, list: ItEvent[], withWhat: boolean) => [
  withWhat ? '| Date | Product | Milestone | Certainty | What to do | Our guide |' : '| Date | Product | Milestone | Certainty |',
  withWhat ? '|---|---|---|---|---|---|' : '|---|---|---|---|',
  ...list.map((e) => {
    const name = cell(`${productName(ctx, e)} ${cycleLabel(ctx, e)}`)
    const base = `| ${displayDate(e)} | ${name} | ${MILESTONE_LABEL[e.milestone]} | ${e.kind === 'own' ? 'Yours' : CERTAINTY_LABEL[e.certainty]}`
    if (!withWhat) return `${base} |`
    const g = guide(e)
    const n = ctx.notes?.get(itemKey(e))
    const yours = n ? ` **${STATUS_LABEL[n.status]}**${n.owner ? `, ${n.owner}` : ''}.` : ''
    return `${base} | ${cell(whatToDo(e) + yours)} | ${g ? `[${cell(g.label)}](${abs(g.href)})` : '–'} |`
  }),
].join('\n')

/** The lifecycle report (Word and PDF): summary, then each horizon, then sources. */
export function reportMarkdown(ctx: ExportContext): string {
  const out = [`# IT lifecycle report: ${ctx.title}`, '', `Exported ${fmtLong(ctx.today)} from the Techies Help IT Calendar. ${ctx.filters}.`, '', '## Summary', '']
  const r = risks(ctx)
  if (r.length) out.push(...r.map((x) => `- ${x}`), '')
  out.push(`This report lists **${ctx.events.length}** date${ctx.events.length === 1 ? '' : 's'}${ctx.events.length ? `, from ${displayDate(ctx.events[0]!)} to ${displayDate(ctx.events[ctx.events.length - 1]!)}` : ''}. Every date links to its source in the appendix; check the vendor’s page before acting on it.`, '')
  for (const [h, list] of byHorizon(ctx)) out.push(`## ${HORIZON_LABEL[h]}`, '', tableOf(ctx, list, true), '')
  const undated = undatedInStack(ctx)
  if (undated.length) out.push('## No published end dates', '', 'The vendors of these products don’t say when support ends.', '', '| Product | What the vendor says | Checked |', '|---|---|---|', ...undated.map((p) => `| ${cell(p.name)} | ${cell(p.lifecycleNote!.text)} [Source](${p.lifecycleNote!.source}) | ${fmtLong(p.lifecycleNote!.lastChecked)} |`), '')
  out.push('## Sources', '', '| Source | Last checked | Dates |', '|---|---|---|', ...sourcesOf(ctx).map((s) => `| [${cell(s.url.replace(/^https:\/\//, ''))}](${s.url}) | ${fmtLong(s.checked)} | ${s.count} |`), '')
  out.push('## About these dates', '', ...aboutLines(ctx).slice(2).map((l) => `- ${l}`))
  return out.join('\n')
}

/** The monthly briefing deck: title, risk horizon, this month, next quarter, action needed, sources. The timeline picture slide is added by the caller. */
export function deckMarkdown(ctx: ExportContext, opts: { sources?: boolean } = {}): string {
  const month = new Date(`${ctx.today}T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const out = [`# IT lifecycle briefing: ${month}`, '', `${ctx.title}. ${ctx.filters}.`, '']
  const r = risks(ctx)
  out.push('## Risk horizon', '', ...(r.length ? r.map((x) => `- ${x}`) : [`- **${ctx.events.length}** dates in view`]), '')
  const ofH = (h: Horizon) => ctx.events.filter((e) => horizonOf(e.date, ctx.today) === h && e.kind !== 'recurring')
  for (const h of ['this-month', 'next-3-months'] as Horizon[]) {
    const list = ofH(h)
    out.push(`## ${HORIZON_LABEL[h]}`, '', list.length ? tableOf(ctx, list.slice(0, 40), false) : 'Nothing in this period.', '')
  }
  const action = ctx.risk ? [...ctx.risk.ended, ...ctx.risk.within90].map((x) => x.e) : ctx.events.filter((e) => e.kind === 'ends' && ['this-month', 'next-3-months'].includes(horizonOf(e.date, ctx.today)))
  out.push('## Needs action', '', action.length ? tableOf(ctx, action.slice(0, 30), true) : 'Nothing out of support or ending within 90 days.', '')
  if (opts.sources !== false) out.push('## Sources', '', ...deckSources(ctx).map((l) => `- ${l}`), '')
  return out.join('\n')
}

/** The deck's sources lines (at most 12, busiest first). */
export const deckSources = (ctx: ExportContext) => sourcesOf(ctx).slice(0, 12).map((s) => `${s.url} (checked ${fmtLong(s.checked)}, ${s.count} date${s.count === 1 ? '' : 's'})`)

/** The events in the same shape as /data/it-calendar/events.json, for power users. */
export function eventsJson(ctx: ExportContext): string {
  return JSON.stringify({ schema: 1, exported: ctx.today, title: ctx.title, filters: ctx.filters, source: `${SITE}/data/it-calendar/events.json`, events: ctx.events }, null, 2)
}
