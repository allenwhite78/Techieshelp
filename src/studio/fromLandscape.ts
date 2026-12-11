/**
 * Diagram Generator → Diagram Studio (decision-studio-landing.md §4). Turns a generated landscape into a Studio
 * project with the same elements, relationships and positions, so it can be refined by hand. Uses the generator's
 * own layout and relationship plan (src/apps/Archi.*); nothing is copied or re-implemented here.
 *
 * ArchiMate when it's switched on in the designer; otherwise the C4 reading of the same landscape
 * (Person = Business Actor, Container = Application Component, Component = Application Function,
 * Deployment node = Node or Device), as the generator's own C4 export does.
 */
import { c4Model } from '../apps/Archi.export'
import type { Layout } from '../apps/Archi.layout'
import { relAllowed } from '../notation/archimate'
import type { Landscape } from '../apps/Archi.model'
import type { Plan } from '../apps/Archi.svg'
import { blankProject, newId, type StudioElement, type StudioProject, type StudioRelationship, type ViewNode } from './model'

const r1 = (n: number) => Math.round(n)

export function landscapeToStudio(m: Landscape, L: Layout, P: Plan, opts: { notation: 'archimate' | 'c4'; now?: Date }): StudioProject {
  const name = m.diagram.title?.trim() || 'Generated landscape'
  const base = blankProject(opts.notation, name, opts.now)
  const ids = new Map<string, string>()
  const idOf = (boxId: string) => { let v = ids.get(boxId); if (!v) { v = newId('e'); ids.set(boxId, v) } return v }
  const elements: StudioElement[] = []
  const nodes: ViewNode[] = []
  const relationships: StudioRelationship[] = []
  const boxes = L.boxes

  if (opts.notation === 'archimate') {
    for (const b of boxes) {
      const container = b.kind === 'band' || b.kind === 'group' || b.kind === 'techframe' || (b.kind === 'component' && boxes.some((x) => x.parent === b.id))
      const type = b.kind === 'band' || b.kind === 'group' ? 'grouping' : b.el
      const id = idOf(b.id)
      elements.push({ id, notation: 'archimate', type, name: b.kind === 'band' ? `${b.name} layer` : b.name })
      nodes.push({ element: id, x: r1(b.x), y: r1(b.y), w: r1(b.w), h: r1(b.h), ...(container ? { container: true } : {}) })
    }
    const typeOf = new Map(elements.map((e) => [e.id, e.type]))
    for (const r of P.rels) {
      const from = ids.get(r.from), to = ids.get(r.to)
      if (!from || !to || from === to) continue
      // The generator checked these already; keep only what the notation module also allows, as Studio would.
      const type = relAllowed('3.2', r.key, typeOf.get(from)!, typeOf.get(to)!) ? r.key : 'association'
      relationships.push({ id: newId('r'), notation: 'archimate', type, source: from, target: to, ...(r.label ? { name: r.label } : {}) })
    }
  } else {
    const c4 = c4Model(m, P)
    const box = new Map(boxes.map((b) => [b.id, b]))
    const place = (boxId: string, type: string, name: string, extra: Partial<StudioElement> = {}, container = false) => {
      const b = box.get(boxId)
      if (!b) return
      const id = idOf(boxId)
      elements.push({ id, notation: 'c4', type, name, ...extra })
      nodes.push({ element: id, x: r1(b.x), y: r1(b.y), w: r1(Math.max(b.w, 160)), h: r1(Math.max(b.h, 90)), ...(container ? { container: true } : {}) })
    }
    for (const p of c4.people) place(p.id, 'person', p.name, p.descr ? { description: p.descr } : {})
    for (const g of c4.groups) {
      place(`_group_${g.id}`, 'boundary', g.name, {}, true)
      for (const it of g.items) place(it.id, it.db ? 'database' : 'container', it.name, { ...(it.tech ? { technology: it.tech } : {}), ...(it.descr ? { description: it.descr } : {}) })
    }
    for (const t of c4.tech) place(t.id, 'deployment-node', t.name, { technology: t.tech }, true)
    for (const r of c4.rels) {
      const from = ids.get(r.from), to = ids.get(r.to)
      if (from && to && from !== to) relationships.push({ id: newId('r'), notation: 'c4', type: 'rel', source: from, target: to, ...(r.label ? { name: r.label } : {}) })
    }
  }

  // Nesting already shows a container holding its contents, so those lines aren't drawn on the view.
  const at = new Map(nodes.map((n) => [n.element, n]))
  const inside = (outer: string, inner: string) => {
    const a = at.get(outer), b = at.get(inner)
    return Boolean(a?.container && b && b.x >= a.x && b.y >= a.y && b.x + b.w <= a.x + a.w && b.y + b.h <= a.y + a.h)
  }
  const view = { ...base.views[0]!, name: opts.notation === 'archimate' ? 'Landscape' : 'Containers', nodes, edges: relationships.filter((r) => !inside(r.source, r.target) && !inside(r.target, r.source)).map((r) => ({ relationship: r.id })) }
  return { ...base, template: 'diagram-generator', elements, relationships, views: [view] }
}
