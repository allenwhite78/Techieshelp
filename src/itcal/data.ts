/**
 * IT Calendar: the whole dataset, merged (handoff §3–4): imported (endoflife.date, through the review gate),
 * curated (hand-checked) and recurring (calculated). Curated wins over imported for the same event; a date
 * conflict between them is reported, never silently resolved.
 *
 * Served as static JSON at /data/it-calendar/events.json and read by the studio.
 */
import imported from './data/endoflife.json'
import { curatedEvents, curatedProducts } from './curated'
import { CURATED_DATES, CURATED_DATE_PRODUCTS } from './curated-dates'
import { RECURRING_PRODUCTS, recurringEvents } from './recurring'
import { SCHEMA_VERSION, type CalendarData, type ItEvent, type ProductInfo } from './model'
import type { ImportedFile } from './review'

export type Conflict = { id: string; curated: string; imported: string }

export function mergeCalendar(file: Pick<ImportedFile, 'events' | 'products'>, curated: ItEvent[], recurring: ItEvent[], extraProducts: ProductInfo[]): { data: Omit<CalendarData, 'generatedAt'>; conflicts: Conflict[] } {
  const byId = new Map(file.events.map((e) => [e.id, e]))
  const conflicts: Conflict[] = []
  for (const c of curated) {
    const imp = byId.get(c.id)
    if (imp && imp.date !== c.date) conflicts.push({ id: c.id, curated: c.date, imported: imp.date })
    if (imp) c.vendorSource ??= imp.vendorSource
    byId.set(c.id, c)
  }
  for (const r of recurring) byId.set(r.id, r)
  const events = [...byId.values()].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
  // A lifecycle note for a product the import already lists is added to it, rather than listing the product twice.
  const notes = new Map(extraProducts.filter((p) => p.lifecycleNote).map((p) => [p.id, p.lifecycleNote!]))
  const importedIds = new Set(file.products.map((p) => p.id))
  const products = [
    ...file.products.map((p) => (notes.has(p.id) ? { ...p, lifecycleNote: notes.get(p.id) } : p)),
    ...extraProducts.filter((p) => !(p.lifecycleNote && importedIds.has(p.id))),
  ].sort((a, b) => a.name.localeCompare(b.name))
  return { data: { schema: SCHEMA_VERSION, products, events }, conflicts }
}

/** The full calendar for today: recurring dates from the start of last month, two years ahead. */
export function calendarData(now = new Date()): CalendarData & { conflicts: Conflict[]; pending: number; revision?: string } {
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)).toISOString().slice(0, 10)
  const file = imported as unknown as ImportedFile
  const { data, conflicts } = mergeCalendar(file, [...curatedEvents(), ...CURATED_DATES.map((e) => ({ ...e }))], recurringEvents(from, 26, now.toISOString().slice(0, 10)), [...curatedProducts(), ...CURATED_DATE_PRODUCTS, ...RECURRING_PRODUCTS])
  return { ...data, generatedAt: now.toISOString(), conflicts, pending: file.pending.length, revision: file.revision }
}
