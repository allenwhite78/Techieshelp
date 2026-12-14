'use client'
/**
 * The allocation flow (quality bar §1): where the money comes from (services) → what the mapping calls it (teams,
 * shared pools, not mapped) → who carries it after sharing. Three columns of nodes, bands as wide as the money,
 * every node labelled directly. Positive amounts only are drawn; credits and refunds stay in the table.
 */
import { useMemo, useState } from 'react'
import ChartFrame, { Tip } from './ChartFrame'

export type Flow = { from: string; to: string; value: number }
type Node = { id: string; col: number; label: string; value: number; y: number; h: number; kind: 'source' | 'direct' | 'pool' | 'unmapped' }

const W = 760
const NODE_W = 12
const GAP = 10
const PAD = { t: 8, b: 8 }

export default function Sankey({ left, right, pools, unmapped, money, title, summary, table }: {
  left: Flow[]
  right: Flow[]
  pools: Set<string>
  unmapped: string
  money: (n: number) => string
  title: string
  summary: React.ReactNode
  table: React.ReactNode
}) {
  const [hover, setHover] = useState<{ i: number; x: number; y: number; w: number } | null>(null)
  const layout = useMemo(() => {
    const l = left.filter((f) => f.value > 0)
    const r = right.filter((f) => f.value > 0)
    const sum = (fs: Flow[], key: 'from' | 'to', id: string) => fs.filter((f) => f[key] === id).reduce((a, f) => a + f.value, 0)
    const col = (ids: string[], c: number, value: (id: string) => number) => ids.map((id) => ({ id, col: c, value: value(id) })).filter((n) => n.value > 0).sort((a, b) => b.value - a.value)
    const ids0 = [...new Set(l.map((f) => f.from))]
    const ids1 = [...new Set([...l.map((f) => f.to), ...r.map((f) => f.from)])]
    const ids2 = [...new Set(r.map((f) => f.to))]
    const cols = [
      col(ids0, 0, (id) => sum(l, 'from', id)),
      col(ids1, 1, (id) => Math.max(sum(l, 'to', id), sum(r, 'from', id))),
      col(ids2, 2, (id) => sum(r, 'to', id)),
    ]
    const n = Math.max(...cols.map((c) => c.length), 1)
    const H = Math.max(240, n * 34 + PAD.t + PAD.b)
    const total = Math.max(...cols.map((c) => c.reduce((a, x) => a + x.value, 0)), 1)
    const scale = (H - PAD.t - PAD.b - (n - 1) * GAP) / total
    const xs = [150, W / 2 - NODE_W / 2, W - 150 - NODE_W]
    const nodes = new Map<string, Node>()
    cols.forEach((c) => {
      let y = PAD.t
      for (const x of c) {
        const name = x.id.slice(2)
        const kind = x.col === 0 ? 'source' : name === unmapped ? 'unmapped' : x.col === 1 && pools.has(name) ? 'pool' : 'direct'
        nodes.set(x.id, { ...x, label: name, y, h: Math.max(2, x.value * scale), kind })
        y += Math.max(2, x.value * scale) + GAP
      }
    })
    // Bands, stacked within each node in the order of the far end.
    const outY = new Map<string, number>()
    const inY = new Map<string, number>()
    const bands = [...l, ...r]
      .map((f) => ({ f, a: nodes.get(f.from)!, b: nodes.get(f.to)! }))
      .filter((x) => x.a && x.b)
      .sort((p, q) => p.a.col - q.a.col || p.a.y - q.a.y || p.b.y - q.b.y)
      .map(({ f, a, b }) => {
        const h = Math.max(1, f.value * scale)
        const y0 = outY.get(a.id) ?? a.y
        const y1 = inY.get(b.id) ?? b.y
        outY.set(a.id, y0 + h)
        inY.set(b.id, y1 + h)
        const x0 = xs[a.col]! + NODE_W
        const x1 = xs[b.col]!
        const mx = (x0 + x1) / 2
        const d = `M${x0},${y0}C${mx},${y0} ${mx},${y1} ${x1},${y1}L${x1},${y1 + h}C${mx},${y1 + h} ${mx},${y0 + h} ${x0},${y0 + h}Z`
        return { f, d, kind: b.kind === 'unmapped' ? 'unmapped' : a.kind === 'pool' ? 'pool' : 'direct', mid: { x: mx, y: (y0 + y1) / 2 + h / 2 } }
      })
    return { nodes: [...nodes.values()], bands, xs, H }
  }, [left, right, pools, unmapped])

  const h = hover !== null ? layout.bands[hover.i] : null
  return (
    <ChartFrame title={title} summary={summary} table={table}>
      <div className="ce-plot">
        <svg viewBox={`0 0 ${W} ${layout.H}`} role="img" aria-label={`${title}. Use View as table for the figures.`} onMouseLeave={() => setHover(null)}>
          {layout.bands.map((b, i) => (
            <path key={i} d={b.d} className={`ce-flow ${b.kind}${hover && hover.i !== i ? ' dim' : ''}`}
              onPointerMove={(e) => { const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect(); setHover({ i, x: e.clientX - r.left, y: e.clientY - r.top, w: r.width }) }} />
          ))}
          {layout.nodes.map((n) => (
            <g key={n.id}>
              <rect x={layout.xs[n.col]} y={n.y} width={NODE_W} height={n.h} rx={2} className={`ce-node ${n.kind}`} />
              <text x={n.col === 0 ? layout.xs[0]! - 6 : n.col === 2 ? layout.xs[2]! + NODE_W + 6 : layout.xs[1]! + NODE_W + 6} y={n.y + n.h / 2} dy="0.35em" textAnchor={n.col === 0 ? 'end' : 'start'} className="ce-node-label">
                {n.label.length > 22 ? `${n.label.slice(0, 21)}…` : n.label}
              </text>
            </g>
          ))}
        </svg>
        {h && hover && (
          <Tip x={hover.x} y={hover.y} width={hover.w}>
            <b>{h.f.from.slice(2)} → {h.f.to.slice(2)}</b><br />{money(h.f.value)}
          </Tip>
        )}
      </div>
      <p className="ce-legend muted small" aria-hidden="true">
        <span><i className="ce-key direct" /> Mapped directly</span>
        <span><i className="ce-key pool" /> Shared out by a rule</span>
        <span><i className="ce-key unmapped" /> Not mapped yet</span>
      </p>
    </ChartFrame>
  )
}
