/**
 * Decision mode (handoff part 2 §2.2): a decision tree that lights up the evaluation path, ending in Allow or Deny,
 * next to the policy documents with the deciding lines highlighted. Each preset scenario is its own run of steps
 * over the same tree. `decisionScene()` flattens the scenarios into one ordinary Scene, so the player, exports,
 * transcript and validator all work as usual; the `decision` block drives the scenario tabs and the code panel.
 * Trees must follow the vendor's documented evaluation logic, linked in `source`.
 */
import type { Action, Edge, Node, Scene, WalkthroughCategory } from './types'

export type DecisionStep = {
  id: string
  title: string
  caption: string
  /** Node and edge ids lit so far in this scenario (the path), ending at the current check. */
  path: string[]
  /** The policy document and the words to highlight in it (the lines containing them). */
  code?: { doc: string; find?: string | [string, string] }
  /** Set on the last step: the outcome node reached. */
  outcome?: string
}
export type DecisionDef = {
  slug: string
  title: string
  summary: string
  category: WalkthroughCategory
  canvas: { w: number; h: number }
  nodes: Node[]
  edges: Edge[]
  documents: { id: string; title: string; lang: 'json' | 'text'; code: string }[]
  /** `result`: the outcome's wording when it isn't allow or deny, such as “Use RAG” in a choose-an-approach tree. */
  scenarios: { id: string; title: string; outcome: 'allow' | 'deny'; result?: string; steps: DecisionStep[] }[]
  source: { title: string; url: string }
  transcript?: string
  related: Scene['related']
}

/** 1-based line numbers of the first line containing `from` and the first after it containing `to`. */
export function linesOf(code: string, find: string | [string, string]): [number, number] {
  const lines = code.split('\n')
  const [a, b] = Array.isArray(find) ? find : [find, find]
  const i = lines.findIndex((l) => l.includes(a))
  if (i < 0) throw new Error(`"${a}" not found in policy document`)
  const j = lines.findIndex((l, k) => k >= i && l.includes(b))
  if (j < 0) throw new Error(`"${b}" not found after "${a}"`)
  return [i + 1, j + 1]
}

export function decisionScene(def: DecisionDef): Scene {
  const steps: Scene['steps'] = []
  const scenarios: NonNullable<Scene['decision']>['scenarios'] = []
  const code: NonNullable<Scene['decision']>['code'] = {}
  for (const sc of def.scenarios) {
    scenarios.push({ id: sc.id, title: sc.title, outcome: sc.outcome, result: sc.result, first: steps.length, count: sc.steps.length })
    for (const st of sc.steps) {
      const id = `${sc.id}-${st.id}`
      const current = st.path[st.path.length - 1]
      const actions: Action[] = [
        { do: 'highlight', target: st.path, colour: 'cyan' },
        ...(current && !st.outcome ? [{ do: 'highlight' as const, target: current, colour: 'amber' as const, pulse: true }] : []),
        ...(st.outcome ? [{ do: 'highlight' as const, target: st.outcome, colour: sc.outcome === 'allow' ? ('lime' as const) : ('rose' as const), pulse: true }, { do: 'badge' as const, target: st.outcome, text: sc.result ?? (sc.outcome === 'allow' ? 'Allowed' : 'Denied'), tone: sc.outcome === 'allow' ? ('ok' as const) : ('fail' as const), at: 300 }] : []),
      ]
      steps.push({ id, title: st.title, caption: st.caption, actions })
      if (st.code) {
        const doc = def.documents.find((d) => d.id === st.code!.doc)
        if (!doc) throw new Error(`${def.slug}: unknown document ${st.code.doc}`)
        code[id] = { doc: doc.id, lines: st.code.find ? linesOf(doc.code, st.code.find) : undefined }
      }
    }
  }
  return {
    slug: def.slug,
    title: def.title,
    summary: def.summary,
    category: def.category,
    notation: 'decision',
    canvas: def.canvas,
    nodes: def.nodes,
    edges: def.edges,
    steps,
    transcript: def.transcript,
    related: def.related,
    decision: { documents: def.documents, scenarios, code, source: def.source },
  }
}
