/**
 * Comparison mode (handoff part 2 §2.1): "the same thing, four clouds". Each pane is written like a small scene in
 * its own coordinates; `comparisonScene()` lays the panes out in a 2×2 grid on one canvas, prefixes every id with
 * the pane (aws-vpc) and merges each step's actions. The result is an ordinary Scene, so the player, exports,
 * thumbnails, legend, tooltips and validator all work unchanged; the `comparison` block adds pane tabs, focus,
 * per-cloud caption lines and the Differences toggle.
 */
import type { Action, CloudId, Edge, Group, Node, Scene, WalkthroughCategory } from './types'
import { CLOUD_LABELS } from './types'

export const PANE_W = 600
export const PANE_H = 380
const GAP = 24
/** Space at the top of each pane for its cloud label. */
const HEAD = 34

export type PaneDef = {
  /** `vendor`: the official-icon kind used instead when the comparison's iconStyle is 'vendor' (AWS and Azure panes only). */
  nodes: (Node & { diff?: boolean; vendor?: Node['kind'] })[]
  edges: Edge[]
  groups?: Group[]
}
export type ComparisonStep = {
  id: string
  title: string
  /** The shared caption, under the usual limit. */
  caption: string
  /** One short line per cloud. */
  lines: Partial<Record<CloudId, string>>
  /** Actions per pane, with ids local to that pane. */
  actions: Partial<Record<CloudId, Action[]>>
  duration?: number
}
export type ComparisonDef = {
  slug: string
  title: string
  summary: string
  category: WalkthroughCategory
  panes: Partial<Record<CloudId, PaneDef>>
  steps: ComparisonStep[]
  transcript?: string
  related: Scene['related']
  iconStyle?: 'archimate' | 'vendor'
}

const ORDER: CloudId[] = ['aws', 'azure', 'gcp', 'oci']

function prefixAction(a: Action, p: (id: string) => string): Action {
  const list = (x: string | string[]) => (Array.isArray(x) ? x.map(p) : p(x))
  switch (a.do) {
    case 'show': case 'hide': case 'highlight': return { ...a, target: list(a.target) } as Action
    case 'draw': case 'packet': case 'label': return { ...a, edge: p(a.edge) } as Action
    case 'dim': return { ...a, except: a.except.map(p) }
    case 'badge': case 'move': case 'morph': return { ...a, target: p(a.target) } as Action
    case 'camera': return { ...a, focus: a.focus === 'all' ? 'all' : a.focus.map(p) }
  }
}

export function comparisonScene(def: ComparisonDef): Scene {
  const clouds = ORDER.filter((c) => def.panes[c])
  if (clouds.length < 2 || clouds.length > 4) throw new Error(`${def.slug}: a comparison needs 2 to 4 panes`)
  const cols = 2
  const rows = Math.ceil(clouds.length / cols)
  const nodes: Node[] = []
  const edges: Edge[] = []
  const groups: Group[] = []
  const panes: NonNullable<Scene['comparison']>['panes'] = []
  const differences: string[] = []
  clouds.forEach((c, i) => {
    const ox = (i % cols) * (PANE_W + GAP)
    const oy = Math.floor(i / cols) * (PANE_H + GAP)
    const p = (id: string) => `${c}-${id}`
    const pane = def.panes[c]!
    panes.push({ id: c, label: CLOUD_LABELS[c], x: ox, y: oy, w: PANE_W, h: PANE_H })
    groups.push({ id: p('pane'), kind: 'zone', label: CLOUD_LABELS[c], x: ox, y: oy, w: PANE_W, h: PANE_H })
    for (const g of pane.groups ?? []) groups.push({ ...g, id: p(g.id), x: g.x + ox, y: g.y + oy + HEAD })
    const vendorIcons = def.iconStyle === 'vendor' && (c === 'aws' || c === 'azure')
    for (const { diff, vendor, ...n } of pane.nodes) {
      nodes.push({ ...n, kind: vendorIcons && vendor ? vendor : n.kind, id: p(n.id), x: n.x + ox, y: n.y + oy + HEAD })
      if (diff) differences.push(p(n.id))
    }
    for (const e of pane.edges) edges.push({ ...e, id: p(e.id), from: p(e.from), to: p(e.to), route: Array.isArray(e.route) ? e.route.map(([x, y]) => [x + ox, y + oy + HEAD] as [number, number]) : e.route, y: e.y === undefined ? undefined : e.y + oy + HEAD })
  })
  return {
    slug: def.slug,
    title: def.title,
    summary: def.summary,
    category: def.category,
    notation: 'archimate',
    canvas: { w: cols * PANE_W + GAP, h: rows * PANE_H + (rows - 1) * GAP },
    nodes,
    edges,
    groups,
    steps: def.steps.map((s) => ({
      id: s.id,
      title: s.title,
      caption: s.caption,
      duration: s.duration,
      actions: clouds.flatMap((c) => (s.actions[c] ?? []).map((a) => prefixAction(a, (id) => `${c}-${id}`))),
    })),
    transcript: def.transcript,
    related: def.related,
    comparison: {
      panes,
      lines: Object.fromEntries(def.steps.map((s) => [s.id, s.lines])),
      differences,
      iconStyle: def.iconStyle ?? 'archimate',
    },
  }
}

/** Check what the shared validator can't: every step has a line for every pane, and lines stay short. */
export function comparisonIssues(s: Scene): string[] {
  const c = s.comparison
  if (!c) return []
  const out: string[] = []
  for (const st of s.steps) {
    const lines = c.lines[st.id] ?? {}
    for (const p of c.panes) {
      const line = lines[p.id]
      if (!line) out.push(`step ${st.id}: no line for ${p.label}`)
      else if (line.length > 140) out.push(`step ${st.id}: ${p.label} line is ${line.length} characters (max 140)`)
    }
  }
  return out
}
