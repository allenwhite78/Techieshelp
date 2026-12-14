/**
 * "This month in IT" (handoff §8, K5): a page per month built from the IT Calendar data, linking to our guides.
 * `/this-month-in-it` always shows the current month (its URL never changes); `/this-month-in-it/YYYY-MM` is the
 * dated page for any month from the launch to two months ahead.
 */
import { CATEGORIES, type Category, type ItEvent } from './model'
import { lifecyclePageFor } from './lifecycle'

export const FIRST_MONTH = '2026-12'

export const monthKey = (d: string) => d.slice(0, 7)
export const monthLabel = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
export const addMonths = (m: string, n: number) => {
  const d = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + n, 1))
  return d.toISOString().slice(0, 7)
}

/** Months that have a page: the launch month up to two months after the current one. */
export function monthRange(today: string): string[] {
  const out: string[] = []
  for (let m = FIRST_MONTH, last = addMonths(monthKey(today), 2); m <= last; m = addMonths(m, 1)) out.push(m)
  return out
}

export const validMonth = (m: string, today: string) => /^\d{4}-\d{2}$/.test(m) && monthRange(today).includes(m)

export type MonthSection = { id: 'ends' | 'arrives' | 'changes' | 'recurring'; title: string; highlights: ItEvent[]; others: { category: Category; label: string; events: ItEvent[] }[] }

/** Is a date one most of our readers care about: something we have a guide, tool or lifecycle page for, or Microsoft's? */
export const isHighlight = (e: ItEvent) => Boolean(e.help?.length || lifecyclePageFor(e.product) || /^Microsoft$/i.test(e.vendor) || e.category === 'regulation' || e.category === 'certificates')

export function monthSections(events: ItEvent[], month: string): MonthSection[] {
  const inMonth = events.filter((e) => monthKey(e.date) === month && e.certainty !== 'expected' && e.kind !== 'own')
  const sec = (id: MonthSection['id'], title: string): MonthSection => {
    const list = inMonth.filter((e) => e.kind === id)
    const highlights = list.filter(isHighlight)
    const rest = list.filter((e) => !isHighlight(e))
    const by = new Map<Category, ItEvent[]>()
    for (const e of rest) by.set(e.category, [...(by.get(e.category) ?? []), e])
    return { id, title, highlights, others: [...by.entries()].map(([category, ev]) => ({ category, label: CATEGORIES[category], events: ev })).sort((a, b) => b.events.length - a.events.length) }
  }
  return [sec('ends', 'Ending'), sec('changes', 'Changing'), sec('arrives', 'New releases'), sec('recurring', 'Every month')].filter((s) => s.highlights.length || s.others.length)
}

export const monthCount = (events: ItEvent[], month: string) => events.filter((e) => monthKey(e.date) === month && e.certainty !== 'expected' && e.kind !== 'recurring').length
