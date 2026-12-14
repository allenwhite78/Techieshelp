/**
 * IT Calendar release 2 (handoff §5–7, K4a): the reader's own dates, notes and status per product version (a
 * lightweight lifecycle register), the heat strip, table sorting, countdowns and share links. Pure functions; the
 * data lives in the reader's browser only.
 */
import { CATEGORIES, MILESTONE_LABEL, type Category, type EventKind, type ItEvent, type ProductInfo } from './model'
import { DEFAULT_FILTERS, daysBetween, isoDay, type Filters, type GroupBy, type ViewName } from './logic'

// ---------- your own dates ----------

export const OWN_TYPES = { contract: 'Contract renewal', certificate: 'Certificate expiry', freeze: 'Change freeze', audit: 'Audit', licence: 'Licence renewal', other: 'Other' } as const
export type OwnType = keyof typeof OWN_TYPES
export type CustomEvent = { id: string; title: string; date: string; type: OwnType; repeat: 'none' | 'yearly'; notes?: string; createdAt: string; updatedAt: string }

const MAX_TITLE = 120
const MAX_NOTES = 2000

/** Plain-English problems with a custom event before saving it, or none. */
export function customProblems(c: Pick<CustomEvent, 'title' | 'date' | 'type'>): string[] {
  const p: string[] = []
  if (!c.title.trim()) p.push('Give it a name.')
  if (c.title.length > MAX_TITLE) p.push(`Keep the name under ${MAX_TITLE} characters.`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.date) || Number.isNaN(Date.parse(`${c.date}T00:00:00Z`))) p.push('Choose a date.')
  if (!(c.type in OWN_TYPES)) p.push('Choose a type.')
  return p
}

/** A reader's date as calendar events: once, or each year from its date until `years` ahead of today. */
export function customToEvents(list: CustomEvent[], today: string, years = 5): ItEvent[] {
  const out: ItEvent[] = []
  const lastYear = Number(today.slice(0, 4)) + years
  for (const c of list) {
    const dates = [c.date]
    if (c.repeat === 'yearly') {
      const [y, md] = [Number(c.date.slice(0, 4)), c.date.slice(4)]
      for (let k = y + 1; k <= lastYear; k++) {
        // 29 February repeats on 28 February in other years.
        const d = md === '-02-29' && !(k % 4 === 0 && (k % 100 !== 0 || k % 400 === 0)) ? `${k}-02-28` : `${k}${md}`
        dates.push(d)
      }
    }
    for (const d of dates) {
      out.push({
        id: `own/${c.id}/${d}`, product: 'own', vendor: 'You', category: 'own', kind: 'own', milestone: 'own', date: d, precision: 'day', certainty: 'confirmed',
        source: '', lastChecked: c.updatedAt.slice(0, 10), origin: { type: 'reader' }, notes: c.notes, title: `${c.title} (${OWN_TYPES[c.type].toLowerCase()})`,
      })
    }
  }
  return out
}

/** The custom event an own-date event came from. */
export const customIdOf = (e: Pick<ItEvent, 'id' | 'kind'>) => (e.kind === 'own' ? e.id.split('/')[1] : undefined)
export const isOwn = (e: Pick<ItEvent, 'kind'>) => e.kind === 'own'

// ---------- notes and status (the register) ----------

export const STATUSES = ['not-started', 'planned', 'in-progress', 'done', 'not-affected'] as const
export type Status = (typeof STATUSES)[number]
export const STATUS_LABEL: Record<Status, string> = { 'not-started': 'Not started', planned: 'Planned', 'in-progress': 'In progress', done: 'Done', 'not-affected': 'Not affected' }
export type ItemNote = { key: string; status: Status; owner?: string; ticket?: string; notes?: string; updatedAt: string }

/** Notes and status belong to a product version (or a reader's own date), not to one milestone. */
export const itemKey = (e: Pick<ItEvent, 'product' | 'cycle' | 'kind' | 'id'>): string => (e.kind === 'own' ? `own/${customIdOf(e)}` : `${e.product}/${e.cycle ?? ''}`)
export const itemKeyOf = (i: { product: string; cycle?: string }) => `${i.product}/${i.cycle ?? ''}`

/** A ticket link must be http(s); anything else is kept as plain text, never as a link. */
export const safeLink = (s?: string) => (s && /^https?:\/\/[^\s]+$/i.test(s.trim()) ? s.trim() : undefined)

export function cleanNote(n: ItemNote): ItemNote {
  return { key: n.key, status: STATUSES.includes(n.status) ? n.status : 'not-started', owner: n.owner?.trim().slice(0, 80) || undefined, ticket: n.ticket?.trim().slice(0, 300) || undefined, notes: n.notes?.slice(0, MAX_NOTES) || undefined, updatedAt: n.updatedAt }
}
/** A note with nothing in it isn't worth keeping. */
export const isEmptyNote = (n: ItemNote) => n.status === 'not-started' && !n.owner && !n.ticket && !n.notes

// ---------- heat strip ----------

export type Heat = { categories: { id: Category; label: string; counts: number[]; total: number }[]; months: string[]; max: number }

/** Category × month counts for the next `months` months (handoff §6 release 2). Recurring dates are left out: they'd fill every month. */
export function heatStrip(events: ItEvent[], today: string, months = 12): Heat {
  const start = new Date(`${today.slice(0, 7)}-01T00:00:00Z`)
  const keys = Array.from({ length: months }, (_, i) => isoDay(new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1))).slice(0, 7))
  const idx = new Map(keys.map((k, i) => [k, i]))
  const by = new Map<Category, number[]>()
  for (const e of events) {
    if (e.kind === 'recurring') continue
    const i = idx.get(e.date.slice(0, 7))
    if (i === undefined) continue
    const row = by.get(e.category) ?? Array(months).fill(0)
    row[i]++
    by.set(e.category, row)
  }
  const categories = [...by.entries()].map(([id, counts]) => ({ id, label: CATEGORIES[id], counts, total: counts.reduce((a, b) => a + b, 0) })).sort((a, b) => b.total - a.total || a.label.localeCompare(b.label))
  return { categories, months: keys, max: Math.max(1, ...categories.flatMap((c) => c.counts)) }
}

// ---------- table ----------

export type SortKey = 'date' | 'product' | 'milestone' | 'kind' | 'certainty' | 'status'
export type Sort = { key: SortKey; dir: 'asc' | 'desc' }

export function sortEvents(events: ItEvent[], sort: Sort, title: (e: ItEvent) => string, status: (e: ItEvent) => Status | undefined): ItEvent[] {
  const val = (e: ItEvent): string => {
    switch (sort.key) {
      case 'date': return e.date
      case 'product': return title(e).toLowerCase()
      case 'milestone': return MILESTONE_LABEL[e.milestone]
      case 'kind': return e.kind
      case 'certainty': return String(['confirmed', 'announced', 'expected'].indexOf(e.certainty))
      case 'status': return String(STATUSES.indexOf(status(e) ?? 'not-started'))
    }
  }
  const k = sort.dir === 'asc' ? 1 : -1
  return [...events].sort((a, b) => (val(a) < val(b) ? -k : val(a) > val(b) ? k : a.date.localeCompare(b.date) || a.id.localeCompare(b.id)))
}

// ---------- countdown cards ----------

export type Countdown = { e: ItEvent; days: number }
/** The next deadlines still ahead, soonest first: for the stack's countdown cards. */
export function countdowns(deadlines: ItEvent[], today: string, n = 4): Countdown[] {
  return deadlines.filter((e) => e.date >= today).map((e) => ({ e, days: daysBetween(today, e.date) })).sort((a, b) => a.days - b.days).slice(0, n)
}

// ---------- product view ----------

/** Every dated event for one product, all versions, newest version first then by date. */
export function productEvents(product: string, events: ItEvent[], info?: ProductInfo): ItEvent[] {
  const order = new Map((info?.cycles ?? []).map((c, i) => [c.id, i]))
  return events.filter((e) => e.product === product && e.kind !== 'recurring').sort((a, b) => (order.get(a.cycle ?? '') ?? 999) - (order.get(b.cycle ?? '') ?? 999) || a.date.localeCompare(b.date))
}

// ---------- share links ----------

/**
 * Share links carry view settings only (handoff §7): filters, view and grouping, in the URL fragment, which
 * browsers never send to a server. Never stack names, notes or your own dates; "only my stack" is dropped, because
 * the person opening the link has their own stack.
 */
export type ShareState = { filters: Filters; view: ViewName; groupBy: GroupBy }
const b64url = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unb64url = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))

export function shareHash(s: ShareState): string {
  const f: Partial<Filters> = {}
  if (s.filters.q) f.q = s.filters.q.slice(0, 80)
  if (s.filters.categories.length) f.categories = s.filters.categories.filter((c) => c !== 'own')
  if (s.filters.kinds.length) f.kinds = s.filters.kinds.filter((k) => k !== 'own')
  if (s.filters.showExpected) f.showExpected = true
  if (s.filters.showPast) f.showPast = true
  return `#v=${b64url(JSON.stringify({ f, v: s.view, g: s.groupBy }))}`
}

export function readShareHash(hash: string): ShareState | null {
  const m = /^#v=([A-Za-z0-9_-]{1,2000})$/.exec(hash)
  if (!m) return null
  try {
    const raw = JSON.parse(unb64url(m[1]!)) as { f?: Partial<Filters>; v?: string; g?: string }
    const cats = (raw.f?.categories ?? []).filter((c): c is Category => typeof c === 'string' && c in CATEGORIES && c !== 'own')
    const kinds = (raw.f?.kinds ?? []).filter((k): k is EventKind => ['ends', 'arrives', 'changes', 'recurring'].includes(k as string))
    return {
      filters: { ...DEFAULT_FILTERS, q: typeof raw.f?.q === 'string' ? raw.f.q.slice(0, 80) : '', categories: cats, kinds, showExpected: raw.f?.showExpected === true, showPast: raw.f?.showPast === true },
      view: (['list', 'month', 'timeline', 'table'] as const).includes(raw.v as ViewName) ? (raw.v as ViewName) : 'list',
      groupBy: (['horizon', 'vendor', 'category'] as const).includes(raw.g as GroupBy) ? (raw.g as GroupBy) : 'horizon',
    }
  } catch {
    return null
  }
}
