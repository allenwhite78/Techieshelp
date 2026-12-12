/**
 * Generated picture for an article card that has no image of its own (Chalks, 12 Dec 2026: the old
 * "</sysadmin>" placeholder looked the same on every card). A small network-diagram motif, seeded by the
 * article's slug so each card differs but never changes between visits, drawn in the topic's accent colour,
 * with the topic's icon in a tile. Inline SVG: no request, no text for crawlers, decorative only.
 */
function rng(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

const W = 320
const H = 180

export function artLayout(seed: string) {
  const r = rng(seed)
  // Nodes on a jittered 4 x 3 grid, leaving the icon tile's corner clear; 6–8 of the 12 cells are used.
  const cells: { x: number; y: number }[] = []
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      if (row < 2 && col < 1) continue
      cells.push({ x: 44 + col * 78 + (r() - 0.5) * 28, y: 34 + row * 56 + (r() - 0.5) * 22 })
    }
  }
  const count = 6 + Math.floor(r() * 3)
  const nodes = cells.sort(() => r() - 0.5).slice(0, count).map((c, i) => ({ ...c, wide: r() < 0.45, hot: i === 0 }))
  // Link the nodes with a minimum spanning tree: every node connected, no crossings back and forth, tidy.
  const edges: [number, number][] = []
  const inTree = new Set([0])
  while (inTree.size < nodes.length) {
    let best: [number, number] | null = null
    let bestD = Infinity
    for (const a of inTree) {
      nodes.forEach((m, b) => {
        if (inTree.has(b)) return
        const d = Math.hypot(m.x - nodes[a].x, m.y - nodes[a].y)
        if (d < bestD) { bestD = d; best = [a, b] }
      })
    }
    edges.push(best!)
    inTree.add(best![1])
  }
  return { nodes, edges }
}

export default function ArticleArt({ seed, icon }: { seed: string; icon?: string | null }) {
  const { nodes, edges } = artLayout(seed)
  return (
    <svg className="article-art" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <g className="aa-edges">
        {edges.map(([a, b], i) => {
          const p = nodes[a]
          const q = nodes[b]
          return <path key={i} d={`M${p.x.toFixed(1)} ${p.y.toFixed(1)} H${((p.x + q.x) / 2).toFixed(1)} V${q.y.toFixed(1)} H${q.x.toFixed(1)}`} />
        })}
      </g>
      <g className="aa-nodes">
        {nodes.map((n, i) => {
          const w = n.wide ? 46 : 30
          return <rect key={i} className={n.hot ? 'hot' : undefined} x={(n.x - w / 2).toFixed(1)} y={(n.y - 11).toFixed(1)} width={w} height={22} rx={6} />
        })}
      </g>
      <g className="aa-tile">
        <rect x={16} y={16} width={56} height={56} rx={14} />
        <text x={44} y={45} textAnchor="middle" dominantBaseline="central">{icon || '◆'}</text>
      </g>
    </svg>
  )
}
