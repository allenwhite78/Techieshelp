import { describe, expect, it } from 'vitest'
import { riskSummary, stackIcsEvents, timelineRow } from './logic'
import { feedEvents, feedIcsEvents, feedList } from './feeds'
import { buildIcs } from '../lib/ics'
import type { ItEvent, ProductInfo } from './model'

const ev = (id: string, date: string, over: Partial<ItEvent> = {}): ItEvent => {
  const [product, cycle, milestone] = id.split('/')
  return { id, product: product!, cycle, vendor: 'Contoso', category: 'linux', kind: milestone === 'ga' ? 'arrives' : 'ends', milestone: (milestone ?? 'end-of-support') as ItEvent['milestone'], date, precision: 'day', certainty: 'confirmed', source: 'https://example.com', lastChecked: '2026-12-12', origin: { type: 'curated', by: 't' }, ...over }
}
const TODAY = '2026-12-12'
const EVENTS = [
  ev('os/1/ga', '2020-01-01'), ev('os/1/mainstream-end', '2025-01-01'), ev('os/1/end-of-support', '2027-01-31'), ev('os/1/esu-end', '2029-01-31'),
  ev('db/9/end-of-support', '2026-06-30'),
  ev('rt/3/end-of-support', '2027-09-30'),
  ev('patch-tuesday//patch-release', '2027-01-12', { kind: 'recurring', category: 'microsoft-365', product: 'patch-tuesday', cycle: undefined }),
  ev('rt/4/end-of-support', '2028-01-01', { certainty: 'expected' }),
]
const PRODUCTS = new Map<string, ProductInfo>([['os', { id: 'os', name: 'Contoso OS', vendor: 'Contoso', category: 'linux', cycles: [{ id: '1', label: '1' }] } as ProductInfo]])

describe('lifecycle timeline rows', () => {
  it('splits a version into supported, extended, paid and ended in order', () => {
    const r = timelineRow('os', '1', 'Contoso OS 1', EVENTS)
    expect(r.segments.map((s) => s.phase)).toEqual(['supported', 'extended', 'paid', 'ended'])
    expect(r.segments[0]).toMatchObject({ from: '2020-01-01', to: '2025-01-01' })
    expect(r.segments[3]).toMatchObject({ from: '2029-01-31' })
  })
  it('handles a version with only an end of support date', () => {
    expect(timelineRow('db', '9', 'DB 9', EVENTS).segments.map((s) => s.phase)).toEqual(['supported', 'ended'])
  })
})

describe('risk horizon', () => {
  it('counts ended, within 90 days and within a year by the chosen deadline', () => {
    const items = [{ product: 'os', cycle: '1' }, { product: 'db', cycle: '9' }, { product: 'rt', cycle: '3' }, { product: 'nope', cycle: 'x' }]
    const r = riskSummary(items, EVENTS, TODAY, 'support')
    expect(r.ended.map((x) => x.item.product)).toEqual(['db'])
    expect(r.within90.map((x) => x.item.product)).toEqual(['os'])
    expect(r.withinYear.map((x) => x.item.product)).toEqual(['rt'])
    expect(r.unknown).toHaveLength(1)
    expect(r.exposure).toHaveLength(12)
    expect(r.exposure[0]).toMatchObject({ label: 'Q4 2026', count: 1 })
    expect(r.exposure.at(-1)!.count).toBe(3)
  })
})

describe('calendar files', () => {
  it('builds a personal calendar of future dates for the stack only, with reminders', () => {
    const out = stackIcsEvents([{ product: 'os', cycle: '1' }], EVENTS, PRODUCTS, TODAY, 90)
    expect(out.map((e) => e.date)).toEqual(['2027-01-31', '2029-01-31'])
    expect(out[0]!.reminders).toEqual([{ daysBefore: 90 }, { daysBefore: 30 }])
    const ics = buildIcs(out, { calendarName: 'Mine', now: new Date('2026-12-12T00:00:00Z') })
    expect(ics).toContain('BEGIN:VCALENDAR')
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2)
  })
  it('lists Patch Tuesday and one feed per category, and never puts expected dates in a feed', () => {
    const data = { events: EVENTS, products: [...PRODUCTS.values()] }
    expect(feedList(data).map((f) => f.id)).toEqual(['patch-tuesday', 'linux'])
    const linux = feedEvents(data, 'linux', TODAY)
    expect(linux.map((e) => e.id)).toEqual(['os/1/end-of-support', 'os/1/esu-end', 'rt/3/end-of-support'])
    expect(feedEvents(data, 'patch-tuesday', TODAY)).toHaveLength(1)
    const ics = feedIcsEvents(linux, data)
    expect(ics[0]!.title).toBe('Contoso OS 1: End of support')
    expect(new Set(ics.map((e) => e.uid)).size).toBe(ics.length)
  })
})
