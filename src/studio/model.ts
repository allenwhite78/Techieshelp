/**
 * Diagram Studio project model (Diagram Studio handoff §1; D2). One model, many views:
 * elements and relationships exist once in the model; each view places a subset of them.
 * Notation-agnostic, so ArchiMate, C4 and (from D3) AWS and Azure icons can be mixed in one project.
 * Projects live in the visitor's browser only (store.ts); nothing here talks to a server.
 */

export type StudioNotation = 'archimate' | 'c4' | 'aws' | 'azure'
export const STUDIO_NOTATIONS: StudioNotation[] = ['aws', 'azure', 'c4', 'archimate']
export const NOTATION_LABELS: Record<StudioNotation, string> = { aws: 'AWS', azure: 'Azure', c4: 'C4 model', archimate: 'ArchiMate' }

export type StudioElement = {
  id: string
  notation: StudioNotation
  /** ArchiMate element key, C4 shape, or vendor icon key. */
  type: string
  name: string
  /** C4 technology, or a subtitle under the name. */
  technology?: string
  description?: string
  documentation?: string
  props?: Record<string, string>
}

export type StudioRelationship = {
  id: string
  notation: StudioNotation
  /** ArchiMate relationship key, or 'rel' for C4 and cloud diagrams. */
  type: string
  source: string
  target: string
  name?: string
  technology?: string
}

export type ViewNode = { element: string; x: number; y: number; w: number; h: number; /** Drawn as a container around the nodes inside it. */ container?: boolean }
export type ViewEdge = { relationship: string; /** Optional bend points. */ points?: [number, number][] }
export type StudioView = { id: string; name: string; nodes: ViewNode[]; edges: ViewEdge[] }

export type StudioProject = {
  format: 'techieshelp-studio'
  formatVersion: 1
  id: string
  name: string
  /** The notation chosen when the project was created (the picker's tab); elements can still mix. */
  notation: StudioNotation
  archimateVersion?: '3.2' | '4'
  createdAt: string
  updatedAt: string
  /** The template it started from, if any. */
  template?: string
  elements: StudioElement[]
  relationships: StudioRelationship[]
  views: StudioView[]
}

export const newId = (prefix = 'id') => `${prefix}-${Math.random().toString(36).slice(2, 10)}`

export function blankProject(notation: StudioNotation, name = 'Untitled diagram', now = new Date()): StudioProject {
  const iso = now.toISOString()
  return {
    format: 'techieshelp-studio', formatVersion: 1, id: newId('p'), name, notation,
    ...(notation === 'archimate' ? { archimateVersion: '3.2' as const } : {}),
    createdAt: iso, updatedAt: iso, elements: [], relationships: [], views: [{ id: newId('v'), name: 'Main view', nodes: [], edges: [] }],
  }
}

/** A deep copy with a new id and name (Duplicate, or "Open a copy"). */
export function copyProject(p: StudioProject, name = `${p.name} (copy)`, now = new Date()): StudioProject {
  return { ...structuredClone(p), id: newId('p'), name, createdAt: now.toISOString(), updatedAt: now.toISOString() }
}

/** Where an element is used: the views it appears in (model browser “where used”). */
export const whereUsed = (p: StudioProject, elementId: string) => p.views.filter((v) => v.nodes.some((n) => n.element === elementId))

/** Elements no view shows (model browser “orphans”). */
export const orphans = (p: StudioProject) => p.elements.filter((e) => !p.views.some((v) => v.nodes.some((n) => n.element === e.id)))

// ---------- Project files: defensive import ----------

const MAX_FILE = 5 * 1024 * 1024
const MAX_ITEMS = 5000
const str = (v: unknown, max = 500) => (typeof v === 'string' ? v.slice(0, max) : undefined)
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(-1e6, Math.min(1e6, v)) : 0)
const isNotation = (v: unknown): v is StudioNotation => typeof v === 'string' && (STUDIO_NOTATIONS as string[]).includes(v)

/**
 * Read a project file (`.thdiagram.json`). Everything is copied field by field with types and sizes checked,
 * so a hostile file can't smuggle anything into the app; text is always rendered as text.
 */
export function parseProjectFile(text: string, now = new Date()): { project?: StudioProject; error?: string } {
  if (text.length > MAX_FILE) return { error: 'That file is larger than 5 MB.' }
  let raw: unknown
  try { raw = JSON.parse(text) } catch { return { error: 'That isn’t a Techies Help project file (not valid JSON).' } }
  const o = raw as Record<string, unknown>
  if (!o || o.format !== 'techieshelp-studio') return { error: 'That isn’t a Techies Help project file.' }
  if (o.formatVersion !== 1) return { error: 'That project was saved by a newer version of Diagram Studio.' }
  const arr = (v: unknown) => (Array.isArray(v) ? v.slice(0, MAX_ITEMS) : [])
  const elements: StudioElement[] = arr(o.elements).flatMap((e: Record<string, unknown>) =>
    e && str(e.id, 80) && isNotation(e.notation) && str(e.type, 80)
      ? [{ id: str(e.id, 80)!, notation: e.notation, type: str(e.type, 80)!, name: str(e.name, 200) ?? '', technology: str(e.technology, 120), description: str(e.description, 1000), documentation: str(e.documentation, 20000) }]
      : [])
  const ids = new Set(elements.map((e) => e.id))
  const relationships: StudioRelationship[] = arr(o.relationships).flatMap((r: Record<string, unknown>) =>
    r && str(r.id, 80) && isNotation(r.notation) && str(r.type, 40) && ids.has(str(r.source, 80) ?? '') && ids.has(str(r.target, 80) ?? '')
      ? [{ id: str(r.id, 80)!, notation: r.notation, type: str(r.type, 40)!, source: str(r.source, 80)!, target: str(r.target, 80)!, name: str(r.name, 200), technology: str(r.technology, 120) }]
      : [])
  const relIds = new Set(relationships.map((r) => r.id))
  const views: StudioView[] = arr(o.views).flatMap((v: Record<string, unknown>) =>
    v && str(v.id, 80)
      ? [{
          id: str(v.id, 80)!, name: str(v.name, 200) ?? 'View',
          nodes: arr(v.nodes).flatMap((n: Record<string, unknown>) => (n && ids.has(str(n.element, 80) ?? '') ? [{ element: str(n.element, 80)!, x: num(n.x), y: num(n.y), w: Math.max(20, num(n.w)), h: Math.max(20, num(n.h)), container: n.container === true }] : [])),
          edges: arr(v.edges).flatMap((e: Record<string, unknown>) => (e && relIds.has(str(e.relationship, 80) ?? '') ? [{ relationship: str(e.relationship, 80)! }] : [])),
        }]
      : [])
  const notation = isNotation(o.notation) ? o.notation : 'c4'
  return {
    project: {
      format: 'techieshelp-studio', formatVersion: 1, id: newId('p'), name: str(o.name, 200) || 'Imported diagram', notation,
      ...(o.archimateVersion === '4' || o.archimateVersion === '3.2' ? { archimateVersion: o.archimateVersion } : {}),
      createdAt: now.toISOString(), updatedAt: now.toISOString(), template: str(o.template, 80),
      elements, relationships, views: views.length ? views : [{ id: newId('v'), name: 'Main view', nodes: [], edges: [] }],
    },
  }
}

export const projectFileName = (p: StudioProject) => `${(p.name || 'diagram').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'diagram'}.thdiagram.json`
