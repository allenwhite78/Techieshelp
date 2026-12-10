/**
 * Links guide steps to the "What you'll build" scene. Pure, so it's tested and safe on the server.
 */
import { stateAfter, timeline } from '../walkthroughs/state'
import type { Scene } from '../walkthroughs/types'
import { fill } from './template'
import type { GuideStep, Variable } from './types'

/**
 * For each guide step, the scene step whose finished state shows it: the earliest scene step after which
 * every focus node is visible. Steps without focus keep the previous step's view (the first starts at 0).
 */
export function sceneSteps(scene: Scene, steps: Pick<GuideStep, 'diagramFocus'>[]): number[] {
  const known = new Set([...scene.nodes.map((n) => n.id), ...(scene.groups ?? []).map((g) => g.id), ...scene.edges.map((e) => e.id)])
  const states = scene.steps.map((_, i) => stateAfter(scene, i))
  let prev = 0
  return steps.map((s) => {
    const focus = (s.diagramFocus ?? []).filter((id) => known.has(id))
    if (!focus.length) return prev
    const i = states.findIndex((st) => focus.every((id) => st.visible[id]))
    prev = i === -1 ? scene.steps.length - 1 : i
    return prev
  })
}

/** Focus ids a guide uses that the scene doesn't have (reported by the seed check). */
export const unknownFocus = (scene: Scene, steps: Pick<GuideStep, 'diagramFocus' | 'key'>[]) => {
  const known = new Set([...scene.nodes.map((n) => n.id), ...(scene.groups ?? []).map((g) => g.id), ...scene.edges.map((e) => e.id)])
  return steps.flatMap((s) => (s.diagramFocus ?? []).filter((id) => !known.has(id)).map((id) => `${s.key}: ${id}`))
}

/** Node, group and edge labels, step titles and captions, and packet and badge text with the reader's values (or defaults) filled in. */
export function sceneWithValues(scene: Scene, vars: Variable[], values: Record<string, string>): Scene {
  const f = (t?: string) => (t ? fill(t, vars, values) : t)
  return {
    ...scene,
    nodes: scene.nodes.map((n) => ({ ...n, label: f(n.label)!, sublabel: f(n.sublabel) })),
    groups: scene.groups?.map((g) => ({ ...g, label: f(g.label)! })),
    edges: scene.edges.map((e) => (e.text ? { ...e, text: f(e.text) } : e)),
    steps: scene.steps.map((st) => ({
      ...st,
      title: f(st.title)!,
      caption: f(st.caption)!,
      actions: st.actions.map((a) => ('label' in a && a.label ? { ...a, label: f(a.label) } : 'text' in a && typeof a.text === 'string' ? { ...a, text: f(a.text)! } : a)) as typeof st.actions,
    })),
  }
}

/** "Play overview" runs the whole build in 20–30 seconds: the speed-up needed for this scene. */
export const overviewSpeed = (scene: Scene, targetMs = 25000) => Math.max(1, timeline(scene).total / targetMs)
