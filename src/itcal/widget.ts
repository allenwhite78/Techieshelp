/**
 * The embeddable "upcoming deadlines" widget (handoff §8, K5): which dates a framed list shows, from query
 * parameters another site puts in the iframe's address. Everything is validated against the data: unknown
 * values are dropped, numbers are clamped, and nothing from the query is echoed into the page as text.
 */
import { CATEGORIES, type CalendarData, type Category, type EventKind, type ItEvent } from './model'

export type WidgetOptions = { categories: Category[]; products: string[]; kinds: EventKind[]; n: number; days: number; expected: boolean }
export const WIDGET_KINDS: EventKind[] = ['ends', 'arrives', 'changes', 'recurring']
export const WIDGET_DEFAULTS: WidgetOptions = { categories: [], products: [], kinds: ['ends'], n: 5, days: 365, expected: false }

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''
const list = (v: string | string[] | undefined) => one(v).split(',').map((x) => x.trim().toLowerCase()).filter(Boolean).slice(0, 20)
const int = (v: string | string[] | undefined, min: number, max: number, dflt: number) => {
  const x = Number.parseInt(one(v), 10)
  return Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : dflt
}

export function parseWidget(q: Record<string, string | string[] | undefined>, productIds: Set<string>): WidgetOptions {
  const kinds = list(q.kinds).filter((k): k is EventKind => (WIDGET_KINDS as string[]).includes(k))
  return {
    categories: list(q.category).filter((c): c is Category => c in CATEGORIES && c !== 'own'),
    products: list(q.products).filter((p) => productIds.has(p)),
    kinds: kinds.length ? kinds : WIDGET_DEFAULTS.kinds,
    n: int(q.n, 1, 20, WIDGET_DEFAULTS.n),
    days: int(q.days, 7, 1830, WIDGET_DEFAULTS.days),
    expected: one(q.expected) === '1',
  }
}

/** The query string for some options, defaults left out (the snippet builder). */
export function widgetQuery(o: WidgetOptions, theme?: 'light' | 'dark'): string {
  const p = new URLSearchParams()
  if (o.categories.length) p.set('category', o.categories.join(','))
  if (o.products.length) p.set('products', o.products.join(','))
  if (o.kinds.join() !== WIDGET_DEFAULTS.kinds.join()) p.set('kinds', o.kinds.join(','))
  if (o.n !== WIDGET_DEFAULTS.n) p.set('n', String(o.n))
  if (o.days !== WIDGET_DEFAULTS.days) p.set('days', String(o.days))
  if (o.expected) p.set('expected', '1')
  if (theme) p.set('theme', theme)
  return p.toString().replace(/%2C/g, ',')
}

export function widgetEvents(data: Pick<CalendarData, 'events'>, o: WidgetOptions, today: string): { shown: ItEvent[]; total: number } {
  const until = new Date(Date.parse(`${today}T00:00:00Z`) + o.days * 86_400_000).toISOString().slice(0, 10)
  const all = data.events.filter((e) => e.date >= today && e.date <= until && o.kinds.includes(e.kind) && (o.expected || e.certainty !== 'expected') && (!o.categories.length || o.categories.includes(e.category)) && (!o.products.length || o.products.includes(e.product)))
  return { shown: all.slice(0, o.n), total: all.length }
}

/** A height that fits n rows without a scrollbar, for the snippet. */
export const widgetHeight = (n: number) => 96 + n * 52

/** The heading: what the list covers, from validated values only. */
export function widgetTitle(o: WidgetOptions, productName: (id: string) => string): string {
  if (o.products.length === 1) return `Upcoming dates: ${productName(o.products[0]!)}`
  if (!o.products.length && o.categories.length === 1) return `Upcoming dates: ${CATEGORIES[o.categories[0]!]}`
  return o.kinds.length === 1 && o.kinds[0] === 'ends' ? 'Upcoming end-of-support dates' : 'Upcoming IT dates'
}
