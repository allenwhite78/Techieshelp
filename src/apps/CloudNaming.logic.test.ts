import { describe, expect, it } from 'vitest'
import { generate } from './CloudNaming.logic'

describe('generate', () => {
  const base = { org: 'cto', workload: 'payroll', env: 'prod', region: 'uksouth', instance: 1, order: 'type-first' as const, resources: ['rg', 'st', 'kv', 'vm'] }
  it('follows the CAF pattern', () => {
    const g = Object.fromEntries(generate(base).map((x) => [x.rule.key, x]))
    expect(g.rg.name).toBe('rg-cto-payroll-prod-uks-001')
    expect(g.st.name).toBe('stctopayrollproduks001')
    expect(g.kv.name).toBe('kvctopayrollproduks001')
    expect(g.kv.note).toMatch(/Hyphens removed/)
    expect(g.kv.problems).toEqual([])
  })
  it('flags names that are too long', () => {
    const g = Object.fromEntries(generate({ ...base, workload: 'enterprisedatawarehouse' }).map((x) => [x.rule.key, x]))
    expect(g.st.problems[0]).toMatch(/limit is 24/)
    expect(g.vm.problems[0]).toMatch(/limit is 15/)
  })
  it('supports type-last ordering and cleans input', () => {
    expect(generate({ ...base, order: 'type-last', workload: 'Pay Roll!', resources: ['rg'] })[0].name).toBe('cto-pay-roll-prod-uks-001-rg')
  })
})
