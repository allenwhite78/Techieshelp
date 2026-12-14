import { describe, expect, it } from 'vitest'
import { countdowns, customProblems, customToEvents, heatStrip, isEmptyNote, itemKey, readShareHash, safeLink, shareHash, sortEvents, type CustomEvent } from './register'
import { DEFAULT_FILTERS, filterEvents, readSettingsFile, exportSettings, DEFAULT_SETTINGS } from './logic'
import { toCsv, workbookSheets, type ExportContext } from './export/content'
import type { ItEvent } from './model'

const ev = (id: string, date: string, over: Partial<ItEvent> = {}): ItEvent => {
  const [product, cycle, milestone] = id.split('/')
  return { id, product: product!, cycle, vendor: 'Contoso', category: 'linux', kind: 'ends', milestone: (milestone ?? 'end-of-support') as ItEvent['milestone'], date, precision: 'day', certainty: 'confirmed', source: 'https://example.com', lastChecked: '2026-12-12', origin: { type: 'curated', by: 't' }, ...over }
}
const TODAY = '2026-12-14'
const OWN: CustomEvent = { id: 'c1', title: 'Fabrikam firewall contract', date: '2024-02-29', type: 'contract', repeat: 'yearly', notes: 'Call the reseller', createdAt: '2026-12-14T10:00:00Z', updatedAt: '2026-12-14T10:00:00Z' }

describe('your own dates', () => {
  it('checks a new date in plain English', () => {
    expect(customProblems({ title: ' ', date: '2027-13-40', type: 'contract' })).toEqual(['Give it a name.', 'Choose a date.'])
    expect(customProblems({ title: 'x', date: '2027-01-31', type: 'audit' })).toEqual([])
  })
  it('repeats yearly, moving 29 February to the 28th in other years', () => {
    const list = customToEvents([OWN], TODAY, 2).map((e) => e.date)
    expect(list).toEqual(['2024-02-29', '2025-02-28', '2026-02-28', '2027-02-28', '2028-02-29'])
    const e = customToEvents([OWN], TODAY, 0)[0]!
    expect(e).toMatchObject({ kind: 'own', category: 'own', title: 'Fabrikam firewall contract (contract renewal)', origin: { type: 'reader' } })
    expect(itemKey(e)).toBe('own/c1')
  })
  it('keeps your own dates when showing only your stack, and finds them by name', () => {
    const own = customToEvents([{ ...OWN, date: '2027-03-01', repeat: 'none' }], TODAY)
    const evs = [ev('os/1/end-of-support', '2027-01-01'), ...own]
    expect(filterEvents(evs, { ...DEFAULT_FILTERS, stackOnly: true }, { id: 's', name: 'S', items: [], createdAt: '', updatedAt: '' }, TODAY).map((e) => e.kind)).toEqual(['own'])
    expect(filterEvents(evs, { ...DEFAULT_FILTERS, q: 'fabrikam' }, undefined, TODAY)).toHaveLength(1)
  })
})

describe('register, heat strip, table, countdowns', () => {
  it('treats a note with nothing in it as empty, and only links http(s) tickets', () => {
    expect(isEmptyNote({ key: 'k', status: 'not-started', updatedAt: '' })).toBe(true)
    expect(isEmptyNote({ key: 'k', status: 'planned', updatedAt: '' })).toBe(false)
    expect(safeLink('javascript:alert(1)')).toBeUndefined()
    expect(safeLink(' https://tickets.example/CHG-12 ')).toBe('https://tickets.example/CHG-12')
  })
  it('counts category by month for the next year, leaving recurring dates out', () => {
    const h = heatStrip([ev('a/1/end-of-support', '2026-12-31'), ev('b/1/end-of-support', '2027-03-01', { category: 'databases' }), ev('c/1/end-of-support', '2027-03-02', { category: 'databases' }), ev('pt', '2027-01-12', { kind: 'recurring' }), ev('d/1/end-of-support', '2028-06-01')], TODAY)
    expect(h.months[0]).toBe('2026-12')
    expect(h.months).toHaveLength(12)
    expect(h.categories.map((c) => [c.id, c.total])).toEqual([['databases', 2], ['linux', 1]])
    expect(h.max).toBe(2)
  })
  it('sorts the table by any column, both ways', () => {
    const evs = [ev('b/1/end-of-support', '2027-01-01'), ev('a/1/end-of-support', '2028-01-01')]
    expect(sortEvents(evs, { key: 'product', dir: 'asc' }, (e) => e.product, () => undefined).map((e) => e.product)).toEqual(['a', 'b'])
    expect(sortEvents(evs, { key: 'date', dir: 'desc' }, (e) => e.product, () => undefined).map((e) => e.product)).toEqual(['a', 'b'])
    expect(sortEvents(evs, { key: 'status', dir: 'desc' }, (e) => e.product, (e) => (e.product === 'b' ? 'done' : undefined)).map((e) => e.product)).toEqual(['b', 'a'])
  })
  it('counts down to the next deadlines, soonest first', () => {
    const c = countdowns([ev('a/1/end-of-support', '2027-01-13'), ev('b/1/end-of-support', '2026-12-24'), ev('c/1/end-of-support', '2026-01-01')], TODAY)
    expect(c.map((x) => [x.e.product, x.days])).toEqual([['b', 10], ['a', 30]])
  })
})

describe('share links', () => {
  it('carry filters and view only, never "my stack only" or your own dates, and round-trip', () => {
    const h = shareHash({ filters: { ...DEFAULT_FILTERS, q: 'windows server', categories: ['windows-server', 'own'], kinds: ['ends', 'own'], stackOnly: true, showExpected: true }, view: 'timeline', groupBy: 'vendor' })
    expect(h).toMatch(/^#v=[A-Za-z0-9_-]+$/)
    const back = readShareHash(h)!
    expect(back.filters).toEqual({ ...DEFAULT_FILTERS, q: 'windows server', categories: ['windows-server'], kinds: ['ends'], showExpected: true })
    expect(back.view).toBe('timeline')
    expect(back.groupBy).toBe('vendor')
  })
  it('ignore anything malformed', () => {
    expect(readShareHash('#v=!!!')).toBeNull()
    expect(readShareHash('#other')).toBeNull()
    expect(readShareHash(`#v=${btoa('{"v":"evil","f":{"categories":["nope"]}}').replace(/=+$/, '')}`)).toMatchObject({ view: 'list', filters: { categories: [] } })
  })
})

describe('settings file and exports carry your own dates and notes', () => {
  it('round-trips schema 2 and still reads schema 1 files', () => {
    const f = exportSettings([], [], DEFAULT_SETTINGS, undefined, new Date('2026-12-14T00:00:00Z'), { custom: [OWN], notes: [{ key: 'os/1', status: 'planned', owner: 'Sam', updatedAt: '' }] })
    const r = readSettingsFile(JSON.stringify(f))
    expect(r.file?.custom).toHaveLength(1)
    expect(r.file?.notes?.[0]?.owner).toBe('Sam')
    const old = readSettingsFile(JSON.stringify({ ...f, schema: 1, custom: undefined, notes: undefined }))
    expect(old.file?.custom).toEqual([])
  })
  it('puts status, owner and notes in the CSV and the register', () => {
    const e = ev('os/1/end-of-support', '2027-01-01')
    const notes = new Map([['os/1', { key: 'os/1', status: 'in-progress' as const, owner: 'Sam', ticket: 'CHG-12', notes: 'Waiting on licences', updatedAt: '' }]])
    const ctx: ExportContext = { title: 'S', events: [e, ...customToEvents([{ ...OWN, date: '2027-02-01', repeat: 'none' }], TODAY)], products: new Map(), today: TODAY, deadlineLabel: 'end of support', filters: 'x', notes, register: [{ item: { product: 'os', cycle: '1' }, e, note: notes.get('os/1') }] }
    const csv = toCsv(ctx)
    expect(csv).toContain('In progress,Sam,CHG-12,Waiting on licences')
    expect(csv).toContain('Fabrikam firewall contract (contract renewal)')
    const reg = workbookSheets(ctx).find((s) => s.name === 'My stack')!
    expect(reg.rows[0]!.slice(5, 9)).toEqual(['In progress', 'Sam', 'CHG-12', 'Waiting on licences'])
  })
})
