import { describe, expect, it } from 'vitest'
import { buildGraph, decodeExplore, encodeExplore, failureDir, impact, impactCsv, litFor, neighbours, reach, routes, searchNodes } from './graph'

// Business actor → (serving) business service ← (realization) application service ← (serving) app component
// app component —(composition)→ app function; node —(serving)→ app component; device —(assignment)→ node
const g = buildGraph(
  [
    { id: 'cust', label: 'Customer', kind: 'archimate:business-actor' },
    { id: 'svc', label: 'Online ordering', kind: 'archimate:business-service' },
    { id: 'appsvc', label: 'Order API', kind: 'archimate:application-service' },
    { id: 'app', label: 'Order system', kind: 'archimate:application-component' },
    { id: 'fn', label: 'Take payment', kind: 'archimate:application-function' },
    { id: 'node', label: 'App server', kind: 'archimate:node' },
    { id: 'db', label: 'Orders DB', kind: 'archimate:data-object' },
    { id: 'lonely', label: 'Lonely', kind: 'archimate:node' },
  ],
  [
    { id: 'e1', from: 'svc', to: 'cust', kind: 'archimate:serving' },
    { id: 'e2', from: 'appsvc', to: 'svc', kind: 'archimate:realization' },
    { id: 'e3', from: 'app', to: 'appsvc', kind: 'archimate:realization' },
    { id: 'e4', from: 'app', to: 'fn', kind: 'archimate:composition' },
    { id: 'e5', from: 'node', to: 'app', kind: 'archimate:serving' },
    { id: 'e6', from: 'fn', to: 'db', kind: 'archimate:access' },
    { id: 'bad', from: 'app', to: 'missing', kind: 'archimate:serving' },
  ],
)

describe('viewer graph', () => {
  it('ignores edges to unknown nodes', () => expect(g.edges.has('bad')).toBe(false))
  it('focus: direct neighbours both ways', () => {
    const l = neighbours(g, 'app')
    expect([...l.nodes].sort()).toEqual(['app', 'appsvc', 'fn', 'node'])
    expect([...l.edges].sort()).toEqual(['e3', 'e4', 'e5'])
  })
  it('reach: downstream, upstream and depth limits', () => {
    expect([...reach(g, 'node', 'down', 'all').nodes].sort()).toEqual(['app', 'appsvc', 'cust', 'db', 'fn', 'node', 'svc'])
    expect([...reach(g, 'node', 'down', 1).nodes].sort()).toEqual(['app', 'node'])
    expect(reach(g, 'node', 'down', 'all').depth.get('cust')).toBe(4)
    expect([...reach(g, 'cust', 'up', 2).nodes].sort()).toEqual(['appsvc', 'cust', 'svc'])
    expect([...reach(g, 'lonely', 'both', 'all').nodes]).toEqual(['lonely'])
  })
  it('routes: shortest first, either direction, bounded', () => {
    const r = routes(g, 'node', 'cust')
    expect(r[0].nodes).toEqual(['node', 'app', 'appsvc', 'svc', 'cust'])
    expect(routes(g, 'cust', 'db')[0].edges).toEqual(['e1', 'e2', 'e3', 'e4', 'e6'])
    expect(routes(g, 'lonely', 'cust')).toEqual([])
    // a dense graph stays within budget
    const n = 40
    const dense = buildGraph(Array.from({ length: n }, (_, i) => ({ id: `n${i}`, label: `N${i}` })), Array.from({ length: n * n }, (_, i) => ({ id: `e${i}`, from: `n${Math.floor(i / n)}`, to: `n${i % n}` })))
    const t = Date.now()
    expect(routes(dense, 'n0', 'n39').length).toBe(5)
    expect(Date.now() - t).toBeLessThan(2000)
  })
  it('impact: follows ArchiMate dependency direction to the business layer', () => {
    expect(failureDir('archimate:composition')).toBe('up')
    expect(failureDir('archimate:association')).toBeNull()
    expect(failureDir('net:flow')).toBe('down')
    const r = impact(g, 'db')
    // DB fails → function that accesses it → component composed of it → app service → business service → customer
    expect(r.affected.map((n) => n.id)).toEqual(['fn', 'app', 'appsvc', 'svc', 'cust'])
    expect(r.business.map((n) => n.id)).toEqual(['svc', 'cust'])
    expect(impact(g, 'cust').affected).toEqual([])
    const csv = impactCsv(g, 'db', r)
    expect(csv.split('\n')[0]).toBe('"If Orders DB fails"')
    expect(csv).toContain('"Customer","business actor","5","Yes"')
  })
  it('csv neutralises formulas', () => {
    const h = buildGraph([{ id: 'a', label: 'A' }, { id: 'b', label: '=HYPERLINK("x")' }], [{ id: 'e', from: 'a', to: 'b' }])
    expect(impactCsv(h, 'a', impact(h, 'a'))).toContain(`"'=HYPERLINK(""x"")"`)
  })
  it('search by label and type', () => {
    expect(searchNodes(g, 'order').map((n) => n.id)).toEqual(['appsvc', 'app', 'db', 'svc'])
    expect(searchNodes(g, 'data object').map((n) => n.id)).toEqual(['db'])
    expect(searchNodes(g, ' ')).toEqual([])
  })
  it('URL state round-trips and rejects junk', () => {
    const valid = (id: string) => g.nodes.has(id)
    for (const s of [{ mode: 'focus', id: 'app' }, { mode: 'reach', id: 'node', dir: 'down', depth: 2 }, { mode: 'route', from: 'node', to: 'cust', index: 1 }, { mode: 'impact', id: 'db' }] as const) {
      expect(decodeExplore(encodeExplore(s), valid)).toEqual(s)
    }
    expect(decodeExplore('f:<script>', valid)).toEqual({ mode: 'off' })
    expect(decodeExplore('f:nope', valid)).toEqual({ mode: 'off' })
    expect(decodeExplore('zz', valid)).toEqual({ mode: 'off' })
    expect(litFor(g, { mode: 'route', from: 'node', to: 'cust', index: 0 }).paths?.length).toBeGreaterThan(0)
  })
})
