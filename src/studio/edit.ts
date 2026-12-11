/**
 * Diagram Studio editing operations (Diagram Studio handoff §2; D3). Pure functions: each takes a project and
 * returns a new one, so the canvas, keyboard and properties panel all share them and undo is a simple stack.
 * ArchiMate connections are checked with the shared notation module; C4 and mixed connections are free,
 * with a label (decision-studio-multi-notation.md, "Connector validity per notation").
 */
import { allowedRelations, ELEMENT, RELATION, type ArchiVersion } from '../notation/archimate'
import { isCloudGroup } from './cloud'
import { newId, type StudioElement, type StudioNotation, type StudioProject, type StudioRelationship, type StudioView, type ViewNode } from './model'

export const GRID = 10
export const snap = (v: number, g = GRID) => Math.round(v / g) * g
export const MIN_W = 40
export const MIN_H = 30

/** Shapes drawn as a frame around other shapes. */
export const CONTAINER_TYPES = new Set(['boundary', 'deployment-node', 'grouping'])

export const isContainerType = (notation: StudioNotation, type: string) => CONTAINER_TYPES.has(type) || isCloudGroup(notation, type)

export function defaultSize(notation: StudioNotation, type: string): [number, number] {
  if (isContainerType(notation, type)) return [420, 260]
  if (notation === 'aws' || notation === 'azure') return [120, 100]
  if (notation === 'c4') return type === 'person' ? [180, 150] : [220, 130]
  return [160, 70]
}

export const archVersion = (p: StudioProject): ArchiVersion => p.archimateVersion ?? '3.2'

const view = (p: StudioProject, viewId: string) => p.views.find((v) => v.id === viewId)
const withView = (p: StudioProject, viewId: string, change: (v: StudioView) => StudioView): StudioProject =>
  ({ ...p, views: p.views.map((v) => (v.id === viewId ? change(v) : v)) })

export type NewElement = { notation: StudioNotation; type: string; name?: string; technology?: string }

/** Default names read like the shape, so a new box is never blank. */
export function defaultName(notation: StudioNotation, type: string, p: StudioProject): string {
  const base = notation === 'archimate' ? ELEMENT[type]?.label ?? 'Element' : C4_NAMES[type] ?? 'Element'
  const n = p.elements.filter((e) => e.notation === notation && e.type === type).length + 1
  return `${base} ${n}`
}
export const C4_NAMES: Record<string, string> = {
  person: 'Person', 'software-system': 'Software system', 'external-system': 'External system', container: 'Container',
  database: 'Database', component: 'Component', boundary: 'Boundary', 'deployment-node': 'Deployment node',
}

/** Add a new element to the model and place it on a view, centred on (x, y) and snapped to the grid. */
export function addElement(p: StudioProject, viewId: string, spec: NewElement, x: number, y: number): { project: StudioProject; id: string } {
  const id = newId('e')
  const [w, h] = defaultSize(spec.notation, spec.type)
  const el: StudioElement = { id, notation: spec.notation, type: spec.type, name: spec.name ?? defaultName(spec.notation, spec.type, p), ...(spec.technology ? { technology: spec.technology } : {}) }
  const node: ViewNode = { element: id, x: snap(x - w / 2), y: snap(y - h / 2), w, h, ...(isContainerType(spec.notation, spec.type) ? { container: true } : {}) }
  const project = withView({ ...p, elements: [...p.elements, el] }, viewId, (v) => ({ ...v, nodes: [...v.nodes, node] }))
  return { project, id }
}

/** Put an element that's already in the model onto a view (no-op if it's there already). */
export function addToView(p: StudioProject, viewId: string, elementId: string, x: number, y: number): StudioProject {
  const e = p.elements.find((x) => x.id === elementId)
  const v = view(p, viewId)
  if (!e || !v || v.nodes.some((n) => n.element === elementId)) return p
  const [w, h] = defaultSize(e.notation, e.type)
  const onView = new Set([...v.nodes.map((n) => n.element), elementId])
  return withView(p, viewId, (vv) => ({
    ...vv,
    nodes: [...vv.nodes, { element: elementId, x: snap(x - w / 2), y: snap(y - h / 2), w, h, ...(isContainerType(e.notation, e.type) ? { container: true } : {}) }],
    // Bring along relationships to elements already shown.
    edges: [...vv.edges, ...p.relationships.filter((r) => (r.source === elementId || r.target === elementId) && onView.has(r.source) && onView.has(r.target) && !vv.edges.some((x) => x.relationship === r.id)).map((r) => ({ relationship: r.id }))],
  }))
}

const contains = (a: ViewNode, b: ViewNode) => b.x >= a.x && b.y >= a.y && b.x + b.w <= a.x + a.w && b.y + b.h <= a.y + a.h

/** Elements a move takes with it: the selection, plus anything inside a selected container. */
export function moveSet(v: StudioView, ids: string[]): Set<string> {
  const out = new Set(ids)
  for (const id of ids) {
    const c = v.nodes.find((n) => n.element === id)
    if (c?.container) for (const n of v.nodes) if (n !== c && contains(c, n)) out.add(n.element)
  }
  return out
}

/** Move nodes by (dx, dy). With snapping, the first selected node lands on the grid and the rest keep their offsets. */
export function moveNodes(p: StudioProject, viewId: string, ids: string[], dx: number, dy: number, snapToGrid = true): StudioProject {
  const v = view(p, viewId)
  if (!v || !ids.length) return p
  const lead = v.nodes.find((n) => n.element === ids[0])
  if (!lead) return p
  const sx = snapToGrid ? snap(lead.x + dx) - lead.x : Math.round(dx)
  const sy = snapToGrid ? snap(lead.y + dy) - lead.y : Math.round(dy)
  if (!sx && !sy) return p
  const set = moveSet(v, ids)
  return withView(p, viewId, (vv) => ({ ...vv, nodes: vv.nodes.map((n) => (set.has(n.element) ? { ...n, x: n.x + sx, y: n.y + sy } : n)) }))
}

export function resizeNode(p: StudioProject, viewId: string, id: string, w: number, h: number, snapToGrid = true): StudioProject {
  const fit = (n: number, min: number) => Math.max(min, snapToGrid ? snap(n) : Math.round(n))
  return withView(p, viewId, (v) => ({ ...v, nodes: v.nodes.map((n) => (n.element === id ? { ...n, w: fit(w, MIN_W), h: fit(h, MIN_H) } : n)) }))
}

export type RelationOption = { type: string; label: string; note?: string }

/**
 * The connections offered between two elements. ArchiMate to ArchiMate: only relationships valid in the
 * project's ArchiMate version, most likely first. Anything else (C4, cloud icons, mixed): one labelled connector.
 */
export function relationOptions(p: StudioProject, sourceId: string, targetId: string): RelationOption[] {
  const a = p.elements.find((e) => e.id === sourceId), b = p.elements.find((e) => e.id === targetId)
  if (!a || !b || a.id === b.id) return []
  if (a.notation === 'archimate' && b.notation === 'archimate') {
    return allowedRelations(archVersion(p), a.type, b.type).map((k) => ({ type: k, label: RELATION[k]?.label ?? k, note: RELATION[k]?.note }))
  }
  return [{ type: 'rel', label: a.notation === 'c4' || b.notation === 'c4' ? 'Relationship (uses)' : 'Connector' }]
}

/** Connect two elements and show the line on the view. Refuses a relationship the notation doesn't allow. */
export function connect(p: StudioProject, viewId: string, sourceId: string, targetId: string, type: string, name?: string): { project: StudioProject; id?: string; error?: string } {
  const options = relationOptions(p, sourceId, targetId)
  if (!options.some((o) => o.type === type)) return { project: p, error: options.length ? 'That relationship isn’t allowed between these two elements.' : 'Pick two different elements.' }
  const a = p.elements.find((e) => e.id === sourceId)!, b = p.elements.find((e) => e.id === targetId)!
  const id = newId('r')
  const rel: StudioRelationship = { id, notation: a.notation === 'archimate' && b.notation === 'archimate' ? 'archimate' : a.notation === 'archimate' ? b.notation : a.notation, type, source: sourceId, target: targetId, ...(name ? { name } : {}) }
  const project = withView({ ...p, relationships: [...p.relationships, rel] }, viewId, (v) => ({ ...v, edges: [...v.edges, { relationship: id }] }))
  return { project, id }
}

/** Take elements and/or relationships off one view; the model keeps them. */
export function removeFromView(p: StudioProject, viewId: string, ids: string[]): StudioProject {
  const gone = new Set(ids)
  return withView(p, viewId, (v) => ({
    ...v,
    nodes: v.nodes.filter((n) => !gone.has(n.element)),
    edges: v.edges.filter((e) => {
      if (gone.has(e.relationship)) return false
      const r = p.relationships.find((x) => x.id === e.relationship)
      return !r || (!gone.has(r.source) && !gone.has(r.target))
    }),
  }))
}

/** Delete elements and/or relationships from the whole project, with every relationship that used them. */
export function removeFromModel(p: StudioProject, ids: string[]): StudioProject {
  const gone = new Set(ids)
  const rels = p.relationships.filter((r) => !gone.has(r.id) && !gone.has(r.source) && !gone.has(r.target))
  const keep = new Set(rels.map((r) => r.id))
  return {
    ...p,
    elements: p.elements.filter((e) => !gone.has(e.id)),
    relationships: rels,
    views: p.views.map((v) => ({ ...v, nodes: v.nodes.filter((n) => !gone.has(n.element)), edges: v.edges.filter((e) => keep.has(e.relationship)) })),
  }
}

export function updateElement(p: StudioProject, id: string, change: Partial<Omit<StudioElement, 'id' | 'notation'>>): StudioProject {
  return { ...p, elements: p.elements.map((e) => (e.id === id ? { ...e, ...change } : e)) }
}
export function updateRelationship(p: StudioProject, id: string, change: Partial<Pick<StudioRelationship, 'name' | 'technology'>>): StudioProject {
  return { ...p, relationships: p.relationships.map((r) => (r.id === id ? { ...r, ...change } : r)) }
}

export function addView(p: StudioProject, name?: string): { project: StudioProject; id: string } {
  const id = newId('v')
  return { project: { ...p, views: [...p.views, { id, name: name ?? `View ${p.views.length + 1}`, nodes: [], edges: [] }] }, id }
}
export const renameView = (p: StudioProject, viewId: string, name: string): StudioProject => withView(p, viewId, (v) => ({ ...v, name: name.slice(0, 200) }))
/** A project always keeps at least one view. */
export const deleteView = (p: StudioProject, viewId: string): StudioProject => (p.views.length > 1 ? { ...p, views: p.views.filter((v) => v.id !== viewId) } : p)

// ---------- Undo and redo ----------

export const HISTORY_LIMIT = 150
export type History = { past: StudioProject[]; future: StudioProject[] }
export const emptyHistory = (): History => ({ past: [], future: [] })
/** Record the state before a change. */
export const record = (h: History, before: StudioProject): History => ({ past: [...h.past, before].slice(-HISTORY_LIMIT), future: [] })
export function undo(h: History, current: StudioProject): { history: History; project?: StudioProject } {
  const prev = h.past[h.past.length - 1]
  if (!prev) return { history: h }
  return { history: { past: h.past.slice(0, -1), future: [current, ...h.future] }, project: prev }
}
export function redo(h: History, current: StudioProject): { history: History; project?: StudioProject } {
  const next = h.future[0]
  if (!next) return { history: h }
  return { history: { past: [...h.past, current], future: h.future.slice(1) }, project: next }
}
