import { describe, expect, it } from 'vitest'
import { relAllowed } from '../notation/archimate'
import { blankProject, copyProject, orphans, parseProjectFile, projectFileName, whereUsed } from './model'
import { renderView } from './render'
import { PLANNED_COUNT, TEMPLATES, pickerEntries } from './templates'
import { C4_STYLE } from './render'
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { iconHref, isCloudGroup, AWS_GROUPS, AZURE_GROUPS, type StudioIcon } from './cloud'

const manifest = (v: 'aws' | 'azure') => JSON.parse(readFileSync(path.join(process.cwd(), 'public/icons', v, 'studio/manifest.json'), 'utf8')) as StudioIcon[]

describe('Studio icon sets', () => {
  it.each(['aws', 'azure'] as const)('%s: every manifest entry has its file, with unique keys and names', (v) => {
    const list = manifest(v)
    expect(list.length).toBeGreaterThan(v === 'aws' ? 700 : 600)
    expect(new Set(list.map((i) => i.key)).size).toBe(list.length)
    for (const i of list) {
      expect(iconHref(v, i.key), i.key).toBeTruthy()
      expect(existsSync(path.join(process.cwd(), 'public', iconHref(v, i.key)!)), i.key).toBe(true)
      expect(i.name.trim().length).toBeGreaterThan(1)
    }
    expect(list.some((i) => /logo/i.test(i.key))).toBe(false)
  })
  it('group frames point at real group icons', () => {
    const aws = new Set(manifest('aws').map((i) => i.key)), az = new Set(manifest('azure').map((i) => i.key))
    for (const g of Object.values(AWS_GROUPS)) if (g.icon) expect(aws.has(g.icon), g.icon).toBe(true)
    for (const g of Object.values(AZURE_GROUPS)) if (g.icon) expect(az.has(g.icon), g.icon).toBe(true)
  })
  it('refuses icon keys that could escape the icon folder', () => {
    for (const bad of ['../x', 'a/b', 'A', 'x.svg', 'javascript:alert(1)', '', 'x"y']) expect(iconHref('aws', bad)).toBeNull()
  })
})

const build = (id: string) => { const t = TEMPLATES.find((x) => x.id === id)!; return { ...blankProject(t.notation), ...t.build() } }

describe('Studio templates', () => {
  it('plans 20 per notation and ships the first 5 of each', () => {
    for (const n of ['aws', 'azure', 'c4', 'archimate'] as const) {
      expect(PLANNED_COUNT(n)).toBe(20)
      expect(pickerEntries(n).slice(0, 5).every((e) => e.template), n).toBe(true)
    }
    expect(TEMPLATES).toHaveLength(20)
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
    if (t.notation === 'aws' || t.notation === 'azure') {
      const keys = new Set(manifest(t.notation).map((i) => i.key))
      for (const e of p.elements) {
        // Every icon is a real one from the official set, and every icon carries its product name (vendor terms).
        if (isCloudGroup(t.notation, e.type)) continue
        expect(keys.has(e.type), `${id}: ${e.type}`).toBe(true)
        expect(e.technology, `${id}: ${e.name}`).toBeTruthy()
      }
    }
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
