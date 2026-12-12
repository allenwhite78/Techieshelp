import { describe, expect, it } from 'vitest'
import { DEFAULT_FILTERS, deadlineFor, exportSettings, filterEvents, groupEvents, horizonOf, inStack, matchCycle, monthGrid, parseImport, productStrip, readSettingsFile, relative, urgency, DEFAULT_SETTINGS, type Stack } from './logic'
import { parseDateReport } from './report'
import type { ItEvent, ProductInfo } from './model'

const ev = (id: string, date: string, over: Partial<ItEvent> = {}): ItEvent => {
  const [product, cycle, milestone] = id.split('/')
  return { id, product: product!, cycle, vendor: 'Contoso', category: 'linux', kind: 'ends', milestone: (milestone ?? 'end-of-support') as ItEvent['milestone'], date, precision: 'day', certainty: 'confirmed', source: 'https://example.com', lastChecked: '2026-12-12', origin: { type: 'curated', by: 't' }, ...over }
}
const TODAY = '2026-12-12'
const stack = (items: Stack['items']): Stack => ({ id: 's', name: 'S', items, createdAt: TODAY, updatedAt: TODAY })

describe('horizons and relative dates', () => {
  it('places dates in the right horizon', () => {
    expect(horizonOf('2026-12-01', TODAY)).toBe('past')
    expect(horizonOf('2026-12-31', TODAY)).toBe('this-month')
    expect(horizonOf('2027-03-01', TODAY)).toBe('next-3-months')
    expect(horizonOf('2027-06-01', TODAY)).toBe('next-year')
    expect(horizonOf('2029-01-01', TODAY)).toBe('later')
    expect(horizonOf('2026-12-12', '2026-06-01')).toBe('this-year')
  })
  it('says how far away', () => {
    expect(relative({ date: '2027-01-12', precision: 'day' }, TODAY)).toBe('in 31 days')
    expect(relative({ date: TODAY, precision: 'day' }, TODAY)).toBe('today')
    expect(relative({ date: '2026-12-10', precision: 'day' }, TODAY)).toBe('2 days ago')
    expect(relative({ date: '2027-03-31', precision: 'month' }, TODAY)).toBe('in about 4 months')
  })
  it('flags urgency against the lead time', () => {
    expect(urgency({ date: '2027-01-12' }, TODAY, 180)).toBe('soon')
    expect(urgency({ date: '2027-05-01' }, TODAY, 180)).toBe('warning')
    expect(urgency({ date: '2028-01-01' }, TODAY, 180)).toBe('fine')
    expect(urgency({ date: '2026-01-01' }, TODAY, 180)).toBe('ended')
  })
})

describe('stacks and filters', () => {
  const events = [ev('ws/2016/end-of-support', '2027-01-12'), ev('ws/2022/end-of-support', '2031-10-14'), ev('pg/15/end-of-support', '2027-11-11', { category: 'databases' }), ev('old/1/end-of-support', '2025-01-01'), ev('ora/x/patch-release', '2027-01-19', { certainty: 'expected', kind: 'recurring' })]
  it('matches a product with or without a version', () => {
    expect(inStack(events[0]!, stack([{ product: 'ws', cycle: '2016' }]))).toBe(true)
    expect(inStack(events[1]!, stack([{ product: 'ws', cycle: '2016' }]))).toBe(false)
    expect(inStack(events[1]!, stack([{ product: 'ws' }]))).toBe(true)
  })
  it('hides past and expected by default and filters by stack, category and words', () => {
    expect(filterEvents(events, DEFAULT_FILTERS, undefined, TODAY).map((e) => e.id)).toEqual(['ws/2016/end-of-support', 'ws/2022/end-of-support', 'pg/15/end-of-support'])
    expect(filterEvents(events, { ...DEFAULT_FILTERS, showExpected: true, showPast: true }, undefined, TODAY)).toHaveLength(5)
    expect(filterEvents(events, { ...DEFAULT_FILTERS, stackOnly: true }, stack([{ product: 'pg' }]), TODAY).map((e) => e.id)).toEqual(['pg/15/end-of-support'])
    expect(filterEvents(events, { ...DEFAULT_FILTERS, categories: ['databases'] }, undefined, TODAY)).toHaveLength(1)
    const products = new Map<string, ProductInfo>([['ws', { id: 'ws', name: 'Windows Server', vendor: 'Microsoft', category: 'windows-server', cycles: [] }]])
    expect(filterEvents(events, { ...DEFAULT_FILTERS, q: 'windows 2016' }, undefined, TODAY, products).map((e) => e.id)).toEqual(['ws/2016/end-of-support'])
  })
  it('groups by horizon in order', () => {
    const g = groupEvents(filterEvents(events, DEFAULT_FILTERS, undefined, TODAY), 'horizon', TODAY)
    expect(g.map((x) => x.key)).toEqual(['next-3-months', 'next-year', 'later'])
  })
  it('picks the deadline the reader chose', () => {
    const list = [ev('ws/2016/mainstream-end', '2022-01-11'), ev('ws/2016/end-of-support', '2027-01-12'), ev('ws/2016/esu-end', '2030-01-12')]
    expect(deadlineFor({ product: 'ws', cycle: '2016' }, list, 'mainstream')!.date).toBe('2022-01-11')
    expect(deadlineFor({ product: 'ws', cycle: '2016' }, list, 'support')!.date).toBe('2027-01-12')
    expect(deadlineFor({ product: 'ws', cycle: '2016' }, list, 'paid')!.date).toBe('2030-01-12')
  })
  it('builds a product strip, newest cycle first', () => {
    const s = productStrip('ws', events)
    expect(s.map((c) => c.cycle)).toEqual(['2022', '2016'])
  })
})

describe('month grid', () => {
  it('lays out January 2027 Monday-first with Patch Tuesday on the 12th and month-only dates apart', () => {
    const { weeks, undated } = monthGrid(2027, 0, [ev('pt/x/patch-release', '2027-01-12'), ev('smtp/x/change', '2027-01-31', { precision: 'month' })], 1)
    expect(weeks[0]![0]!.date).toBe('2026-12-28')
    expect(weeks.flat().find((d) => d.date === '2027-01-12')!.events).toHaveLength(1)
    expect(undated.map((e) => e.id)).toEqual(['smtp/x/change'])
    expect(weeks.length).toBeGreaterThanOrEqual(5)
  })
})

describe('import', () => {
  const products: ProductInfo[] = [
    { id: 'windows-server', name: 'Microsoft Windows Server', vendor: 'Microsoft', category: 'windows-server', cycles: [{ id: '2022', label: '2022' }, { id: '2019', label: '2019' }] },
    { id: 'ubuntu', name: 'Ubuntu', vendor: 'Canonical', category: 'linux', cycles: [{ id: '24.04', label: '24.04' }, { id: '22.04', label: '22.04' }] },
    { id: 'postgresql', name: 'PostgreSQL', vendor: 'PostgreSQL', category: 'databases', cycles: [{ id: '16', label: '16' }, { id: '15', label: '15' }] },
    { id: 'nginx', name: 'nginx', vendor: 'nginx', category: 'runtimes', cycles: [{ id: '1.24', label: '1.24' }] },
  ]
  it('matches versions to cycles', () => {
    expect(matchCycle(products[1]!, '22.04.4')).toBe('22.04')
    expect(matchCycle(products[2]!, '15.6')).toBe('15')
    expect(matchCycle(products[2]!, '9.6')).toBeUndefined()
  })
  it('reads CSV, lsb_release, apt lists and plain lines, and reports what it can’t place', () => {
    const r = parseImport(['name,version', 'Windows Server, 2019', 'Description:\tUbuntu 22.04.4 LTS', 'nginx/stable,now 1.24.0-1 amd64 [installed]', 'PostgreSQL 15', 'Fabrikam Widget 3'].join('\n'), products)
    expect(r.matched.map((m) => `${m.product}/${m.cycle ?? ''}`)).toEqual(['windows-server/2019', 'ubuntu/22.04', 'nginx/1.24', 'postgresql/15'])
    expect(r.unmatched).toEqual(['Fabrikam Widget 3'])
  })
})

describe('settings file', () => {
  it('round-trips and rejects other files', () => {
    const f = exportSettings([stack([{ product: 'ubuntu', cycle: '22.04' }])], [], DEFAULT_SETTINGS, 's', new Date('2026-12-12T00:00:00Z'))
    const back = readSettingsFile(JSON.stringify(f))
    expect(back.file?.stacks[0]!.items).toEqual([{ product: 'ubuntu', cycle: '22.04' }])
    expect(readSettingsFile('{}').error).toMatch(/isn’t an IT Calendar/)
    expect(readSettingsFile('nope').error).toMatch(/JSON/)
    expect(readSettingsFile(JSON.stringify({ ...f, schema: 99 })).error).toMatch(/newer/)
  })
})

describe('report a wrong date', () => {
  const ids = new Set(['windows-server/2016/end-of-support'])
  it('accepts a known event with a message and refuses the rest', () => {
    expect(parseDateReport({ event: 'windows-server/2016/end-of-support', text: 'Vendor page says 13 Jan' }, ids)).toMatchObject({ ok: true })
    expect(parseDateReport({ event: 'nope', text: 'something wrong' }, ids)).toMatchObject({ ok: false })
    expect(parseDateReport({ event: 'windows-server/2016/end-of-support', text: 'x' }, ids)).toMatchObject({ ok: false })
    expect(parseDateReport({ event: 'windows-server/2016/end-of-support', text: 'spam spam', website: 'x' }, ids)).toMatchObject({ ok: false })
  })
})
