import { describe, expect, it } from 'vitest'
import { nodeEngine } from '../engines/sql/node'
import { importFile } from './import/import'
import { sampleCsv } from './sample'
import { NO_FILTERS } from './analysis'
import { DEFAULT_SETTINGS } from './project'
import {
  allocate, budgetStatus, canonicalKeys, commitmentCoverage, commitments, cumulative, daysUntil, keyStem, mappedFlows, parseMetricCsv, previewRules,
  rawKeySpend, rawValueSpend, splitPence, suggestMerges, tagCoverage, tagValueExpr, unitCosts, valueStem, UNMAPPED, type BusinessMap, type TagRules,
} from './business'
import { findAnomalies } from './insights'

const enc = (s: string) => new TextEncoder().encode(s)
const ANCHOR = new Date(Date.UTC(2026, 11, 14))
const LAST = '2026-11'

async function sample() {
  const e = await nodeEngine()
  const r = await importFile(e, 'f1', enc(sampleCsv(ANCHOR)))
  if (!r.ok) throw new Error(r.error)
  return e
}

describe('splitPence', () => {
  it('always adds back to the total, positive or negative', () => {
    for (const [t, w] of [[100, [1, 1, 1]], [1001, [3, 2, 5]], [-1001, [1, 1, 1]], [7, [0, 0, 0]], [12345, [33.3, 33.3, 33.4]], [1, [1, 1]]] as [number, number[]][]) {
      const parts = splitPence(t, w)
      expect(parts.reduce((a, b) => a + b, 0)).toBe(t)
    }
    expect(splitPence(100, [1, 1, 1])).toEqual([34, 33, 33])
    expect(splitPence(1000, [50, 30, 20])).toEqual([500, 300, 200])
  })
})

describe('allocate', () => {
  const direct = [{ target: 'Web', cost: 600 }, { target: 'Data', cost: 300 }, { target: 'Shared platform', cost: 100.01 }, { target: UNMAPPED, cost: 50 }]
  const sum = (a: ReturnType<typeof allocate>) => a.totals.reduce((t, x) => t + x.pence, 0)
  it('even, proportional and fixed splits total 100% of what was shared', () => {
    for (const method of ['even', 'proportional'] as const) {
      const a = allocate(direct, [{ id: 'r', source: 'Shared platform', method, to: [] }])
      expect(sum(a)).toBe(105001)
      expect(a.problems).toEqual([])
      expect(a.totals.find((t) => t.target === UNMAPPED)?.pence).toBe(5000)
    }
    const prop = allocate(direct, [{ id: 'r', source: 'Shared platform', method: 'proportional', to: [] }])
    expect(prop.totals.find((t) => t.target === 'Web')).toMatchObject({ direct: 60000, shared: 6667 })
    const fixed = allocate(direct, [{ id: 'r', source: 'Shared platform', method: 'fixed', to: ['Web', 'Data'], percents: { Web: 70, Data: 30 } }, { id: 'u', source: '', method: 'even', to: [] }])
    expect(sum(fixed)).toBe(105001)
    expect(fixed.totals.find((t) => t.target === 'Web')?.shared).toBe(7001 + 2500)
    expect(fixed.totals.some((t) => t.target === UNMAPPED)).toBe(false)
  })
  it('refuses fixed splits that do not total 100% and leaves the pool whole', () => {
    const a = allocate(direct, [{ id: 'r', source: 'Shared platform', method: 'fixed', to: ['Web', 'Data'], percents: { Web: 70, Data: 20 } }])
    expect(a.problems[0]).toMatch(/90%/)
    expect(a.totals.find((t) => t.target === 'Shared platform')?.pence).toBe(10001)
    expect(sum(a)).toBe(105001)
  })
})

describe('tag merges', () => {
  it('suggests key and value variants that mean the same', () => {
    expect(keyStem('Env')).toBe(keyStem('environment'))
    expect(valueStem('Prod')).toBe(valueStem('production'))
    const s = suggestMerges([{ name: 'Env', cost: 10 }, { name: 'env', cost: 5 }, { name: 'environment', cost: 2 }, { name: 'team', cost: 20 }], keyStem)
    expect(s).toEqual([{ stem: 'environment', to: 'environment', from: [{ name: 'Env', cost: 10 }, { name: 'env', cost: 5 }, { name: 'environment', cost: 2 }] }])
    expect(suggestMerges([{ name: 'Prod', cost: 10 }, { name: 'prod', cost: 5 }], valueStem)[0]!.to).toBe('Prod')
    expect(canonicalKeys(['Env', 'env', 'team'], { keys: [{ id: 'k', to: 'Environment', from: ['Env', 'env'] }], values: [] })).toEqual(['Environment', 'team'])
  })
  it('merged keys raise coverage on the sample', async () => {
    const e = await sample()
    const keys = await rawKeySpend(e, NO_FILTERS, DEFAULT_SETTINGS, LAST)
    expect(keys.map((k) => k.name).sort()).toEqual(['Env', 'env', 'environment', 'team'])
    const rules: TagRules = { keys: [{ id: 'k', to: 'Environment', from: ['Env', 'env', 'environment'] }], values: [] }
    const before = await tagCoverage(e, NO_FILTERS, DEFAULT_SETTINGS, LAST, ['Env'], { keys: [], values: [] })
    const after = await tagCoverage(e, NO_FILTERS, DEFAULT_SETTINGS, LAST, ['Environment'], rules)
    expect(after[0]!.share).toBeGreaterThan(before[0]!.share)
    expect(after[0]!.share).toBeLessThan(1)
    const values = await rawValueSpend(e, NO_FILTERS, DEFAULT_SETTINGS, LAST, 'Environment', rules)
    expect(values.map((v) => v.name).sort()).toEqual(['Production', 'dev', 'prod', 'production'])
    expect(tagValueExpr('Environment', { ...rules, values: [{ id: 'v', key: 'Environment', to: 'production', from: ['prod'] }] })).toContain("THEN 'production'")
  }, 60_000)
})

describe('business mapping on the sample', () => {
  const map: BusinessMap = {
    id: 'm', name: 'Team', shares: [],
    rules: [
      { id: 'a', target: 'Web', field: 'tag', tagKey: 'team', op: 'is', value: 'WEB' },
      { id: 'b', target: 'Data', field: 'account', op: 'contains', value: 'data' },
      { id: 'c', target: 'ERP', field: 'tag', tagKey: 'team', op: 'is', value: 'erp' },
      { id: 'd', target: 'Shared platform', field: 'service', op: 'starts', value: 'savings' },
      { id: 'e', target: 'Nobody', field: 'tag', tagKey: '', op: 'is', value: 'x' },
    ],
  }
  it('previews each rule, first match wins, and the parts add up to the total', async () => {
    const e = await sample()
    const p = await previewRules(e, NO_FILTERS, DEFAULT_SETTINGS, LAST, map, { keys: [], values: [] })
    expect(p.byRule[0]).toBeGreaterThan(0)
    expect(p.byRule[3]).toBeGreaterThan(0)
    expect(p.byRule[4]).toBe(0)
    expect(p.unmapped).toBeGreaterThan(0)
    expect(p.byRule.reduce((a, b) => a + b, 0) + p.unmapped).toBeCloseTo(p.total, 6)
    const flows = await mappedFlows(e, NO_FILTERS, DEFAULT_SETTINGS, LAST, map, { keys: [], values: [] })
    expect(flows.reduce((a, f) => a + f.cost, 0)).toBeCloseTo(p.total, 6)
    expect(new Set(flows.map((f) => f.source)).size).toBeLessThanOrEqual(7)
  }, 60_000)
})

describe('commitments on the sample', () => {
  it('finds the Savings Plan and the reservation ending soon, with utilisation and coverage', async () => {
    const e = await sample()
    const c = await commitments(e, NO_FILTERS, DEFAULT_SETTINGS, LAST)
    expect(c.map((x) => [x.id, x.name, x.type, x.ends, x.endsFromBill])).toEqual([['sp-compute-1', 'Compute Savings Plan, 1 year', 'Savings Plan', '2027-10-31', true], ['ri-vm-erp', 'ERP VM reservation', 'Reservation', '2026-12-31', true]])
    expect(c.find((x) => x.id === 'ri-vm-erp')?.firstSeen).toBe('2026-06-01')
    for (const x of c) { expect(x.utilisation).toBeGreaterThan(0.5); expect(x.utilisation).toBeLessThanOrEqual(1) }
    expect(daysUntil('2026-12-31', '2026-12-14')).toBe(17)
    const cov = await commitmentCoverage(e, NO_FILTERS, DEFAULT_SETTINGS, LAST)
    expect(cov.share).toBeGreaterThan(0.3)
    expect(cov.share).toBeLessThan(1)
  }, 60_000)
})

describe('budgets, unit costs, thresholds', () => {
  it('turns amber and red at the reader’s levels', () => {
    const b = { monthly: 1000, amber: 80, red: 100 }
    expect(budgetStatus(500, 700, b).status).toBe('good')
    expect(budgetStatus(500, 850, b).status).toBe('warning')
    expect(budgetStatus(1001, 900, b).status).toBe('critical')
    expect(cumulative([{ day: 'a', cost: 1 }, { day: 'b', cost: 2 }]).map((d) => d.cost)).toEqual([1, 3])
  })
  it('reads metric CSVs by month or by day', () => {
    expect(parseMetricCsv('month,orders\n2026-10,1200\n2026-11,"1,500"\nbad,1\n')).toEqual({ values: { '2026-10': 1200, '2026-11': 1500 }, skipped: 1 })
    expect(parseMetricCsv('2026-11-01,10\n2026-11-02,5\n02/12/2026,7')).toEqual({ values: { '2026-11': 15, '2026-12': 7 }, skipped: 0 })
    expect(unitCosts([{ period: '2026-10', cost: 600 }, { period: '2026-11', cost: 900 }, { period: '2026-12', cost: 1 }], { id: 'm', name: 'Orders', unit: 'order', values: { '2026-10': 1200, '2026-11': 1500, '2026-12': 0 } }).map((u) => u.perUnit)).toEqual([0.5, 0.6])
  })
  it('lets one service be more or less sensitive than the rest', () => {
    const rows = Array.from({ length: 40 }, (_, i) => ({ service: 'S', day: new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10), cost: i === 39 ? 150 : i % 2 ? 90 : 110 }))
    expect(findAnomalies(rows, '2026-11', 'normal')).toHaveLength(0)
    expect(findAnomalies(rows, '2026-11', 'normal', 5, { S: 'high' })).toHaveLength(1)
  })
})
