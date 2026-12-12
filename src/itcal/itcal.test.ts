import { describe, expect, it } from 'vitest'
import { DEADLINES } from '../apps/DeadlineCalendar.data'
import { calendarData, mergeCalendar } from './data'
import { PLACEMENT, curatedEvents } from './curated'
import { CATEGORIES, displayDate, eventProblems, type ItEvent } from './model'
import { nthWeekday, recurringEvents } from './recurring'
import imported from './data/endoflife.json'

const NOW = new Date('2026-12-12T12:00:00Z')

describe('accuracy gate (handoff §9)', () => {
  const data = calendarData(NOW)
  it('every event has an https source, a last-checked date, a valid date and a known category', () => {
    const bad = data.events.map((e) => ({ id: e.id, p: eventProblems(e) })).filter((x) => x.p.length)
    expect(bad).toEqual([])
  })
  it('event ids are unique and every event has a product in the catalogue', () => {
    expect(new Set(data.events.map((e) => e.id)).size).toBe(data.events.length)
    const products = new Set(data.products.map((p) => p.id))
    expect(data.events.filter((e) => !products.has(e.product)).map((e) => e.id)).toEqual([])
  })
  it('curated and imported dates agree wherever they cover the same milestone', () => {
    expect(data.conflicts).toEqual([])
  })
  it('product ids are unique', () => {
    expect(new Set(data.products.map((p) => p.id)).size).toBe(data.products.length)
  })
  it('every curated deadline is placed, and every placement is used', () => {
    expect(DEADLINES.map((d) => d.id).filter((id) => !PLACEMENT[id])).toEqual([])
    expect(Object.keys(PLACEMENT).filter((id) => !DEADLINES.some((d) => d.id === id))).toEqual([])
  })
  it('the imported file holds no changed date outside the review queue', () => {
    const f = imported as unknown as { pending: { id: string }[]; events: ItEvent[] }
    expect(Array.isArray(f.pending)).toBe(true)
    for (const p of f.pending) expect(f.events.some((e) => e.id === p.id)).toBe(true)
  })
  it('covers the big 2027 dates with curated, confirmed events', () => {
    const ws = data.events.find((e) => e.id === 'windows-server/2016/end-of-support')!
    expect(ws).toMatchObject({ date: '2027-01-12', certainty: 'confirmed', origin: { type: 'curated' } })
    expect(ws.help?.length).toBeGreaterThan(0)
    expect(data.events.find((e) => e.id === 'curated/eu-cra')).toMatchObject({ category: 'regulation', kind: 'changes' })
  })
})

describe('model', () => {
  const e = (over: Partial<ItEvent>): ItEvent => ({ id: 'x/1/ga', product: 'x', vendor: 'V', category: 'linux', kind: 'arrives', milestone: 'ga', date: '2027-01-31', precision: 'day', certainty: 'confirmed', source: 'https://example.com', lastChecked: '2026-12-12', origin: { type: 'curated', by: 'test' }, ...over })
  it('rejects a month date that isn’t the last day of the month, and http sources', () => {
    expect(eventProblems(e({ precision: 'month', date: '2027-01-15' }))).toContain('month precision must use the last day of the month')
    expect(eventProblems(e({ precision: 'month' }))).toEqual([])
    expect(eventProblems(e({ precision: 'quarter', date: '2027-03-31' }))).toEqual([])
    expect(eventProblems(e({ precision: 'quarter', date: '2027-01-31' }))).toHaveLength(1)
    expect(eventProblems(e({ source: 'http://example.com' }))).toHaveLength(1)
    expect(eventProblems(e({ category: 'nope' as never }))).toHaveLength(1)
  })
  it('never shows a day for month or quarter precision', () => {
    expect(displayDate({ date: '2026-12-31', precision: 'month' })).toBe('December 2026')
    expect(displayDate({ date: '2027-03-31', precision: 'quarter' })).toBe('Q1 2027')
    expect(displayDate({ date: '2027-01-12', precision: 'day' })).toBe('12 January 2027')
  })
  it('has a label for every category', () => {
    for (const v of Object.values(CATEGORIES)) expect(v.length).toBeGreaterThan(2)
  })
})

describe('recurring dates', () => {
  it('finds Patch Tuesday and Oracle CPU dates', () => {
    expect(nthWeekday(2027, 0, 2, 2)).toBe('2027-01-12')
    expect(nthWeekday(2026, 11, 2, 2)).toBe('2026-12-08')
    const r = recurringEvents('2027-01-01', 4, '2026-12-12')
    expect(r.filter((x) => x.product === 'patch-tuesday').map((x) => x.date)).toEqual(['2027-01-12', '2027-02-09', '2027-03-09', '2027-04-13'])
    expect(r.filter((x) => x.product === 'oracle-cpu').map((x) => x.date)).toEqual(['2027-01-19', '2027-04-20'])
    expect(r.find((x) => x.product === 'oracle-cpu')!.certainty).toBe('expected')
  })
})

describe('merge', () => {
  it('reports a conflict when curated and imported disagree, and curated wins', () => {
    const imp = { events: [{ ...curatedEvents()[6]!, date: '2027-02-01', origin: { type: 'imported' as const, feed: 'endoflife.date' as const } }], products: [] }
    const { data, conflicts } = mergeCalendar(imp, curatedEvents().slice(6, 7), [], [])
    expect(conflicts).toEqual([{ id: 'windows-server/2016/end-of-support', curated: '2027-01-12', imported: '2027-02-01' }])
    expect(data.events).toHaveLength(1)
    expect(data.events[0]!.date).toBe('2027-01-12')
  })
})
