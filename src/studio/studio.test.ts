import { describe, expect, it } from 'vitest'
import { relAllowed } from '../notation/archimate'
import { blankProject, copyProject, orphans, parseProjectFile, projectFileName, whereUsed } from './model'
import { renderView } from './render'
import { PLANNED_COUNT, TEMPLATES, pickerEntries } from './templates'
import { C4_STYLE } from './render'

const build = (id: string) => { const t = TEMPLATES.find((x) => x.id === id)!; return { ...blankProject(t.notation), ...t.build() } }

describe('Studio templates', () => {
  it('plans 20 per notation and ships the first 5 for C4 and ArchiMate', () => {
    for (const n of ['aws', 'azure', 'c4', 'archimate'] as const) expect(PLANNED_COUNT(n)).toBe(20)
    expect(pickerEntries('c4').slice(0, 5).every((e) => e.template)).toBe(true)
    expect(pickerEntries('archimate').slice(0, 5).every((e) => e.template)).toBe(true)
    expect(TEMPLATES).toHaveLength(10)
  })
  it.each(TEMPLATES.map((t) => [t.id, t] as const))('%s is well formed and renders', (id, t) => {
    const p = build(id)
    expect(p.name.length).toBeGreaterThan(5)
    expect(p.elements.length).toBeGreaterThanOrEqual(6)
    expect(p.elements.length).toBeLessThanOrEqual(30)
    const ids = new Set(p.elements.map((e) => e.id))
    expect(ids.size).toBe(p.elements.length)
    for (const r of p.relationships) { expect(ids.has(r.source), r.id).toBe(true); expect(ids.has(r.target), r.id).toBe(true) }
    expect(orphans(p)).toEqual([])
    // Fictional only.
    expect(JSON.stringify(p)).not.toMatch(/Arriva/i)
    if (t.notation === 'archimate') for (const r of p.relationships) {
      const a = p.elements.find((e) => e.id === r.source)!.type, b = p.elements.find((e) => e.id === r.target)!.type
      expect(relAllowed('3.2', r.type, a, b), `${id}: ${r.type} ${a} → ${b}`).toBe(true)
    }
    if (t.notation === 'c4') for (const e of p.elements) expect(C4_STYLE[e.type], `${id}: ${e.type}`).toBeTruthy()
    const svg = renderView(p, p.views[0]!.id)
    expect(svg.startsWith('<svg')).toBe(true)
    for (const e of p.elements) expect(svg).toContain(`data-el="${e.id}"`)
    // No overlapping boxes, apart from boxes inside containers.
    const nodes = p.views[0]!.nodes.filter((n) => !n.container)
    for (const a of nodes) for (const b of nodes) {
      if (a === b) continue
      const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
      expect(overlap, `${id}: ${a.element} overlaps ${b.element}`).toBe(false)
    }
  })
})

describe('Studio model', () => {
  it('copies, finds where elements are used and names files safely', () => {
    const p = build('c4-containers-online-shop')
    const c = copyProject(p)
    expect(c.id).not.toBe(p.id)
    expect(c.elements).toEqual(p.elements)
    expect(whereUsed(p, 'api').map((v) => v.name)).toEqual(['Containers'])
    expect(projectFileName({ ...p, name: 'My <shop>/v2' })).toBe('My-shopv2.thdiagram.json')
  })
  it('round-trips a project file and rejects hostile or foreign files', () => {
    const p = build('am-layered-view')
    const back = parseProjectFile(JSON.stringify(p)).project!
    expect(back.elements).toEqual(p.elements.map((e) => ({ ...e, technology: e.technology, description: e.description, documentation: e.documentation })))
    expect(back.relationships.length).toBe(p.relationships.length)
    expect(back.views[0]!.nodes.length).toBe(p.views[0]!.nodes.length)
    expect(parseProjectFile('nope').error).toBeTruthy()
    expect(parseProjectFile('{"format":"other"}').error).toBeTruthy()
    const hostile = { ...p, elements: [...p.elements, { id: 'x', notation: 'evil', type: 'node', name: 'x' }], relationships: [...p.relationships, { id: 'bad', notation: 'archimate', type: 'serving', source: 'nope', target: 'customer' }] }
    const h = parseProjectFile(JSON.stringify(hostile)).project!
    expect(h.elements.find((e) => e.id === 'x')).toBeUndefined()
    expect(h.relationships.find((r) => r.id === 'bad')).toBeUndefined()
  })
  it('escapes text in the drawing', () => {
    const p = build('c4-context-online-shop')
    p.elements[0]!.name = '<script>alert(1)</script>'
    expect(renderView(p, p.views[0]!.id)).not.toContain('<script>')
  })
})
