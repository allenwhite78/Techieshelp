/** Small helpers so templates read like a description of the diagram. Positions are on a 20 px grid. */
import type { StudioElement, StudioNotation, StudioProject, StudioRelationship, ViewNode } from '../model'

export type TemplateMeta = {
  id: string
  notation: StudioNotation
  name: string
  description: string
  tags: string[]
  level: 'starter' | 'intermediate'
  /** Matching walkthrough, guide or reference page on the site. */
  learnMore?: { label: string; href: string }
}
export type StudioTemplate = TemplateMeta & { build: () => Omit<StudioProject, 'id' | 'createdAt' | 'updatedAt'> }

type ElSpec = Omit<StudioElement, 'notation' | 'id'> & { at: [x: number, y: number, w?: number, h?: number]; container?: boolean }
type RelSpec = [from: string, to: string, type?: string, name?: string, technology?: string]

function inside(nodes: ViewNode[], outer: string, inner: string): boolean {
  const a = nodes.find((n) => n.element === outer), b = nodes.find((n) => n.element === inner)
  return Boolean(a?.container && b && b.x >= a.x && b.y >= a.y && b.x + b.w <= a.x + a.w && b.y + b.h <= a.y + a.h)
}

/** Build a one-view project from element specs (keyed by id) and relationships. */
export function diagram(notation: StudioNotation, name: string, els: Record<string, ElSpec>, rels: RelSpec[], opts: { view?: string; defaultSize?: [number, number] } = {}) {
  const [dw, dh] = opts.defaultSize ?? (notation === 'c4' ? [220, 130] : notation === 'aws' || notation === 'azure' ? [120, 100] : [160, 70])
  const elements: StudioElement[] = []
  const nodes: ViewNode[] = []
  for (const [id, s] of Object.entries(els)) {
    const { at, container, ...rest } = s
    elements.push({ id, notation, ...rest })
    nodes.push({ element: id, x: at[0], y: at[1], w: at[2] ?? dw, h: at[3] ?? dh, ...(container ? { container: true } : {}) })
  }
  const relationships: StudioRelationship[] = rels.map(([from, to, type, rname, tech], i) => ({
    id: `r${i + 1}`, notation, type: type ?? (notation === 'archimate' ? 'serving' : 'rel'), source: from, target: to,
    ...(rname ? { name: rname } : {}), ...(tech ? { technology: tech } : {}),
  }))
  return {
    format: 'techieshelp-studio' as const, formatVersion: 1 as const, name, notation,
    ...(notation === 'archimate' ? { archimateVersion: '3.2' as const } : {}),
    elements, relationships,
    // Nesting shows the relationship, so a line from a container to something drawn inside it is left out of the view.
    views: [{ id: 'v1', name: opts.view ?? 'Main view', nodes, edges: relationships.filter((r) => !inside(nodes, r.source, r.target)).map((r) => ({ relationship: r.id })) }],
  }
}
