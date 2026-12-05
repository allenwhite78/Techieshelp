import { describe, expect, it } from 'vitest'
import { SAMPLE, blank, checks, moveGroups, suggest, toCsv, toMarkdown, waves, type App } from './MigrationWaves.logic'

const app = (name: string, p: Partial<App> = {}): App => ({ ...blank(), name, ...p })

describe('Migration wave planner', () => {
  it('suggests a strategy in priority order', () => {
    const no = { unused: false, saas: false, constraint: false, vmware: false, needsChange: false, managedFit: false }
    expect(suggest(no).strategy).toBe('rehost')
    expect(suggest({ ...no, vmware: true }).strategy).toBe('relocate')
    expect(suggest({ ...no, vmware: true, managedFit: true }).strategy).toBe('replatform')
    expect(suggest({ ...no, saas: true, needsChange: true }).strategy).toBe('repurchase')
    expect(suggest({ ...no, unused: true, saas: true }).strategy).toBe('retire')
  })
  it('groups dependent apps (either direction, case-insensitive) and leaves out retire and retain', () => {
    const apps = [app('A', { dependsOn: 'b' }), app('B'), app('C', { dependsOn: 'D' }), app('D', { strategy: 'retain' }), app('E', { strategy: 'retire' })]
    const g = moveGroups(apps)
    expect(g.map((x) => x.apps)).toEqual([[0, 1], [2]])
  })
  it('packs groups into waves after a pilot', () => {
    const w = waves(SAMPLE)
    expect(w[0].label).toBe('Pilot')
    expect(w[1].label).toBe('Wave 1')
    const all = w.flatMap((x) => x.groups.flatMap((g) => g.apps))
    expect(new Set(all).size).toBe(all.length)
    expect(all).not.toContain(5) // retained
    expect(all).not.toContain(8) // retired
    const big = w.find((x) => x.groups.some((g) => g.apps.includes(2)))!
    expect(big.groups[0].apps.sort()).toEqual([2, 3, 4, 6, 7]) // web shop chain + reporting + finance
    expect(w[w.length - 1]).toBe(big) // most critical last
    expect(waves({ ...SAMPLE, pilot: false })[0].label).toBe('Wave 1')
  })
  it('flags unknown, retired and retained dependencies and duplicates', () => {
    const c = checks([app('A', { dependsOn: 'X, B, C' }), app('B', { strategy: 'retire' }), app('C', { strategy: 'retain' }), app('a')])
    expect(c.join(' ')).toMatch(/listed 2 times/)
    expect(c.join(' ')).toMatch(/“X”, which isn’t in the list/)
    expect(c.join(' ')).toMatch(/being retired/)
    expect(c.join(' ')).toMatch(/which stays/)
  })
  it('exports', () => {
    expect(toCsv(SAMPLE).split('\r\n')[1]).toMatch(/^Intranet,Repurchase/)
    expect(toCsv(SAMPLE)).toContain('Old CRM,Retire,1,1,,Retire')
    const md = toMarkdown(SAMPLE)
    expect(md).toContain('## Pilot')
    expect(md).toContain('## Retain (not moving)')
  })
})
