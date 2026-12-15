/**
 * Sample projects: complete, multi-view models that other pages open in Diagram Studio (master roadmap, D4).
 * They are not in the new-project picker; a page links to `/studio#template=<id>`.
 *
 * "Architecture governance framework (Contoso Retail)" is built from the figures of the article
 * "How to build an architecture governance framework" (src/articles/figures/governance.ts), so the article and the
 * model never drift apart. Fictional organisation only. ArchiMate 4 element names, so the project is version 4.
 */
import {
  figContosoMotivation, figContosoProcess, figContosoRollout, figContosoTraceability, figGovernanceBuildingBlocks, figGovernanceNesting,
} from '../../articles/figures/governance'
import type { Scene } from '../../walkthroughs/types'
import type { StudioElement, StudioRelationship, StudioView, ViewNode } from '../model'
import type { StudioTemplate } from './build'

/** The article's ArchiMate figures, in the order the article tells the story. The review-tiers flowchart isn't ArchiMate, so it stays out. */
export const GOVERNANCE_FIGURES: { scene: Scene; view: string; /** New positions where Studio's straight lines would cross a box that the figure's routed line goes round. */ move?: Record<string, [number, number]> }[] = [
  // Decisions and Principles swap places, so “applies to” runs straight across instead of through Compliance evidence.
  { scene: figGovernanceNesting, view: 'How governance nests', move: { decision: [380, 210], principles: [140, 340] } },
  { scene: figGovernanceBuildingBlocks, view: 'Building blocks' },
  { scene: figContosoMotivation, view: 'Motivation' },
  { scene: figContosoProcess, view: 'Review process' },
  { scene: figContosoTraceability, view: 'Decision traceability' },
  { scene: figContosoRollout, view: '90-day rollout' },
]

const archimateKey = (kind: string) => (kind.startsWith('archimate:') ? kind.slice('archimate:'.length) : undefined)

/** One figure as one view. Zones become Grouping elements drawn as containers; ids are prefixed so views never share an element by accident. */
export function sceneToView(scene: Scene, viewName: string, prefix: string, move: Record<string, [number, number]> = {}) {
  const elements: StudioElement[] = []
  const relationships: StudioRelationship[] = []
  const nodes: ViewNode[] = []
  const id = (local: string) => `${prefix}-${local}`
  for (const g of scene.groups ?? []) {
    elements.push({ id: id(g.id), notation: 'archimate', type: 'grouping', name: g.label })
    nodes.push({ element: id(g.id), x: g.x, y: g.y, w: g.w, h: g.h, container: true })
  }
  for (const n of scene.nodes) {
    const type = archimateKey(n.kind)
    if (!type) throw new Error(`${scene.slug}: ${n.id} is not an ArchiMate element (${n.kind})`)
    elements.push({ id: id(n.id), notation: 'archimate', type, name: n.label })
    const [x, y] = move[n.id] ?? [n.x, n.y]
    nodes.push({ element: id(n.id), x, y, w: n.w ?? 200, h: n.h ?? 70 })
  }
  const edges: StudioView['edges'] = []
  for (const e of scene.edges) {
    const type = archimateKey(e.kind)
    if (!type) throw new Error(`${scene.slug}: ${e.id} is not an ArchiMate relationship (${e.kind})`)
    relationships.push({ id: id(e.id), notation: 'archimate', type, source: id(e.from), target: id(e.to), ...(e.text ? { name: e.text } : {}) })
    // Studio draws straight lines between boxes, so the figure's bend points aren't carried over.
    edges.push({ relationship: id(e.id) })
  }
  const view: StudioView = { id: `v-${prefix}`, name: viewName, nodes, edges }
  return { elements, relationships, view }
}

export const SAMPLES: StudioTemplate[] = [
  {
    id: 'sample-governance-contoso-retail',
    notation: 'archimate',
    name: 'Architecture governance framework (Contoso Retail)',
    description: 'The ArchiMate model behind the architecture governance article: how governance nests, its building blocks, and Contoso Retail’s motivation, review process, decision traceability and 90-day rollout, one view each.',
    tags: ['sample', 'governance', 'togaf', 'archimate 4'],
    level: 'intermediate',
    learnMore: { label: 'How to build an architecture governance framework', href: '/articles/architecture-governance-framework' },
    build: () => {
      const parts = GOVERNANCE_FIGURES.map((f, i) => sceneToView(f.scene, f.view, `g${i + 1}`, f.move))
      return {
        format: 'techieshelp-studio' as const, formatVersion: 1 as const,
        name: 'Architecture governance framework (Contoso Retail)', notation: 'archimate' as const, archimateVersion: '4' as const,
        elements: parts.flatMap((p) => p.elements), relationships: parts.flatMap((p) => p.relationships), views: parts.map((p) => p.view),
      }
    },
  },
]
