/**
 * IT Calendar studio: pure logic for the screens (build-handoff-it-calendar-studio.md §5–6). No React, no storage:
 * filtering, horizons, grouping, the month grid, a product's lifecycle strip, "my stack" matching and import
 * parsing, and the settings file. Everything here runs in the reader's browser on the static data.
 */
import { CATEGORIES, displayDate, type Category, type EventKind, type ItEvent, type Milestone, type ProductInfo } from './model'

/** 2 (14 Dec 2026): your own dates and notes and status per item. Files from schema 1 still import. */
export const STORE_SCHEMA = 2

// ---------- reader state ----------

export type StackItem = { product: string; cycle?: string }
export type Stack = { id: string; name: string; items: StackItem[]; createdAt: string; updatedAt: string; leadDays?: number }

/** Which milestone counts as "the deadline" for a product (handoff §5 "What counts"). */
export type DeadlineChoice = 'mainstream' | 'support' | 'paid'
export type GroupBy = 'horizon' | 'vendor' | 'category'
export type ViewName = 'list' | 'month' | 'timeline' | 'table'

export type Filters = {
  q: string
  categories: Category[]
  kinds: EventKind[]
  /** Pattern-only dates are off by default (handoff §3). */
  showExpected: boolean
  stackOnly: boolean
  /** Show items that already happened. */
  showPast: boolean
}
export const DEFAULT_FILTERS: Filters = { q: '', categories: [], kinds: [], showExpected: false, stackOnly: false, showPast: false }

export type Settings = { deadline: DeadlineChoice; leadDays: number; groupBy: GroupBy; density: 'comfortable' | 'compact'; weekStart: 0 | 1 }
export const DEFAULT_SETTINGS: Settings = { deadline: 'support', leadDays: 180, groupBy: 'horizon', density: 'comfortable', weekStart: 1 }

export type SavedView = { id: string; name: string; filters: Filters; view: ViewName; groupBy: GroupBy; createdAt: string }

// ---------- dates ----------

import type { CustomEvent, ItemNote } from './register'

const DAY = 86_400_000
const toTime = (d: string) => Date.parse(`${d}T00:00:00Z`)
export const isoDay = (d: Date) => d.toISOString().slice(0, 10)
export const daysBetween = (from: string, to: string) => Math.round((toTime(to) - toTime(from)) / DAY)

export type Horizon = 'past' | 'this-month' | 'next-3-months' | 'this-year' | 'next-year' | 'later'
export const HORIZON_LABEL: Record<Horizon, string> = {
  past: 'Already happened',
  'this-month': 'This month',
  'next-3-months': 'Next three months',
  'this-year': 'Later this year',
  'next-year': 'Next year',
  later: 'Further ahead',
}
export const HORIZON_ORDER: Horizon[] = ['this-month', 'next-3-months', 'this-year', 'next-year', 'later', 'past']

export function horizonOf(date: string, today: string): Horizon {
  if (date < today) return 'past'
  if (date.slice(0, 7) === today.slice(0, 7)) return 'this-month'
  if (daysBetween(today, date) <= 92) return 'next-3-months'
  const y = Number(today.slice(0, 4))
  const dy = Number(date.slice(0, 4))
  if (dy === y) return 'this-year'
  if (dy === y + 1) return 'next-year'
  return 'later'
}

/** "in 31 days", "today", "12 days ago", for day-precision dates; month/quarter dates get "in about N months". */
export function relative(e: Pick<ItEvent, 'date' | 'precision'>, today: string): string {
  const n = daysBetween(today, e.date)
  if (e.precision !== 'day') {
    const months = Math.round(n / 30.4)
    if (Math.abs(months) < 1) return n >= 0 ? 'this month' : 'last month'
    return n >= 0 ? `in about ${months} month${months === 1 ? '' : 's'}` : `about ${-months} month${months === -1 ? '' : 's'} ago`
  }
  if (n === 0) return 'today'
  if (n === 1) return 'tomorrow'
  if (n > 0) return `in ${n} days`
  return n === -1 ? 'yesterday' : `${-n} days ago`
}

// ---------- stacks ----------

export function inStack(e: Pick<ItEvent, 'product' | 'cycle'>, stack: Stack | undefined): boolean {
  if (!stack) return false
  return stack.items.some((i) => i.product === e.product && (!i.cycle || i.cycle === e.cycle))
}

const DEADLINE_MILESTONES: Record<DeadlineChoice, Milestone[]> = {
  mainstream: ['mainstream-end', 'end-of-support', 'end-of-servicing', 'retirement'],
  support: ['end-of-support', 'end-of-servicing', 'retirement'],
  paid: ['esu-end', 'extended-end', 'end-of-support', 'end-of-servicing', 'retirement'],
}

/**
 * The one "deadline" date for a stack item under the reader's choice: the earliest event among the chosen
 * milestones, preferring the first milestone in the list that exists for that cycle.
 */
export function deadlineFor(item: StackItem, events: ItEvent[], choice: DeadlineChoice): ItEvent | undefined {
  const mine = events.filter((e) => e.product === item.product && (!item.cycle || e.cycle === item.cycle) && e.kind === 'ends')
  for (const m of DEADLINE_MILESTONES[choice]) {
    const hit = mine.filter((e) => e.milestone === m).sort((a, b) => a.date.localeCompare(b.date))[0]
    if (hit) return hit
  }
  return undefined
}

export type Urgency = 'ended' | 'soon' | 'warning' | 'fine'
/** How urgent a date is against the reader's lead time ("warn me 180 days before"). */
export function urgency(e: Pick<ItEvent, 'date'>, today: string, leadDays: number): Urgency {
  const n = daysBetween(today, e.date)
  if (n < 0) return 'ended'
  if (n <= 90) return 'soon'
  if (n <= leadDays) return 'warning'
  return 'fine'
}

// ---------- filtering and grouping ----------

export function filterEvents(events: ItEvent[], f: Filters, stack: Stack | undefined, today: string, products?: Map<string, ProductInfo>): ItEvent[] {
  const q = f.q.trim().toLowerCase()
  return events.filter((e) => {
    if (!f.showPast && e.date < today) return false
    if (!f.showExpected && e.certainty === 'expected') return false
    if (f.categories.length && !f.categories.includes(e.category)) return false
    if (f.kinds.length && !f.kinds.includes(e.kind)) return false
    // Your own dates are always yours, so "my stack only" keeps them.
    if (f.stackOnly && e.kind !== 'own' && !inStack(e, stack)) return false
    if (q) {
      const name = e.title ?? products?.get(e.product)?.name ?? e.product
      const hay = `${name} ${e.vendor} ${e.cycle ?? ''} ${e.product} ${CATEGORIES[e.category]}`.toLowerCase()
      if (!q.split(/\s+/).every((w) => hay.includes(w))) return false
    }
    return true
  })
}

/**
 * Products whose vendor publishes no end dates (they carry a lifecycle note instead), under the same search,
 * category and stack filters as the dates. `open` says whether the reader asked for something that found them, so
 * the list can stay folded away otherwise.
 */
export function undatedProducts(products: Iterable<ProductInfo>, f: Pick<Filters, 'q' | 'categories' | 'kinds' | 'stackOnly'>, stack: Stack | undefined): { list: ProductInfo[]; open: boolean } {
  const mine = new Set((stack?.items ?? []).map((i) => i.product))
  const words = f.q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  // A filter for arrivals or changes only isn't asking about when support ends.
  if (f.kinds.length && !f.kinds.includes('ends')) return { list: [], open: false }
  const list = [...products].filter((p) => {
    if (!p.lifecycleNote) return false
    if (f.categories.length && !f.categories.includes(p.category)) return false
    if (f.stackOnly && !mine.has(p.id)) return false
    const hay = `${p.name} ${p.vendor} ${p.id} ${CATEGORIES[p.category]}`.toLowerCase()
    return words.every((w) => hay.includes(w))
  }).sort((a, b) => Number(mine.has(b.id)) - Number(mine.has(a.id)) || a.name.localeCompare(b.name))
  return { list, open: Boolean(words.length || f.categories.length || f.stackOnly || list.some((p) => mine.has(p.id))) }
}

export type Group = { key: string; label: string; events: ItEvent[] }

export function groupEvents(events: ItEvent[], by: GroupBy, today: string): Group[] {
  const map = new Map<string, Group>()
  const add = (key: string, label: string, e: ItEvent) => {
    const g = map.get(key) ?? { key, label, events: [] }
    g.events.push(e)
    map.set(key, g)
  }
  for (const e of events) {
    if (by === 'horizon') { const h = horizonOf(e.date, today); add(h, HORIZON_LABEL[h], e) }
    else if (by === 'vendor') add(e.vendor, e.vendor, e)
    else add(e.category, CATEGORIES[e.category], e)
  }
  const groups = [...map.values()]
  for (const g of groups) g.events.sort((a, b) => (g.key === 'past' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)) || a.id.localeCompare(b.id))
  if (by === 'horizon') return HORIZON_ORDER.map((h) => groups.find((g) => g.key === h)).filter((g): g is Group => Boolean(g))
  return groups.sort((a, b) => a.label.localeCompare(b.label))
}

// ---------- month grid ----------

export type GridDay = { date: string; inMonth: boolean; events: ItEvent[] }

/** Weeks for a calendar month. Month- and quarter-precision events sit in a "this month" strip, not on a day. */
export function monthGrid(year: number, month0: number, events: ItEvent[], weekStart: 0 | 1): { weeks: GridDay[][]; undated: ItEvent[] } {
  const first = new Date(Date.UTC(year, month0, 1))
  const offset = (first.getUTCDay() - weekStart + 7) % 7
  const start = new Date(first.getTime() - offset * DAY)
  const ym = `${year}-${String(month0 + 1).padStart(2, '0')}`
  const byDay = new Map<string, ItEvent[]>()
  const undated: ItEvent[] = []
  for (const e of events) {
    if (e.precision === 'day') byDay.set(e.date, [...(byDay.get(e.date) ?? []), e])
    else if (e.date.slice(0, 7) === ym) undated.push(e)
  }
  const weeks: GridDay[][] = []
  for (let w = 0; w < 6; w++) {
    const week: GridDay[] = []
    for (let d = 0; d < 7; d++) {
      const day = isoDay(new Date(start.getTime() + (w * 7 + d) * DAY))
      week.push({ date: day, inMonth: day.slice(0, 7) === ym, events: byDay.get(day) ?? [] })
    }
    if (w >= 4 && !week.some((x) => x.inMonth)) break
    weeks.push(week)
  }
  return { weeks, undated }
}

// ---------- detail ----------

/** A product's whole lifecycle for the detail panel: each cycle with its milestones in date order. */
export function productStrip(productId: string, events: ItEvent[]): { cycle: string | undefined; events: ItEvent[] }[] {
  const mine = events.filter((e) => e.product === productId)
  const cycles = new Map<string | undefined, ItEvent[]>()
  for (const e of mine) cycles.set(e.cycle, [...(cycles.get(e.cycle) ?? []), e])
  return [...cycles.entries()]
    .map(([cycle, list]) => ({ cycle, events: list.sort((a, b) => a.date.localeCompare(b.date)) }))
    .sort((a, b) => (b.events[0]?.date ?? '').localeCompare(a.events[0]?.date ?? ''))
}

export function eventTitle(e: ItEvent, products: Map<string, ProductInfo>): string {
  if (e.title) return e.title
  const p = products.get(e.product)
  const cycle = e.cycle ? p?.cycles.find((c) => c.id === e.cycle)?.label ?? e.cycle : ''
  return [p?.name ?? e.product, cycle].filter(Boolean).join(' ')
}

export { displayDate }

// ---------- importing a stack ----------

export type ImportMatch = { product: string; cycle?: string; line: string }
export type ImportResult = { matched: ImportMatch[]; unmatched: string[] }

const norm = (s: string) => s.toLowerCase().replace(/^microsoft\s+/, '').replace(/[^a-z0-9.]+/g, ' ').trim()

/** Pick the cycle a version string belongs to: the longest cycle id or label that the version starts with. */
export function matchCycle(p: ProductInfo, version: string): string | undefined {
  const v = version.toLowerCase().trim()
  if (!v) return undefined
  let best: { id: string; len: number } | undefined
  for (const c of p.cycles) {
    for (const k of [c.id, c.label.toLowerCase()]) {
      const hit = v === k || v.startsWith(`${k}.`) || v.startsWith(`${k} `) || v.startsWith(`${k}-`)
      if (hit && (!best || k.length > best.len)) best = { id: c.id, len: k.length }
    }
  }
  return best?.id
}

/**
 * Read a pasted or uploaded list into stack items, entirely in the browser (handoff §5 "import"). Understands:
 * CSV or "name, version" lines (with or without a header), `lsb_release -a` / os-release output, Debian-style
 * package lists ("nginx/stable 1.24.0 amd64") and plain "Product version" lines. Lines it can't place are returned
 * so the reader can add them by hand. Nothing is sent anywhere.
 */
export function parseImport(text: string, products: ProductInfo[]): ImportResult {
  const byName: { key: string; p: ProductInfo }[] = []
  for (const p of products) {
    byName.push({ key: norm(p.name), p }, { key: norm(p.id.replace(/-/g, ' ')), p })
  }
  byName.sort((a, b) => b.key.length - a.key.length)
  const matched: ImportMatch[] = []
  const unmatched: string[] = []
  const seen = new Set<string>()
  for (const raw of text.split(/\r?\n/)) {
    let line = raw.trim()
    if (!line || /^(name|product|software)\s*[,;\t]/i.test(line) || /^listing\.\.\./i.test(line)) continue
    // lsb_release / os-release: "Description: Ubuntu 24.04.1 LTS", PRETTY_NAME="Debian GNU/Linux 12 (bookworm)"
    line = line.replace(/^(description|pretty_name|name)\s*[:=]\s*"?/i, '').replace(/"$/, '')
    // Debian package list: "nginx/stable,now 1.24.0-1 amd64 [installed]"
    const pkg = /^([a-z0-9.+-]+)\/\S+\s+(\d[\w.:~+-]*)/i.exec(line)
    const text2 = pkg ? `${pkg[1]} ${pkg[2]!.replace(/^\d+:/, '')}` : line.replace(/[,;\t]+/g, ' ')
    const n = norm(text2)
    const hit = byName.find((b) => n === b.key || n.startsWith(`${b.key} `))
    if (!hit) { unmatched.push(raw.trim()); continue }
    const rest = n.slice(hit.key.length).trim()
    const version = /^(?:version\s+)?(\d[\w.]*)/.exec(rest)?.[1] ?? rest.split(' ')[0] ?? ''
    const cycle = matchCycle(hit.p, version)
    const key = `${hit.p.id}/${cycle ?? ''}`
    if (seen.has(key)) continue
    seen.add(key)
    matched.push({ product: hit.p.id, cycle, line: raw.trim() })
  }
  return { matched, unmatched }
}

// ---------- the settings file (backup and moving devices) ----------

export const SETTINGS_KIND = 'techieshelp-it-calendar-settings'
export type SettingsFile = {
  kind: typeof SETTINGS_KIND; schema: number; exportedAt: string; stacks: Stack[]; views: SavedView[]; settings: Settings; activeStack?: string
  /** Schema 2: your own dates and notes and status per item. */
  custom?: CustomEvent[]; notes?: ItemNote[]
}

export function exportSettings(stacks: Stack[], views: SavedView[], settings: Settings, activeStack: string | undefined, now = new Date(), extra: { custom?: CustomEvent[]; notes?: ItemNote[] } = {}): SettingsFile {
  return { kind: SETTINGS_KIND, schema: STORE_SCHEMA, exportedAt: now.toISOString(), stacks, views, settings, activeStack, custom: extra.custom ?? [], notes: extra.notes ?? [] }
}

/** Check a settings file before importing it. Returns an error in plain English, or the file. */
export function readSettingsFile(text: string): { file?: SettingsFile; error?: string } {
  let data: unknown
  try { data = JSON.parse(text) } catch { return { error: 'That isn’t an IT Calendar settings file (it isn’t valid JSON).' } }
  const f = data as Partial<SettingsFile>
  if (!f || f.kind !== SETTINGS_KIND) return { error: 'That isn’t an IT Calendar settings file.' }
  if (typeof f.schema !== 'number' || f.schema > STORE_SCHEMA) return { error: 'This file is from a newer version of the IT Calendar. Reload the page and try again.' }
  if (!Array.isArray(f.stacks) || !Array.isArray(f.views)) return { error: 'The file is incomplete.' }
  const okStack = (s: Stack) => typeof s?.id === 'string' && typeof s.name === 'string' && Array.isArray(s.items) && s.items.every((i) => typeof i?.product === 'string')
  if (!f.stacks.every(okStack)) return { error: 'A stack in the file is damaged.' }
  const custom = Array.isArray(f.custom) ? f.custom.filter((c) => typeof c?.id === 'string' && typeof c.title === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c.date ?? '')) : []
  const notes = Array.isArray(f.notes) ? f.notes.filter((n) => typeof n?.key === 'string' && typeof n.status === 'string') : []
  return { file: { ...f, custom, notes, settings: { ...DEFAULT_SETTINGS, ...(f.settings ?? {}) } } as SettingsFile }
}

export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('')

/** A fictional sample stack (handoff §9 "one-click sample"): a small Contoso estate. */
export const SAMPLE_STACK: StackItem[] = [
  { product: 'windows-server', cycle: '2016' },
  { product: 'windows-server', cycle: '2022' },
  { product: 'mssqlserver', cycle: '14.0' },
  { product: 'ubuntu', cycle: '22.04' },
  { product: 'vmware-esxi', cycle: '8.0' },
  { product: 'postgresql', cycle: '15' },
  { product: 'nodejs', cycle: '20' },
  { product: 'kubernetes' },
  { product: 'patch-tuesday' },
]

// ---------- risk horizon (handoff §6.4) ----------

export type Risk = {
  /** Stack items with a known deadline. */
  total: number
  ended: { item: StackItem; e: ItEvent }[]
  within90: { item: StackItem; e: ItEvent }[]
  withinYear: { item: StackItem; e: ItEvent }[]
  /** Items past their deadline at the end of each of the next 12 quarters (exposure over three years). */
  exposure: { label: string; end: string; count: number }[]
  /** Stack items we hold no deadline for. */
  unknown: StackItem[]
}

/** Expand "all versions" items to the cycles that still have a future or recent date, so risk counts versions. */
export function expandStack(stack: Stack, products: Map<string, ProductInfo>, events: ItEvent[], today: string): StackItem[] {
  const out: StackItem[] = []
  for (const i of stack.items) {
    if (i.cycle) { out.push(i); continue }
    const p = products.get(i.product)
    if (!p?.cycles.length) { out.push(i); continue }
    const live = p.cycles.filter((c) => events.some((e) => e.product === i.product && e.cycle === c.id && e.kind === 'ends' && daysBetween(today, e.date) > -365))
    out.push(...(live.length ? live.slice(0, 4) : p.cycles.slice(0, 1)).map((c) => ({ product: i.product, cycle: c.id })))
  }
  return out
}

export function riskSummary(items: StackItem[], events: ItEvent[], today: string, choice: DeadlineChoice): Risk {
  const r: Risk = { total: 0, ended: [], within90: [], withinYear: [], exposure: [], unknown: [] }
  const deadlines: { item: StackItem; e: ItEvent }[] = []
  for (const item of items) {
    const e = deadlineFor(item, events, choice)
    if (!e) { r.unknown.push(item); continue }
    deadlines.push({ item, e })
    const n = daysBetween(today, e.date)
    if (n < 0) r.ended.push({ item, e })
    else if (n <= 90) r.within90.push({ item, e })
    else if (n <= 365) r.withinYear.push({ item, e })
  }
  r.total = deadlines.length
  const y = Number(today.slice(0, 4))
  const q0 = Math.floor((Number(today.slice(5, 7)) - 1) / 3)
  for (let k = 0; k < 12; k++) {
    const qi = q0 + k
    const yy = y + Math.floor(qi / 4)
    const q = qi % 4
    const end = isoDay(new Date(Date.UTC(yy, q * 3 + 3, 0)))
    r.exposure.push({ label: `Q${q + 1} ${yy}`, end, count: deadlines.filter((d) => d.e.date <= end).length })
  }
  return r
}

// ---------- lifecycle timeline (handoff §6.3) ----------

export type Phase = 'supported' | 'extended' | 'paid' | 'ended'
export type Segment = { phase: Phase; from: string; to?: string }
export type TimelineRow = { product: string; cycle?: string; label: string; segments: Segment[]; milestones: ItEvent[] }

/**
 * One row per product version: supported until mainstream end (or end of support if there's no mainstream date),
 * then extended support, then paid updates (ESU), then ended. A row with no start date starts at the left edge.
 */
export function timelineRow(product: string, cycle: string | undefined, label: string, events: ItEvent[]): TimelineRow {
  const mine = events.filter((e) => e.product === product && (cycle === undefined || e.cycle === cycle)).sort((a, b) => a.date.localeCompare(b.date))
  const at = (m: Milestone) => mine.find((e) => e.milestone === m)?.date
  const start = at('ga') ?? ''
  const main = at('mainstream-end')
  const sup = at('end-of-support') ?? at('end-of-servicing') ?? at('retirement')
  const esu = at('esu-end') ?? at('extended-end')
  const segments: Segment[] = []
  const firstEnd = main ?? sup ?? esu
  if (firstEnd) segments.push({ phase: 'supported', from: start, to: firstEnd })
  if (main && sup && sup > main) segments.push({ phase: 'extended', from: main, to: sup })
  const last = sup ?? main
  if (esu && last && esu > last) segments.push({ phase: 'paid', from: last, to: esu })
  const endOfAll = [esu, sup, main].filter(Boolean).sort().pop()
  if (endOfAll) segments.push({ phase: 'ended', from: endOfAll })
  return { product, cycle, label, segments, milestones: mine.filter((e) => e.kind !== 'recurring') }
}

export function timelineRows(items: StackItem[], products: Map<string, ProductInfo>, events: ItEvent[], limit = 80): TimelineRow[] {
  const rows: TimelineRow[] = []
  for (const i of items) {
    const p = products.get(i.product)
    const label = `${p?.name ?? i.product}${i.cycle ? ` ${p?.cycles.find((c) => c.id === i.cycle)?.label ?? i.cycle}` : ''}`
    const row = timelineRow(i.product, i.cycle, label, events)
    if (row.milestones.length) rows.push(row)
    if (rows.length >= limit) break
  }
  return rows
}

/** Calendar entries for a stack's own dates (the personal .ics download, handoff §7). */
export function stackIcsEvents(items: StackItem[], events: ItEvent[], products: Map<string, ProductInfo>, today: string, leadDays: number): { uid: string; title: string; date: string; description: string; url: string; reminders: { daysBefore: number }[] }[] {
  const keep = events.filter((e) => e.kind !== 'recurring' && e.kind !== 'arrives' && e.date >= today && items.some((i) => i.product === e.product && (!i.cycle || i.cycle === e.cycle)))
  return keep.map((e) => ({
    uid: `${e.id.replace(/[^a-z0-9.-]+/gi, '-')}@techieshelp.com`,
    title: `${eventTitle(e, products)}: ${MILESTONE_LABEL_SHORT[e.milestone] ?? e.milestone}`,
    date: e.date,
    description: `${e.notes ? `${e.notes} ` : ''}Source: ${e.source}${e.precision !== 'day' ? ` (date known to the ${e.precision} only)` : ''}`,
    url: 'https://techieshelp.com/studio/it-calendar',
    reminders: [...new Set([leadDays, 30])].filter((d) => d > 0).map((daysBefore) => ({ daysBefore })),
  }))
}

const MILESTONE_LABEL_SHORT: Partial<Record<Milestone, string>> = {
  'mainstream-end': 'end of mainstream support', 'end-of-support': 'end of support', 'extended-end': 'end of extended support', 'esu-end': 'end of paid security updates',
  'end-of-servicing': 'end of servicing', retirement: 'retirement', deprecation: 'deprecation', ga: 'released', regulation: 'regulation applies', change: 'change', 'patch-release': 'security updates',
}
