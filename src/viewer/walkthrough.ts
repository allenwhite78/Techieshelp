/**
 * Explore mode on the walkthrough SVG: graph from a scene at a step, and the attribute changes that dim
 * everything outside the lit set. Runs after the frame's own changes, so it never fights the animation.
 */
import { ID, type Ops, type Theme } from '@/walkthroughs/render'
import type { Frame } from '@/walkthroughs/state'
import type { Scene } from '@/walkthroughs/types'
import { buildGraph, type Graph, type Lit } from './graph'

/** The scene's graph, limited to what's visible once step `visible` has finished. */
export function sceneGraph(scene: Scene, visible: Record<string, boolean>): Graph {
  return buildGraph(
    scene.nodes.filter((n) => visible[n.id] !== false && !n.container).map((n) => ({ id: n.id, label: n.label, kind: n.kind })),
    scene.edges.filter((e) => visible[e.id] !== false).map((e) => ({ id: e.id, from: e.from, to: e.to, kind: e.kind, label: e.text })),
  )
}

const DIM_NODE = 0.14
const DIM_EDGE = 0.08
const DIM_GROUP = 0.4

/** Add explore changes to a frame's ops. With `lit` null it only clears the animated-path class. */
export function exploreOps(ops: Ops, scene: Scene, f: Frame, lit: Lit | null, th: Theme, uid: string, start?: string) {
  const set = (id: string, k: string, v: string) => { (ops[id] ??= {})[k] = v }
  const op = (n: number) => String(Math.round(n * 1000) / 1000)
  for (const e of scene.edges) set(ID.glow(uid, e.id), 'class', lit?.edges.has(e.id) ? 'vx-flow' : '')
  if (!lit) return
  for (const gr of scene.groups ?? []) set(ID.group(uid, gr.id), 'opacity', op((f.opacity[gr.id] ?? 1) * DIM_GROUP))
  for (const n of scene.nodes) {
    if (n.container) continue
    const base = f.opacity[n.id] ?? 1
    if (lit.nodes.has(n.id)) {
      if (base > 0) {
        set(ID.hl(uid, n.id), 'opacity', '1')
        set(ID.hl(uid, n.id), 'stroke', n.id === start ? th.accents.amber : th.accents.cyan)
      }
    } else set(ID.node(uid, n.id), 'opacity', op(base * DIM_NODE))
  }
  for (const e of scene.edges) {
    const base = f.opacity[e.id] ?? 1
    if (lit.edges.has(e.id)) {
      if (base > 0) {
        set(ID.glow(uid, e.id), 'opacity', '0.55')
        set(ID.glow(uid, e.id), 'stroke', th.accents.cyan)
      }
    } else {
      set(ID.edge(uid, e.id), 'opacity', op(base * DIM_EDGE))
      if (e.text) set(ID.text(uid, e.id), 'opacity', op(base * DIM_EDGE))
    }
  }
  // Packets, badges and labels belong to the story, not the exploration: hide them while exploring.
  for (const [id, attrs] of Object.entries(ops)) if (/(pk|bd|lb)-/.test(id.slice(uid.length, uid.length + 3)) && attrs.opacity) attrs.opacity = '0'
}
