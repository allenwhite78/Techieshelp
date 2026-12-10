/**
 * Shared viewer: graph algorithms for Explore mode (claude/build-handoff-diagram-studio.md §3).
 * Pure functions over a plain node/edge list, so the walkthrough player, the diagram generator and later
 * Diagram Studio all explore the same way. No DOM here.
 */

export type GNode = { id: string; label: string; kind?: string }
export type GEdge = { id: string; from: string; to: string; kind?: string; label?: string }
export type Graph = {
  nodes: Map<string, GNode>
  edges: Map<string, GEdge>
  out: Map<string, GEdge[]>
  in: Map<string, GEdge[]>
}

export function buildGraph(nodes: GNode[], edges: GEdge[]): Graph {
  const g: Graph = { nodes: new Map(), edges: new Map(), out: new Map(), in: new Map() }
  for (const n of nodes) {
    g.nodes.set(n.id, n)
    g.out.set(n.id, [])
    g.in.set(n.id, [])
  }
  for (const e of edges) {
    if (!g.nodes.has(e.from) || !g.nodes.has(e.to) || e.from === e.to) continue
    g.edges.set(e.id, e)
    g.out.get(e.from)!.push(e)
    g.in.get(e.to)!.push(e)
  }
  return g
}

export type Lit = { nodes: Set<string>; edges: Set<string>; /** Steps from the start node (0 = the node itself). */ depth: Map<string, number> }
export type Dir = 'up' | 'down' | 'both'
export type Depth = 1 | 2 | 'all'

const empty = (): Lit => ({ nodes: new Set(), edges: new Set(), depth: new Map() })

/** The node and everything directly connected to it, in either direction. */
export function neighbours(g: Graph, id: string): Lit {
  return reach(g, id, 'both', 1)
}

/**
 * Upstream: everything that leads to this node (following edges backwards). Downstream: everything it leads
 * to. Both: the union. Breadth-first, so `depth` is the shortest number of hops.
 */
export function reach(g: Graph, id: string, dir: Dir, depth: Depth): Lit {
  const lit = empty()
  if (!g.nodes.has(id)) return lit
  const max = depth === 'all' ? Infinity : depth
  const walk = (forward: boolean) => {
    const seen = new Map<string, number>([[id, 0]])
    let frontier = [id]
    for (let d = 1; d <= max && frontier.length; d++) {
      const next: string[] = []
      for (const n of frontier) {
        for (const e of (forward ? g.out : g.in).get(n) ?? []) {
          const other = forward ? e.to : e.from
          lit.edges.add(e.id)
          if (!seen.has(other)) {
            seen.set(other, d)
            next.push(other)
          }
        }
      }
      frontier = next
    }
    for (const [n, d] of seen) {
      lit.nodes.add(n)
      lit.depth.set(n, Math.min(d, lit.depth.get(n) ?? Infinity))
    }
  }
  if (dir !== 'up') walk(true)
  if (dir !== 'down') walk(false)
  if (!lit.nodes.size) lit.nodes.add(id)
  lit.depth.set(id, 0)
  return lit
}

export type Path = { nodes: string[]; edges: string[] }

/**
 * Every simple path between two nodes, ignoring direction (a request and its reply are both "between"),
 * shortest first, at most `max` paths of at most `maxHops` hops. Bounded, so a dense graph can't hang the tab.
 */
export function routes(g: Graph, a: string, b: string, max = 5, maxHops = 12, budget = 20000): Path[] {
  if (!g.nodes.has(a) || !g.nodes.has(b) || a === b) return []
  const adj = (n: string) => [...(g.out.get(n) ?? []).map((e) => ({ e, to: e.to })), ...(g.in.get(n) ?? []).map((e) => ({ e, to: e.from }))]
  const found: Path[] = []
  // Breadth-first over partial paths gives shortest first.
  let queue: Path[] = [{ nodes: [a], edges: [] }]
  let work = 0
  while (queue.length && found.length < max) {
    const next: Path[] = []
    for (const p of queue) {
      const last = p.nodes[p.nodes.length - 1]
      for (const { e, to } of adj(last)) {
        if (++work > budget) return found
        if (p.nodes.includes(to)) continue
        const q = { nodes: [...p.nodes, to], edges: [...p.edges, e.id] }
        if (to === b) {
          found.push(q)
          if (found.length >= max) return found
        } else if (q.edges.length < maxHops) next.push(q)
      }
    }
    queue = next
  }
  return found
}

export const pathLit = (p: Path): Lit => ({ nodes: new Set(p.nodes), edges: new Set(p.edges), depth: new Map(p.nodes.map((n, i) => [n, i])) })

// ---------- impact ("if this fails, what's affected?") ----------

/**
 * How failure travels along an ArchiMate relationship (ArchiMate 3.2 §5): `down` = to the target, `up` = to
 * the source, or not at all.
 * - serving, realization, assignment, flow, triggering: the target depends on the source.
 * - composition, aggregation: the whole (source) depends on its parts (target).
 * - access: the behaviour (source) depends on the data it accesses (target).
 * - association, specialization, influence: no dependency implied.
 */
export function failureDir(kind?: string): 'down' | 'up' | null {
  const k = (kind ?? '').replace(/^archimate:/, '')
  if (['serving', 'realization', 'realisation', 'assignment', 'flow', 'triggering'].includes(k)) return 'down'
  if (['composition', 'aggregation', 'access'].includes(k)) return 'up'
  if (['association', 'specialization', 'influence'].includes(k)) return null
  // Not ArchiMate (network, C4, sequence): follow the arrow.
  return 'down'
}

export type Impact = Lit & { affected: GNode[]; business: GNode[] }

export function impact(g: Graph, id: string): Impact {
  const lit = empty()
  if (!g.nodes.has(id)) return { ...lit, affected: [], business: [] }
  lit.nodes.add(id)
  lit.depth.set(id, 0)
  let frontier = [id]
  for (let d = 1; frontier.length && d < 64; d++) {
    const next: string[] = []
    for (const n of frontier) {
      const steps = [
        ...(g.out.get(n) ?? []).filter((e) => failureDir(e.kind) === 'down').map((e) => ({ e, to: e.to })),
        ...(g.in.get(n) ?? []).filter((e) => failureDir(e.kind) === 'up').map((e) => ({ e, to: e.from })),
      ]
      for (const { e, to } of steps) {
        lit.edges.add(e.id)
        if (!lit.nodes.has(to)) {
          lit.nodes.add(to)
          lit.depth.set(to, d)
          next.push(to)
        }
      }
    }
    frontier = next
  }
  const affected = [...lit.nodes].filter((n) => n !== id).map((n) => g.nodes.get(n)!).sort((x, y) => (lit.depth.get(x.id)! - lit.depth.get(y.id)!) || x.label.localeCompare(y.label))
  const business = affected.filter((n) => /^(archimate:)?business-/.test(n.kind ?? '') || /^c4:person$|^net:user$/.test(n.kind ?? ''))
  return { ...lit, affected, business }
}

/** CSV of an impact result, for the report. Values are quoted; formula-leading characters are neutralised. */
export function impactCsv(g: Graph, from: string, r: Impact): string {
  const cell = (s: string) => `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`
  const rows = [['Affected element', 'Type', 'Hops from failure', 'Business-facing'].map(cell).join(',')]
  for (const n of r.affected) rows.push([n.label, kindName(n.kind), String(r.depth.get(n.id) ?? ''), r.business.includes(n) ? 'Yes' : 'No'].map(cell).join(','))
  return `${cell(`If ${g.nodes.get(from)?.label ?? from} fails`)}\n${rows.join('\n')}\n`
}

export const kindName = (k?: string) => (k ?? '').replace(/^[a-z0-9]+:/, '').replace(/-/g, ' ')

// ---------- search ----------

export function searchNodes(g: Graph, q: string, limit = 8): GNode[] {
  const s = q.trim().toLowerCase()
  if (!s) return []
  const scored: { n: GNode; score: number }[] = []
  for (const n of g.nodes.values()) {
    const label = n.label.toLowerCase()
    const kind = kindName(n.kind).toLowerCase()
    const score = label === s ? 4 : label.startsWith(s) ? 3 : label.includes(s) ? 2 : kind.includes(s) ? 1 : 0
    if (score) scored.push({ n, score })
  }
  return scored.sort((a, b) => b.score - a.score || a.n.label.localeCompare(b.n.label)).slice(0, limit).map((x) => x.n)
}

// ---------- URL state (node ids only) ----------

export type ExploreState =
  | { mode: 'off' }
  | { mode: 'focus'; id: string }
  | { mode: 'reach'; id: string; dir: Dir; depth: Depth }
  | { mode: 'route'; from: string; to?: string; index: number }
  | { mode: 'impact'; id: string }

const SAFE = /^[A-Za-z0-9_.:-]{1,80}$/

/** Compact, versioned form for the URL: f:id · r:down:2:id · p:a~b~0 · i:id */
export function encodeExplore(s: ExploreState): string {
  switch (s.mode) {
    case 'focus':
      return `f:${s.id}`
    case 'reach':
      return `r:${s.dir}:${s.depth}:${s.id}`
    case 'route':
      return `p:${s.from}~${s.to ?? ''}~${s.index}`
    case 'impact':
      return `i:${s.id}`
    default:
      return ''
  }
}

export function decodeExplore(v: string | undefined, valid: (id: string) => boolean): ExploreState {
  if (!v) return { mode: 'off' }
  const ok = (id: string) => SAFE.test(id) && valid(id)
  const [m, ...rest] = v.split(':')
  if (m === 'f' && ok(rest.join(':'))) return { mode: 'focus', id: rest.join(':') }
  if (m === 'i' && ok(rest.join(':'))) return { mode: 'impact', id: rest.join(':') }
  if (m === 'r' && rest.length >= 3) {
    const [dir, depth, ...id] = rest
    const d: Depth = depth === '1' ? 1 : depth === '2' ? 2 : 'all'
    if ((dir === 'up' || dir === 'down' || dir === 'both') && ok(id.join(':'))) return { mode: 'reach', id: id.join(':'), dir, depth: d }
  }
  if (m === 'p') {
    const [from, to, idx] = rest.join(':').split('~')
    if (ok(from)) return { mode: 'route', from, to: to && ok(to) ? to : undefined, index: Math.max(0, Math.min(4, Number(idx) || 0)) }
  }
  return { mode: 'off' }
}

/** What to light up for a state. */
export function litFor(g: Graph, s: ExploreState): { lit: Lit | null; paths?: Path[]; impact?: Impact } {
  switch (s.mode) {
    case 'focus':
      return { lit: neighbours(g, s.id) }
    case 'reach':
      return { lit: reach(g, s.id, s.dir, s.depth) }
    case 'impact': {
      const r = impact(g, s.id)
      return { lit: r, impact: r }
    }
    case 'route': {
      if (!s.to) return { lit: { nodes: new Set([s.from]), edges: new Set(), depth: new Map([[s.from, 0]]) } }
      const paths = routes(g, s.from, s.to)
      const p = paths[Math.min(s.index, paths.length - 1)]
      return { lit: p ? pathLit(p) : { nodes: new Set([s.from, s.to]), edges: new Set(), depth: new Map() }, paths }
    }
    default:
      return { lit: null }
  }
}
