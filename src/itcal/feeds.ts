/**
 * IT Calendar public category feeds (handoff §7): static .ics calendars readers subscribe to once in Outlook or
 * Google Calendar. Each feed is rebuilt from the data, so a new or moved date reaches subscribers on their
 * calendar's next refresh. No reader data is involved: the same file for everyone.
 */
import { CATEGORIES, MILESTONE_LABEL, type CalendarData, type Category, type ItEvent } from './model'
import type { IcsEvent } from '../lib/ics'

export type Feed = { id: string; name: string; description: string }

export const PATCH_FEED: Feed = { id: 'patch-tuesday', name: 'Patch Tuesday', description: 'Microsoft’s monthly security updates, the second Tuesday of each month.' }

/** Every feed: Patch Tuesday, then one per category that has dates. */
export function feedList(data: Pick<CalendarData, 'events'>): Feed[] {
  const cats = [...new Set(data.events.filter((e) => e.kind !== 'recurring').map((e) => e.category))].sort((a, b) => CATEGORIES[a].localeCompare(CATEGORIES[b]))
  return [PATCH_FEED, ...cats.map((c) => ({ id: c, name: CATEGORIES[c], description: `End of support, releases and changes for ${CATEGORIES[c]}.` }))]
}

/** The dates in a feed: from 30 days ago to three years ahead; never "expected" ones. */
export function feedEvents(data: Pick<CalendarData, 'events' | 'products'>, id: string, today: string): ItEvent[] {
  const from = new Date(Date.parse(`${today}T00:00:00Z`) - 30 * 86_400_000).toISOString().slice(0, 10)
  const to = `${Number(today.slice(0, 4)) + 3}${today.slice(4)}`
  return data.events.filter((e) => {
    if (e.date < from || e.date > to || e.certainty === 'expected') return false
    if (id === PATCH_FEED.id) return e.product === 'patch-tuesday'
    return e.kind !== 'recurring' && e.category === (id as Category)
  })
}

export function feedIcsEvents(events: ItEvent[], data: Pick<CalendarData, 'products'>): IcsEvent[] {
  const products = new Map(data.products.map((p) => [p.id, p]))
  return events.map((e) => {
    const p = products.get(e.product)
    const cycle = e.cycle ? p?.cycles.find((c) => c.id === e.cycle)?.label ?? e.cycle : ''
    return {
      uid: `${e.id.replace(/[^a-z0-9.-]+/gi, '-')}@techieshelp.com`,
      title: `${[p?.name ?? e.product, cycle].filter(Boolean).join(' ')}: ${MILESTONE_LABEL[e.milestone]}`,
      date: e.date,
      description: `${e.notes ? `${e.notes} ` : ''}${e.precision !== 'day' ? `Known to the ${e.precision} only. ` : ''}Source: ${e.source}`,
      url: 'https://techieshelp.com/studio/it-calendar',
    }
  })
}
