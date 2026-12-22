/**
 * IT Calendar answers for AI agents (handoff §8, K5): "what reaches end of life next quarter for X?". Pure text
 * functions over the same static data as the site, bundled into the MCP package, so they run offline with no
 * network calls. The package's data is as fresh as its release; each answer says so and links to the live studio.
 */
import { CATEGORIES, CERTAINTY_LABEL, KIND_LABEL, MILESTONE_LABEL, displayDate, type CalendarData, type Category, type EventKind, type ItEvent, type ProductInfo } from './model'
import { versionRows } from './lifecycle'

const norm = (s: string) => s.toLowerCase().replace(/microsoft|\(.*?\)/g, ' ').replace(/[^a-z0-9.]+/g, ' ').trim()

/** Find a product by id or name ("SQL Server", "windows server 2016", "esxi"); also returns a version if one was named. */
export function findProduct(query: string, products: ProductInfo[]): { product: ProductInfo; cycle?: string } | { error: string } {
  const q = norm(query)
  if (!q) return { error: 'Name a product, for example "Windows Server" or "PostgreSQL".' }
  const score = (p: ProductInfo) => {
    const n = norm(p.name)
    const id = p.id.replace(/-/g, ' ')
    if (p.id === query.trim().toLowerCase() || n === q || id === q) return 100
    if (q.startsWith(`${n} `) || q.startsWith(`${id} `)) return 80 + n.length / 100
    if (n.includes(q) || id.includes(q)) return 50 - n.length / 100
    const words = q.split(' ').filter((w) => w.length > 1 && !/^\d/.test(w))
    const hits = words.filter((w) => n.includes(w) || id.includes(w)).length
    return words.length && hits === words.length ? 30 - n.length / 100 : 0
  }
  const best = products.map((p) => ({ p, s: score(p) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s)
  if (!best.length) return { error: `No product matching "${query}" in the IT Calendar.` }
  const product = best[0]!.p
  // A version named after the product ("windows server 2016", "sql server 2017").
  const rest = q.replace(norm(product.name), '').replace(product.id.replace(/-/g, ' '), '').trim()
  const cycle = rest ? product.cycles.find((c) => norm(c.label) === rest || c.id === rest || norm(c.label).startsWith(rest))?.id : undefined
  return { product, cycle }
}

export type UpcomingInput = { product?: string; category?: string; withinDays?: number; kinds?: EventKind[]; includeExpected?: boolean; limit?: number }

const line = (e: ItEvent, products: Map<string, ProductInfo>) => {
  const p = products.get(e.product)
  const c = e.cycle ? p?.cycles.find((x) => x.id === e.cycle)?.label.replace(/\s*\(\)\s*$/, '') ?? e.cycle : ''
  return `- ${displayDate(e)}: ${p?.name ?? e.product}${c ? ` ${c}` : ''}, ${MILESTONE_LABEL[e.milestone].toLowerCase()} (${CERTAINTY_LABEL[e.certainty].toLowerCase()}). Source: ${e.source}`
}

const footer = (data: Pick<CalendarData, 'generatedAt'>) => `Dates as of ${data.generatedAt.slice(0, 10)} (this package's data); check the source before acting. Imported dates come from endoflife.date (MIT licence).`

export function upcoming(data: Pick<CalendarData, 'events' | 'products' | 'generatedAt'>, input: UpcomingInput, today: string): string {
  const products = new Map(data.products.map((p) => [p.id, p]))
  let productId: string | undefined
  let cycle: string | undefined
  if (input.product) {
    const f = findProduct(input.product, data.products)
    if ('error' in f) return `Error: ${f.error}`
    productId = f.product.id
    cycle = f.cycle
  }
  let category: Category | undefined
  if (input.category) {
    const q = input.category.trim().toLowerCase()
    const ids = (Object.keys(CATEGORIES) as Category[]).filter((c) => c !== 'own')
    const k = ids.find((c) => c === q || CATEGORIES[c].toLowerCase() === q) ?? ids.find((c) => c.startsWith(q) || CATEGORIES[c].toLowerCase().startsWith(q))
    if (!k) return `Error: unknown category "${input.category}". Use one of: ${ids.join(', ')}.`
    category = k
  }
  const days = Math.min(Math.max(input.withinDays ?? 90, 1), 3660)
  const until = new Date(Date.parse(`${today}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10)
  const kinds = input.kinds?.length ? input.kinds : (['ends', 'arrives', 'changes'] as EventKind[])
  const list = data.events.filter((e) => e.date >= today && e.date <= until && kinds.includes(e.kind) && (input.includeExpected || e.certainty !== 'expected') && (!productId || e.product === productId) && (!cycle || e.cycle === cycle) && (!category || e.category === category))
  const limit = Math.min(Math.max(input.limit ?? 25, 1), 100)
  const what = [productId ? `${products.get(productId)?.name}${cycle ? ` ${products.get(productId)?.cycles.find((c) => c.id === cycle)?.label ?? cycle}` : ''}` : '', category ? CATEGORIES[category] : ''].filter(Boolean).join(', ') || 'all products'
  if (!list.length) return `No ${kinds.map((k) => KIND_LABEL[k].toLowerCase()).join('/')} dates for ${what} between ${today} and ${until}.\n\n${footer(data)}`
  return [`${list.length} date${list.length === 1 ? '' : 's'} for ${what} between ${today} and ${until}${list.length > limit ? ` (first ${limit} shown)` : ''}:`, ...list.slice(0, limit).map((e) => line(e, products)), '', footer(data)].join('\n')
}

/** What the vendor says when it publishes no end dates, with where we checked. */
const noteLine = (p: ProductInfo) => (p.lifecycleNote ? `${p.lifecycleNote.text} Source: ${p.lifecycleNote.source} (checked ${p.lifecycleNote.lastChecked}).` : '')

export function productLifecycle(data: Pick<CalendarData, 'events' | 'products' | 'generatedAt'>, query: string, today: string): string {
  const f = findProduct(query, data.products)
  if ('error' in f) return `Error: ${f.error}`
  const { rows, columns } = versionRows(f.product.id, f.product, data.events, today)
  const shown = f.cycle ? rows.filter((r) => r.cycle === f.cycle) : rows.slice(0, 15)
  if (!rows.length && f.product.lifecycleNote) return `${f.product.name} (${f.product.vendor}): no published end dates. ${noteLine(f.product)}\n\n${footer(data)}`
  if (!shown.length) return `No dates for ${f.product.name}${f.cycle ? ` ${f.cycle}` : ''} in the IT Calendar.\n\n${footer(data)}`
  return [
    `${f.product.name} (${f.product.vendor}): ${shown.length}${!f.cycle && rows.length > shown.length ? ` of ${rows.length}` : ''} version${shown.length === 1 ? '' : 's'}.`,
    ...shown.map((r) => `- ${r.label}${r.ended ? ' (ended)' : ''}: ${columns.filter((m) => r.dates[m]).map((m) => `${MILESTONE_LABEL[m].toLowerCase()} ${displayDate(r.dates[m]!)}`).join('; ')}`),
    ...(f.product.lifecycleNote ? [noteLine(f.product)] : []),
    `Sources: ${[...new Set(shown.flatMap((r) => Object.values(r.dates).map((e) => e!.source)))].slice(0, 5).join(', ')}`,
    '',
    footer(data),
  ].join('\n')
}
