/**
 * Review boards (Cost Explorer quality bar §2, "My review board"): pinned cards on a personal dashboard that
 * regenerates for whichever month is chosen, and the single source every export is built from (PowerPoint board
 * pack, Excel workbook, per-team PDFs, interactive HTML). One function gathers the month's figures; the boards
 * and the exports only arrange them, so a number in a slide is always the number on screen.
 */
import type { SqlEngine } from '../engines/sql/engine'
import { NO_FILTERS, allDays, breakdown, dailySeries, movers, periodTotal, serviceDays, type CostFilters, type Day, type Mover } from './analysis'
import {
  NO_TAG_RULES, UNMAPPED, allocate, budgetStatus, canonicalKeys, commitmentCoverage, commitments, mappedFlows, notesIn, rawKeySpend, scopeWhere, tagCoverage,
  type Annotation, type BudgetStatus, type Commitment, type Coverage,
} from './business'
import { findAnomalies, forecastMonth, summarise, waterfall, type Anomaly, type Forecast, type WaterfallStep } from './insights'
import { comparePeriod, cryptoId, type CostProject } from './project'

// ─── Boards ──────────────────────────────────────────────────────────────────────────────────────────────────────

export type WidgetKind = 'headline' | 'summary' | 'trend' | 'changes' | 'services' | 'accounts' | 'unusual' | 'teams' | 'tags' | 'commitments' | 'budgets' | 'notes'
/** 1 = a third of the row, 2 = two thirds, 3 = the whole row (one column on phones). */
export type WidgetSize = 1 | 2 | 3
export type Widget = { id: string; kind: WidgetKind; size: WidgetSize }
export type Board = { id: string; name: string; widgets: Widget[] }

export const WIDGETS: Record<WidgetKind, { label: string; about: string; size: WidgetSize }> = {
  headline: { label: 'Headline figures', about: 'Total, change, month-end estimate, budget and unusual days', size: 3 },
  summary: { label: 'In short', about: 'What changed, in plain words', size: 2 },
  trend: { label: 'Daily trend', about: 'This month against the comparison month, with the month-end estimate', size: 3 },
  changes: { label: 'What changed', about: 'The biggest increases and decreases by service', size: 2 },
  services: { label: 'Top services', about: 'The ten services that cost most', size: 1 },
  accounts: { label: 'Top accounts', about: 'The ten accounts that cost most', size: 1 },
  unusual: { label: 'Unusual days', about: 'Days a service spent well above its usual', size: 1 },
  teams: { label: 'Teams', about: 'What each team costs after sharing rules', size: 2 },
  tags: { label: 'Tag coverage', about: 'How much spend carries each tag', size: 1 },
  commitments: { label: 'Commitments', about: 'Reservations and savings plans: use and end dates', size: 2 },
  budgets: { label: 'Budgets', about: 'Each budget against its month-end estimate', size: 2 },
  notes: { label: 'Notes', about: 'Your notes on this month’s timeline', size: 1 },
}
export const WIDGET_KINDS = Object.keys(WIDGETS) as WidgetKind[]

export const widget = (kind: WidgetKind, id: string = cryptoId()): Widget => ({ id, kind, size: WIDGETS[kind].size })

/** The board every project starts with: a monthly review in the order a review meeting goes. */
export function defaultBoard(name = 'Monthly review', id: string = cryptoId()): Board {
  return { id, name, widgets: (['headline', 'summary', 'unusual', 'trend', 'changes', 'services', 'teams', 'commitments', 'budgets', 'tags', 'notes'] as WidgetKind[]).map((k, i) => widget(k, `${id}-${i}`)) }
}

/** The project's boards, with the default one when there are none yet (not saved until the reader changes it). */
export const boardsOf = (p: Pick<CostProject, 'boards' | 'id'>): Board[] => (p.boards?.length ? p.boards : [defaultBoard('Monthly review', `${p.id}-board`)])

export function addWidget(b: Board, kind: WidgetKind, id?: string): Board {
  return { ...b, widgets: [...b.widgets, widget(kind, id)] }
}
export const removeWidget = (b: Board, id: string): Board => ({ ...b, widgets: b.widgets.filter((w) => w.id !== id) })
export const resizeWidget = (b: Board, id: string, size: WidgetSize): Board => ({ ...b, widgets: b.widgets.map((w) => (w.id === id ? { ...w, size } : w)) })
/** Move a card to a new position (drag and drop), or by -1/+1 (keyboard). Positions outside the board clamp. */
export function moveWidget(b: Board, id: string, to: number): Board {
  const from = b.widgets.findIndex((w) => w.id === id)
  if (from < 0) return b
  const list = [...b.widgets]
  const [w] = list.splice(from, 1)
  list.splice(Math.max(0, Math.min(list.length, to)), 0, w!)
  return { ...b, widgets: list }
}
/** Put a changed board back into the project's list (adding the default board on first change). */
export function saveBoard(p: CostProject, b: Board): CostProject {
  const list = boardsOf(p)
  return { ...p, boards: list.some((x) => x.id === b.id) ? list.map((x) => (x.id === b.id ? b : x)) : [...list, b], activeBoard: b.id }
}

// ─── Pinning ────────────────────────────────────────────────────────────────────────────────────────────────────

/** Which cards each view offers to pin (the toolbar's "Pin to board"). */
export const PINNABLE: Record<string, WidgetKind[]> = {
  overview: ['headline', 'summary', 'trend', 'unusual', 'notes'],
  changes: ['changes', 'summary'],
  map: ['services', 'accounts'],
  calendar: ['unusual', 'trend'],
  teams: ['teams'],
  tags: ['tags'],
  commitments: ['commitments'],
  budgets: ['budgets'],
}

/** Pin a card to the project's active board; returns the board it went to. */
export function pin(project: CostProject, kind: WidgetKind, boardId?: string): { project: CostProject; board: Board; already: boolean } {
  const boards = boardsOf(project)
  const board = boards.find((b) => b.id === (boardId ?? project.activeBoard)) ?? boards[0]!
  // A card shows the same figures wherever it sits, so a board holds each kind once.
  if (board.widgets.some((w) => w.kind === kind)) return { project, board, already: true }
  const next = addWidget(board, kind)
  return { project: saveBoard(project, next), board: next, already: false }
}

// ─── The month's figures ─────────────────────────────────────────────────────────────────────────────────────────

export type TeamRow = { team: string; total: number; direct: number; shared: number; previous: number | null; services: { name: string; cost: number }[] }
export type BudgetRow = { name: string; monthly: number; spent: number; forecast: number; status: BudgetStatus }

export type ReviewData = {
  project: string
  period: string
  previousPeriod?: string
  currency: string
  /** Billing currencies in view; figures are in `currency` when there's more than one. */
  currencies: number
  basis: 'billed' | 'effective'
  total: number
  previousTotal: number | null
  current: Day[]
  previous: Day[]
  forecast: Forecast
  movers: Mover[]
  steps: WaterfallStep[]
  summary: string[]
  services: { name: string; cost: number }[]
  accounts: { name: string; cost: number }[]
  anomalies: Anomaly[]
  /** The active mapping's name, and each team after sharing rules (empty without a mapping). */
  mapName?: string
  teams: TeamRow[]
  tags: Coverage[]
  commitments: Commitment[]
  coverage: { covered: number; onDemand: number; share: number | null }
  budgets: BudgetRow[]
  notes: Annotation[]
}

const money0 = (currency: string) => (n: number) => {
  try { return new Intl.NumberFormat('en-GB', { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n) } catch { return n.toFixed(2) }
}
export const formatMoney = money0
export const monthLabel = (period: string) => {
  const [y, m] = period.split('-').map(Number) as [number, number]
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
}

/** Team totals after sharing rules, plus each team's own services, for one month. */
async function teamsFor(e: SqlEngine, p: CostProject, f: CostFilters, period: string): Promise<{ name?: string; rows: { team: string; total: number; direct: number; shared: number; services: { name: string; cost: number }[] }[] }> {
  const map = (p.maps ?? []).find((m) => m.id === p.activeMap) ?? p.maps?.[0]
  if (!map) return { rows: [] }
  const tags = p.tagRules ?? NO_TAG_RULES
  const flows = await mappedFlows(e, f, p.settings, period, map, tags, 'service', 12)
  const direct = new Map<string, number>()
  for (const fl of flows) direct.set(fl.target, (direct.get(fl.target) ?? 0) + fl.cost)
  const alloc = allocate([...direct].map(([target, cost]) => ({ target, cost })), map.shares)
  const pools = new Set(map.shares.map((s) => s.source || UNMAPPED))
  const rows = alloc.totals.map((t) => {
    const own = flows.filter((x) => x.target === t.target).map((x) => ({ name: x.source, cost: x.cost }))
    const shared = alloc.flows.filter((x) => x.to === t.target && x.from !== t.target).map((x) => ({ name: `Share of ${x.from}`, cost: x.pence / 100 }))
    return { team: t.target, total: t.pence / 100, direct: t.direct / 100, shared: t.shared / 100, services: pools.has(t.target) ? own : [...own, ...shared].sort((a, b) => b.cost - a.cost) }
  })
  return { name: map.name, rows }
}

/** Everything a board and its exports show for one month, with the reader's filters, settings and rules. */
export async function reviewData(e: SqlEngine, p: CostProject, period: string, periods: string[]): Promise<ReviewData> {
  const f = p.filters ?? NO_FILTERS
  const s = p.settings
  const prev = comparePeriod(period, p.compareTo ?? 'previous', periods)
  const t = await periodTotal(e, f, s, period)
  const pt = prev ? await periodTotal(e, f, s, prev) : []
  const currency = t[0]?.currency ?? pt[0]?.currency ?? 'GBP'
  const money = money0(currency)
  const [current, previous, history, sd, mv, services, accounts] = await Promise.all([
    dailySeries(e, f, s, period),
    prev ? dailySeries(e, f, s, prev) : Promise.resolve([] as Day[]),
    allDays(e, f, s),
    serviceDays(e, f, s),
    prev ? movers(e, f, s, 'service', period, prev) : Promise.resolve([] as Mover[]),
    breakdown(e, f, s, 'service', period, 10),
    breakdown(e, f, s, 'account', period, 10),
  ])
  const total = Number(t.find((x) => x.currency === currency)?.total ?? 0)
  const previousTotal = prev ? Number(pt.find((x) => x.currency === currency)?.total ?? 0) : null
  const forecast = forecastMonth(history.filter((d) => d.day <= (current.at(-1)?.day ?? `${period}-31`)), period)
  const anomalies = findAnomalies(sd, period, p.sensitivity ?? 'normal', 5, p.serviceSensitivity ?? {})
  const label = monthLabel(period)
  const prevLabel = prev ? monthLabel(prev) : 'the month before'
  const summary = summarise({ current: total, previous: previousTotal ?? 0, currentLabel: label, previousLabel: prevLabel, movers: mv, unusualDays: new Set(anomalies.map((a) => a.day)).size, money })
  const steps = previousTotal !== null ? waterfall(mv, previousTotal, total, prevLabel, label) : []

  const tm = await teamsFor(e, p, f, period)
  const tmPrev = prev && tm.rows.length ? await teamsFor(e, p, f, prev) : { rows: [] }
  const teams: TeamRow[] = tm.rows.map((r) => ({ ...r, previous: prev ? (tmPrev.rows.find((x) => x.team === r.team)?.total ?? 0) : null }))

  const tagRules = p.tagRules ?? NO_TAG_RULES
  const keys = canonicalKeys((await rawKeySpend(e, f, s, period)).map((k) => k.name), tagRules).slice(0, 8)
  const [tags, items, coverage] = await Promise.all([
    keys.length ? tagCoverage(e, f, s, period, keys, tagRules) : Promise.resolve([] as Coverage[]),
    commitments(e, f, s, period, p.commitmentEnds ?? {}),
    commitmentCoverage(e, f, s, period),
  ])

  const budgets: BudgetRow[] = []
  for (const b of p.budgets ?? []) {
    const bf = { ...f, sql: scopeWhere(b.scope, p.maps ?? [], tagRules) }
    const [bt, cur, hist] = await Promise.all([periodTotal(e, bf, s, period), dailySeries(e, bf, s, period), allDays(e, bf, s)])
    const fc = forecastMonth(hist.filter((d) => d.day <= (cur.at(-1)?.day ?? `${period}-31`)), period)
    const spent = Number(bt[0]?.total ?? 0)
    const est = fc.complete ? spent : spent + Math.max(0, fc.total - fc.observed)
    budgets.push({ name: b.name, monthly: b.monthly, spent, forecast: est, status: budgetStatus(spent, est, b).status })
  }
  return {
    project: p.name, period, previousPeriod: prev, currency, currencies: Math.max(1, t.length), basis: s.costBasis,
    total, previousTotal, current, previous, forecast, movers: mv, steps, summary,
    services: services.map((x) => ({ name: x.key, cost: x.cost })), accounts: accounts.map((x) => ({ name: x.key, cost: x.cost })),
    anomalies, mapName: tm.name, teams, tags, commitments: items, coverage, budgets, notes: notesIn(p.annotations, period),
  }
}

/** Headline figures as label/value pairs, shared by the board, the slides and the workbook. */
export function headline(d: ReviewData): { label: string; value: string; detail: string }[] {
  const money = money0(d.currency)
  const diff = d.previousTotal !== null ? d.total - d.previousTotal : null
  const pct = d.previousTotal ? (diff! / Math.abs(d.previousTotal)) * 100 : null
  const over = d.budgets.filter((b) => b.status !== 'good').length
  return [
    { label: d.forecast.complete ? `${monthLabel(d.period)} total` : `${monthLabel(d.period)} so far`, value: money(d.total), detail: d.basis === 'billed' ? 'Invoiced (billed) cost' : 'Amortized (effective) cost' },
    { label: d.previousPeriod ? `Compared with ${monthLabel(d.previousPeriod)}` : 'Compared with last month', value: diff === null ? '–' : `${diff < 0 ? '−' : '+'}${money(Math.abs(diff))}`, detail: pct === null ? 'Nothing to compare with yet' : `${pct > 0 ? '+' : ''}${pct.toFixed(1)}%` },
    { label: d.forecast.complete ? 'Month complete' : 'Estimated month end', value: money(d.forecast.total), detail: d.forecast.complete ? 'The bill covers every day' : `${money(d.forecast.low)} to ${money(d.forecast.high)}` },
    { label: 'Budgets', value: d.budgets.length ? `${d.budgets.length - over} of ${d.budgets.length} on track` : 'None set', detail: over ? `${over} need${over === 1 ? 's' : ''} attention` : d.budgets.length ? 'All on track' : 'Add one in the Budgets view' },
    { label: 'Unusual days', value: String(new Set(d.anomalies.map((a) => a.day)).size), detail: d.anomalies[0] ? `Biggest: ${d.anomalies[0].service} on ${d.anomalies[0].day}` : 'Nothing out of the ordinary' },
  ]
}

export const STATUS_WORD: Record<BudgetStatus, string> = { good: 'On track', warning: 'Getting close', critical: 'Heading over' }
export const budgetWord = (b: BudgetRow) => (b.status === 'critical' && b.spent > b.monthly ? 'Over budget' : STATUS_WORD[b.status])

/** A file-name stem: project and month, letters, digits and hyphens only. */
export const exportStem = (d: Pick<ReviewData, 'project' | 'period'>, what: string) =>
  `${(d.project || 'cloud-costs').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase() || 'cloud-costs'}-${what}-${d.period}`
