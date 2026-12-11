/**
 * “View in ArchiMate 4” for walkthroughs (competitive handoff §1.3; AM4). Scenes stay authored in ArchiMate 3.2;
 * this swaps each 3.2-only element for its version 4 replacement on screen (same positions, edges and steps) and
 * lists what changed, as a built-in lesson. Uses the shared notation module; version 4 checks are guidance.
 */
import { ELEMENT, inVersion, relAllowed } from '../notation/archimate'
import type { NodeKind, Scene } from './types'

export type SceneChange = { from: string; to: string; count: number; names: string[]; rule: string }
export type Scene4 = { scene: Scene; changes: SceneChange[]; noEquivalent: string[]; check: string[] }

const keyOf = (kind: string) => (kind.startsWith('archimate:') ? kind.slice(10) : null)

/** Does this scene draw any ArchiMate elements? */
export const hasArchimate = (s: Scene) => s.nodes.some((n) => keyOf(n.kind) && keyOf(n.kind) !== 'grouping')

export function sceneIn4(s: Scene): Scene4 {
  const changes = new Map<string, SceneChange>()
  const noEquivalent: string[] = []
  const nodes = s.nodes.map((n) => {
    const k = keyOf(n.kind)
    const def = k ? ELEMENT[k] : undefined
    if (!k || !def || inVersion(def, '4')) return n
    const to = def.replacedBy?.to[0]
    if (!to) {
      noEquivalent.push(`${def.label} “${n.label}”: ${def.replacedBy?.rule ?? 'no ArchiMate 4 equivalent'}`)
      return n
    }
    const key = `${k}→${to}`
    const c = changes.get(key) ?? { from: def.label, to: ELEMENT[to]!.label, count: 0, names: [], rule: def.replacedBy!.rule }
    c.count++
    c.names.push(n.label)
    changes.set(key, c)
    return { ...n, kind: `archimate:${to}` as NodeKind }
  })
  const typeOf = new Map(nodes.map((n) => [n.id, keyOf(n.kind)]))
  const was = new Map(s.nodes.map((n) => [n.id, keyOf(n.kind)]))
  // Only report what the conversion itself changes: a link that was fine in 3.2 but not under the 4 guidance.
  const check: string[] = []
  for (const e of s.edges) {
    const rel = keyOf(e.kind)
    const a = typeOf.get(e.from), b = typeOf.get(e.to)
    if (!rel || !a || !b || a === 'grouping' || b === 'grouping') continue
    if (!inVersion(ELEMENT[a], '4') || !inVersion(ELEMENT[b], '4')) continue
    const a0 = was.get(e.from)!, b0 = was.get(e.to)!
    if (relAllowed('3.2', rel, a0, b0) && !relAllowed('4', rel, a, b)) check.push(`${rel} from ${ELEMENT[a]!.label} to ${ELEMENT[b]!.label}`)
  }
  return {
    scene: { ...s, nodes },
    changes: [...changes.values()].sort((x, y) => y.count - x.count || x.from.localeCompare(y.from)),
    noEquivalent,
    check,
  }
}
