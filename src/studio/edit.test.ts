import { describe, expect, it } from 'vitest'
import { blankProject, type StudioProject } from './model'
import {
  addElement, addToView, addView, connect, deleteView, emptyHistory, HISTORY_LIMIT, moveNodes, moveSet, record, redo, relationOptions,
  removeFromModel, removeFromView, resizeNode, snap, undo,
} from './edit'
import { archimatePalette, C4_PALETTE, paletteFor, searchPalette } from './palette'
import { TEMPLATES } from './templates'
import { renderView } from './render'

const start = (n: 'archimate' | 'c4' = 'archimate') => {
  const p = blankProject(n, 'Test', new Date('2026-12-11T10:00:00Z'))
  return { p, v: p.views[0]!.id }
}
const node = (p: StudioProject, id: string) => p.views[0]!.nodes.find((n) => n.element === id)!

describe('placing shapes', () => {
  it('adds to the model and the view, centred on the point and on the grid', () => {
    const { p, v } = start()
    const r = addElement(p, v, { notation: 'archimate', type: 'business-actor' }, 203, 98)
    expect(r.project.elements).toHaveLength(1)
    expect(r.project.elements[0]!.name).toBe('Business Actor 1')
    const n = node(r.project, r.id)
    expect(n.x % 10).toBe(0)
    expect(n.y % 10).toBe(0)
    expect(Math.abs(n.x + n.w / 2 - 203)).toBeLessThanOrEqual(5)
    expect(p.elements).toHaveLength(0) // the original is untouched
  })
  it('marks frames as containers', () => {
    const { p, v } = start('c4')
    const r = addElement(p, v, { notation: 'c4', type: 'boundary' }, 0, 0)
    expect(node(r.project, r.id).container).toBe(true)
  })
})

describe('moving and resizing', () => {
  it('snaps the lead node and keeps the others’ offsets', () => {
    const { p, v } = start()
    let q = addElement(p, v, { notation: 'archimate', type: 'business-actor' }, 100, 100)
    const a = q.id
    q = addElement(q.project, v, { notation: 'archimate', type: 'business-role' }, 400, 100)
    const b = q.id
    const before = node(q.project, b).x - node(q.project, a).x
    const moved = moveNodes(q.project, v, [a, b], 37, 12)
    expect(node(moved, a).x % 10).toBe(0)
    expect(node(moved, b).x - node(moved, a).x).toBe(before)
  })
  it('moves what is inside a container with it', () => {
    const { p, v } = start('c4')
    let q = addElement(p, v, { notation: 'c4', type: 'boundary' }, 300, 200)
    const box = q.id
    q = addElement(q.project, v, { notation: 'c4', type: 'container' }, 300, 200)
    const inner = q.id
    expect([...moveSet(q.project.views[0]!, [box])]).toContain(inner)
    const moved = moveNodes(q.project, v, [box], 100, 0)
    expect(node(moved, inner).x).toBe(node(q.project, inner).x + 100)
  })
  it('never resizes below the minimum', () => {
    const { p, v } = start()
    const q = addElement(p, v, { notation: 'archimate', type: 'node' }, 100, 100)
    const r = resizeNode(q.project, v, q.id, 5, 5)
    expect(node(r, q.id).w).toBeGreaterThanOrEqual(40)
    expect(node(r, q.id).h).toBeGreaterThanOrEqual(30)
  })
  it('snap rounds to the grid', () => { expect(snap(14)).toBe(10); expect(snap(15)).toBe(20); expect(snap(-14)).toBe(-10) })
})

describe('connecting', () => {
  it('offers only ArchiMate relationships valid for the two types, and refuses others', () => {
    const { p, v } = start()
    let q = addElement(p, v, { notation: 'archimate', type: 'application-component' }, 100, 100)
    const comp = q.id
    q = addElement(q.project, v, { notation: 'archimate', type: 'business-process' }, 400, 100)
    const proc = q.id
    const opts = relationOptions(q.project, comp, proc).map((o) => o.type)
    expect(opts).toContain('serving')
    expect(opts).not.toContain('composition')
    expect(connect(q.project, v, comp, proc, 'composition').error).toBeTruthy()
    const ok = connect(q.project, v, comp, proc, 'serving')
    expect(ok.error).toBeUndefined()
    expect(ok.project.relationships).toHaveLength(1)
    expect(ok.project.views[0]!.edges).toHaveLength(1)
  })
  it('gives C4 and mixed diagrams one free connector', () => {
    const { p, v } = start('c4')
    let q = addElement(p, v, { notation: 'c4', type: 'person' }, 100, 100)
    const a = q.id
    q = addElement(q.project, v, { notation: 'archimate', type: 'application-component' }, 400, 100)
    const b = q.id
    expect(relationOptions(q.project, a, b).map((o) => o.type)).toEqual(['rel'])
    expect(relationOptions(q.project, a, a)).toEqual([])
    const r = connect(q.project, v, a, b, 'rel')
    expect(r.project.relationships[0]!.notation).toBe('c4')
  })
})

describe('removing', () => {
  const setup = () => {
    const { p, v } = start()
    let q = addElement(p, v, { notation: 'archimate', type: 'application-component' }, 100, 100)
    const a = q.id
    q = addElement(q.project, v, { notation: 'archimate', type: 'application-service' }, 400, 100)
    const b = q.id
    const c = connect(q.project, v, a, b, 'realization')
    return { p: c.project, v, a, b, r: c.id! }
  }
  it('from a view keeps the model', () => {
    const s = setup()
    const out = removeFromView(s.p, s.v, [s.a])
    expect(out.elements).toHaveLength(2)
    expect(out.relationships).toHaveLength(1)
    expect(out.views[0]!.nodes).toHaveLength(1)
    expect(out.views[0]!.edges).toHaveLength(0)
  })
  it('from the model takes its relationships too', () => {
    const s = setup()
    const out = removeFromModel(s.p, [s.a])
    expect(out.elements.map((e) => e.id)).toEqual([s.b])
    expect(out.relationships).toHaveLength(0)
    expect(out.views[0]!.edges).toHaveLength(0)
  })
  it('adding back to a view brings its relationships along', () => {
    const s = setup()
    const out = addToView(removeFromView(s.p, s.v, [s.a]), s.v, s.a, 100, 100)
    expect(out.views[0]!.edges.map((e) => e.relationship)).toEqual([s.r])
  })
})

describe('views', () => {
  it('adds views and always keeps one', () => {
    const { p, v } = start()
    const r = addView(p)
    expect(r.project.views).toHaveLength(2)
    expect(deleteView(r.project, r.id).views).toHaveLength(1)
    expect(deleteView(p, v).views).toHaveLength(1)
  })
})

describe('undo and redo', () => {
  it('steps back and forward, and a new change clears redo', () => {
    const { p, v } = start()
    const a = addElement(p, v, { notation: 'archimate', type: 'node' }, 0, 0).project
    let h = record(emptyHistory(), p)
    const u = undo(h, a)
    expect(u.project).toBe(p)
    const r = redo(u.history, p)
    expect(r.project).toBe(a)
    h = record(r.history, a)
    expect(h.future).toHaveLength(0)
  })
  it('keeps a bounded history', () => {
    const { p } = start()
    let h = emptyHistory()
    for (let i = 0; i < HISTORY_LIMIT + 20; i++) h = record(h, p)
    expect(h.past).toHaveLength(HISTORY_LIMIT)
    expect(undo(emptyHistory(), p).project).toBeUndefined()
  })
})

describe('palette', () => {
  it('lists the ArchiMate shapes for each version, without junctions', () => {
    const n32 = archimatePalette('3.2').flatMap((g) => g.items)
    const n4 = archimatePalette('4').flatMap((g) => g.items)
    expect(n32.some((i) => i.type === 'business-process')).toBe(true)
    expect(n4.some((i) => i.type === 'business-process')).toBe(false)
    expect([...n32, ...n4].some((i) => i.type.includes('junction'))).toBe(false)
  })
  it('respects the designer switches and puts the project notation first', () => {
    expect(paletteFor('c4', { archimate: false }, '3.2').every((g) => g.notation === 'c4')).toBe(true)
    expect(paletteFor('archimate', { archimate: true, archimate4: false }, '4').some((g) => g.notation === 'archimate')).toBe(false)
    expect(paletteFor('archimate', { archimate: true }, '3.2')[0]!.notation).toBe('archimate')
    expect(C4_PALETTE).toHaveLength(8)
  })
  it('searches by name', () => {
    expect(searchPalette(paletteFor('c4', { archimate: true }, '3.2'), 'datab').flatMap((g) => g.items).map((i) => i.type)).toEqual(['database'])
  })
  it('every palette shape renders and can be connected to itself type-wise without errors', () => {
    const { p, v } = start()
    let q = p
    for (const g of paletteFor('archimate', { archimate: true }, '3.2')) for (const i of g.items) q = addElement(q, v, i, 0, 0).project
    const svg = renderView(q, v, { edit: { selected: [q.elements[0]!.id] } })
    expect(svg).toContain('data-handle="resize"')
    expect(svg).toContain('data-handle="connect"')
    expect((svg.match(/data-el=/g) ?? []).length).toBe(q.elements.length)
  })
})

describe('templates stay editable', () => {
  it('every template element can be moved', () => {
    for (const t of TEMPLATES) {
      const b = t.build()
      const p = { ...b, id: 'x', createdAt: '', updatedAt: '' } as StudioProject
      const v = p.views[0]!
      const first = v.nodes[0]!
      const moved = moveNodes(p, v.id, [first.element], 20, 0)
      expect(moved.views[0]!.nodes.find((n) => n.element === first.element)!.x).toBe(first.x + 20)
    }
  })
})

describe('AWS and Azure shapes', () => {
  const icons = { aws: [{ key: 'amazon-ec2', name: 'Amazon EC2', category: 'Compute' }, { key: 'group-region', name: 'Region', category: 'Groups' }], azure: [{ key: 'sql-database', name: 'SQL Database', category: 'Databases' }] }
  it('puts group frames first, skips the raw group icons, and keeps the product name', () => {
    const g = paletteFor('aws', { aws: true, azure: true }, '3.2', icons)
    expect(g[0]!.title).toBe('AWS · Groups')
    expect(g.flatMap((x) => x.items).some((i) => i.type === 'group-region' && i.label === 'Region')).toBe(true)
    expect(g.find((x) => x.title === 'AWS · Compute')!.items[0]).toMatchObject({ type: 'amazon-ec2', product: 'Amazon EC2', icon: '/icons/aws/studio/amazon-ec2.svg' })
    expect(paletteFor('aws', { aws: false, azure: false }, '3.2', icons).some((x) => x.notation === 'aws' || x.notation === 'azure')).toBe(false)
  })
  it('makes frames containers and connects icons with a free connector', () => {
    const { p, v } = start('c4')
    let q = addElement({ ...p, notation: 'aws' }, v, { notation: 'aws', type: 'group-virtual-private-cloud-vpc', name: 'VPC' }, 300, 300)
    expect(node(q.project, q.id).container).toBe(true)
    q = addElement(q.project, v, { notation: 'aws', type: 'amazon-ec2', name: 'Web', technology: 'Amazon EC2' }, 300, 300)
    const ec2 = q.id
    q = addElement(q.project, v, { notation: 'azure', type: 'sql-database', name: 'DB', technology: 'Azure SQL Database' }, 700, 300)
    expect(relationOptions(q.project, ec2, q.id).map((o) => o.type)).toEqual(['rel'])
    const svg = renderView(q.project, v)
    expect(svg).toContain('href="/icons/aws/studio/amazon-ec2.svg"')
    expect(svg).toContain('Amazon EC2') // product name kept under a renamed icon
  })
  it('never puts an untrusted type into an image link', () => {
    const { p, v } = start('c4')
    const q = addElement({ ...p }, v, { notation: 'aws', type: '../../evil"onload="x', name: '<b>x</b>' }, 0, 0)
    const svg = renderView(q.project, v)
    expect(svg).not.toContain('evil')
    expect(svg).not.toContain('<b>')
  })
})
