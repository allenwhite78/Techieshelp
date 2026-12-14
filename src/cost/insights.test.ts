import { describe, expect, it } from 'vitest'
import { nodeEngine } from '../engines/sql/node'
import { NO_FILTERS, allDays, breakdown, dayItems, filterOptions, movers, periodTotal, serviceDays, spendTree, tagKeys, tagValues, whereFor } from './analysis'
import { importFile } from './import/import'
import { calendarGrid, findAnomalies, forecastMonth, summarise, treemap, waterfall } from './insights'
import { DEFAULT_SETTINGS } from './project'
import { sampleCsv } from './sample'

const days = (from: string, n: number, f: (i: number, wd: number) => number) =>
  Array.from({ length: n }, (_, i) => { const d = new Date(Date.parse(`${from}T00:00:00Z`) + i * 86_400_000); return { day: d.toISOString().slice(0, 10), cost: f(i, d.getUTCDay()) } })

describe('forecast', () => {
  it('a finished month is actual, not forecast', () => {
    const f = forecastMonth(days('2026-11-01', 30, () => 10), '2026-11')
    expect(f).toMatchObject({ complete: true, observed: 300, total: 300, projected: [] })
  })
  it('projects the rest of the month from the level and the weekday pattern', () => {
    const h = days('2026-10-01', 31 + 14, (_i, wd) => (wd === 0 || wd === 6 ? 5 : 10))
    const f = forecastMonth(h, '2026-11')
    expect(f.complete).toBe(false)
    expect(f.projected).toHaveLength(16)
    const weekend = f.projected.find((p) => [0, 6].includes(new Date(`${p.day}T00:00:00Z`).getUTCDay()))!
    const weekday = f.projected.find((p) => ![0, 6].includes(new Date(`${p.day}T00:00:00Z`).getUTCDay()))!
    expect(weekend.cost).toBeCloseTo(5, 0)
    expect(weekday.cost).toBeCloseTo(10, 0)
    expect(f.total).toBeGreaterThan(f.observed)
    expect(f.low).toBeLessThanOrEqual(f.total)
    expect(f.high).toBeGreaterThanOrEqual(f.total)
  })
})

describe('what changed', () => {
  const m = [{ key: 'EC2', current: 300, previous: 100, delta: 200 }, { key: 'S3', current: 50, previous: 80, delta: -30 }, { key: 'Lambda', current: 25, previous: 0, delta: 25 }, { key: 'Tiny', current: 1, previous: 0.9, delta: 0.1 }]
  it('the waterfall always adds up to this month', () => {
    const w = waterfall(m, 200, 400, 'October', 'November', 2)
    expect(w.map((s) => s.label)).toEqual(['October', 'EC2', 'S3', 'Everything else', 'November'])
    expect(w.at(-2)!.to).toBe(400)
    expect(w[3]!.value).toBeCloseTo(30)
  })
  it('summarises in plain words from the data', () => {
    const money = (n: number) => `£${n.toFixed(0)}`
    const s = summarise({ current: 400, previous: 200, currentLabel: 'November', previousLabel: 'October', movers: m, unusualDays: 1, money })
    expect(s).toEqual(['Spend rose £200 (100%) to £400, compared with October.', 'EC2 added £200; S3 cut £30.', '1 day had unusual spend for a service: see the markers on the trend.'])
    expect(summarise({ current: 100, previous: 100.5, currentLabel: 'November', previousLabel: 'October', movers: [], unusualDays: 0, money })[0]).toMatch(/^Spend was flat/)
    expect(summarise({ current: 100, previous: 0, currentLabel: 'November', previousLabel: 'October', movers: [], unusualDays: 0, money })[0]).toMatch(/nothing to compare/)
    expect(summarise({ current: 50, previous: 100, currentLabel: 'N', previousLabel: 'O', movers: [{ key: 'Old VM', current: 0, previous: 50, delta: -50 }], unusualDays: 0, money })[1]).toBe('Old VM stopped (it was £50).')
  })
})

describe('unusual days', () => {
  it('finds a spike against the same weekday, and not ordinary noise', () => {
    const rows = days('2026-10-01', 61, (i) => 20 + (i % 3)).map((d) => ({ service: 'CDN', ...d }))
    rows.find((r) => r.day === '2026-11-18')!.cost = 160
    const a = findAnomalies(rows, '2026-11')
    expect(a).toHaveLength(1)
    expect(a[0]).toMatchObject({ service: 'CDN', day: '2026-11-18' })
    expect(findAnomalies(rows, '2026-11', 'low')).toHaveLength(1)
    expect(findAnomalies(rows.map((r) => ({ ...r, cost: r.day === '2026-11-18' ? 24 : r.cost })), '2026-11', 'high')).toHaveLength(0)
  })
})

describe('layouts', () => {
  it('treemap tiles fill the box with areas in proportion', () => {
    const t = treemap([{ item: 'a', value: 6 }, { item: 'b', value: 3 }, { item: 'c', value: 1 }, { item: 'z', value: 0 }], { x: 0, y: 0, w: 100, h: 50 })
    expect(t).toHaveLength(3)
    expect(t.reduce((a, x) => a + x.w * x.h, 0)).toBeCloseTo(5000)
    expect(t[0]!.w * t[0]!.h).toBeCloseTo(3000)
    for (const x of t) { expect(x.x + x.w).toBeLessThanOrEqual(100.0001); expect(x.y + x.h).toBeLessThanOrEqual(50.0001) }
  })
  it('the heat calendar starts weeks on Monday', () => {
    const g = calendarGrid(days('2026-11-01', 30, () => 1))
    expect(g.cells[0]).toMatchObject({ day: '2026-11-01', week: 0, weekday: 6 })
    expect(g.cells[1]).toMatchObject({ day: '2026-11-02', week: 1, weekday: 0 })
    expect(g.weeks).toBe(6)
    expect(g.months[0]!.label).toBe('Nov')
  })
})

describe('queries on the sample bill', () => {
  it('answer the views’ questions, filters included', async () => {
    const e = await nodeEngine()
    const r = await importFile(e, 's', new TextEncoder().encode(sampleCsv(new Date('2026-12-14T00:00:00Z'))))
    if (!r.ok) throw new Error(r.error)
    const s = DEFAULT_SETTINGS
    expect(await filterOptions(e, 'provider', s)).toEqual(expect.arrayContaining(['AWS', 'Microsoft']))
    expect(await tagKeys(e)).toEqual(expect.arrayContaining(['Env', 'env', 'environment', 'team']))
    expect(await tagValues(e, 'team')).toEqual(expect.arrayContaining(['web', 'erp', 'data']))
    const aws = { ...NO_FILTERS, providers: ['AWS'] }
    const [all] = await periodTotal(e, NO_FILTERS, s, '2026-11')
    const [awsOnly] = await periodTotal(e, aws, s, '2026-11')
    expect(Number(awsOnly!.total)).toBeLessThan(Number(all!.total))
    const web = await periodTotal(e, { ...NO_FILTERS, tag: { key: 'team', value: 'web' } }, s, '2026-11')
    expect(Number(web[0]!.total)).toBeGreaterThan(0)
    expect(whereFor({ ...NO_FILTERS, tag: { key: 'a"b', value: "x'y" } }, s)).toContain("x''y")
    const m = await movers(e, NO_FILTERS, s, 'resource', '2026-10', '2026-09')
    expect(m[0]!.key).toBe('i-web-02')
    const tree = await spendTree(e, NO_FILTERS, s, '2026-11')
    expect(new Set(tree.map((t) => t.provider))).toEqual(new Set(['AWS', 'Microsoft']))
    const a = findAnomalies(await serviceDays(e, NO_FILTERS, s), '2026-11')
    expect(a[0]).toMatchObject({ service: 'Amazon CloudFront', day: '2026-11-18' })
    const items = await dayItems(e, NO_FILTERS, s, '2026-11-18')
    expect(items.find((x) => x.ResourceName === 'E2CONTOSO')!.cost as number).toBeGreaterThan(40)
    expect((await allDays(e, NO_FILTERS, s)).length).toBe(183)
    expect((await breakdown(e, NO_FILTERS, s, 'service', '2026-11', 3))).toHaveLength(3)
  }, 60_000)
})

describe('spreading multi-day charges', () => {
  it('daily totals add up to the month and the 1st isn’t a spike', async () => {
    const e = await nodeEngine()
    const r = await importFile(e, 's', new TextEncoder().encode(sampleCsv(new Date('2026-12-14T00:00:00Z'))))
    if (!r.ok) throw new Error(r.error)
    const { dailySeries } = await import('./analysis')
    const d = await dailySeries(e, NO_FILTERS, DEFAULT_SETTINGS, '2026-11')
    const [t] = await periodTotal(e, NO_FILTERS, DEFAULT_SETTINGS, '2026-11')
    expect(d.reduce((a, x) => a + x.cost, 0)).toBeCloseTo(Number(t!.total), 4)
    const first = d.find((x) => x.day === '2026-11-01')!.cost
    const median = [...d].sort((a, b) => a.cost - b.cost)[15]!.cost
    expect(first).toBeLessThan(median * 1.5)
  }, 60_000)
})
