/**
 * Orthogonal line router, ported from Chalkimate: A* on a fine grid with bend, parallel, crossing
 * and near-line costs, so lines spread out evenly and keep clear of boxes and titles.
 */
import type { Rect } from './Archi.layout'

export const COST = { bend: 12, parallel: 14, cross: 1, near: 2.5, soft: 1.5 }

export type EdgeIn = { id: string; from: Rect; to: Rect; label?: string; exempt?: string[] }
export type RouteIn = { width: number; height: number; step: number; clearance: number; obstacles: Rect[]; softs?: (Rect & { id: string })[]; edges: EdgeIn[] }
export type Pt = [number, number]
export type RouteOut = { id: string; points: Pt[]; ok: boolean; label?: { x: number; y: number } }

const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1] // 0 right, 1 down, 2 left, 3 up

class Heap {
  f: Float64Array; v: Int32Array; n = 0
  constructor(cap = 1 << 16) { this.f = new Float64Array(cap); this.v = new Int32Array(cap) }
  push(f: number, v: number) {
    if (this.n === this.f.length) { const f2 = new Float64Array(this.n * 2); f2.set(this.f); this.f = f2; const v2 = new Int32Array(this.n * 2); v2.set(this.v); this.v = v2 }
    let i = this.n++
    while (i > 0) { const p = (i - 1) >> 1; if (this.f[p] <= f) break; this.f[i] = this.f[p]; this.v[i] = this.v[p]; i = p }
    this.f[i] = f; this.v[i] = v
  }
  pop(): number {
    const top = this.v[0], lf = this.f[--this.n], lv = this.v[this.n]
    let i = 0
    for (;;) {
      let c = 2 * i + 1
      if (c >= this.n) break
      if (c + 1 < this.n && this.f[c + 1] < this.f[c]) c++
      if (this.f[c] >= lf) break
      this.f[i] = this.f[c]; this.v[i] = this.v[c]; i = c
    }
    this.f[i] = lf; this.v[i] = lv
    return top
  }
  peek() { return this.f[0] }
}

export function route(input: RouteIn, onProgress?: (done: number, total: number) => void): RouteOut[] {
  const g = input.step, c = input.clearance
  const W = Math.ceil(input.width / g) + 1, H = Math.ceil(input.height / g) + 1
  const N = W * H
  const blocked = new Uint8Array(N)
  const span = (r: Rect, pad: number) => [Math.max(0, Math.ceil((r.x - pad) / g)), Math.min(W - 1, Math.floor((r.x + r.w + pad) / g)), Math.max(0, Math.ceil((r.y - pad) / g)), Math.min(H - 1, Math.floor((r.y + r.h + pad) / g))]
  for (const o of input.obstacles) { const [i0, i1, j0, j1] = span(o, c); for (let j = j0; j <= j1; j++) blocked.fill(1, j * W + i0, j * W + i1 + 1) }
  // Soft areas (component interiors) cost a little to cross, so lines go round other systems when they can.
  const soft = new Int16Array(N).fill(-1)
  const softIds = (input.softs ?? []).map((s) => s.id)
  ;(input.softs ?? []).forEach((s, k) => { const [i0, i1, j0, j1] = span(s, 0); for (let j = j0; j <= j1; j++) soft.fill(k, j * W + i0, j * W + i1 + 1) })
  const usedH = new Uint16Array(N), usedV = new Uint16Array(N)

  const ring = (r: Rect) => {
    const [i0, i1, j0, j1] = span(r, c)
    const a = Math.ceil(r.x / g) + 1, b = Math.floor((r.x + r.w) / g) - 1, p = Math.ceil(r.y / g) + 1, q = Math.floor((r.y + r.h) / g) - 1
    const cells: { cell: number; out: number; edge: Pt }[] = []
    const add = (i: number, j: number, out: number, edge: Pt) => { if (i >= 0 && j >= 0 && i < W && j < H) cells.push({ cell: j * W + i, out, edge }) }
    for (let i = a; i <= Math.max(a, b); i++) { add(i, j0 - 1, 3, [i * g, r.y]); add(i, j1 + 1, 1, [i * g, r.y + r.h]) }
    for (let j = p; j <= Math.max(p, q); j++) { add(i0 - 1, j, 2, [r.x, j * g]); add(i1 + 1, j, 0, [r.x + r.w, j * g]) }
    return cells
  }

  // Shortest spans first.
  const centre = (r: Rect): Pt => [r.x + r.w / 2, r.y + r.h / 2]
  const order = input.edges.map((e, i) => ({ e, i, d: Math.abs(centre(e.from)[0] - centre(e.to)[0]) + Math.abs(centre(e.from)[1] - centre(e.to)[1]) })).sort((a, b) => a.d - b.d)
  const out: RouteOut[] = new Array(input.edges.length)

  const gScore = new Float64Array(N * 4)
  const seen = new Uint32Array(N * 4)
  const prev = new Int32Array(N * 4)
  const goalDir = new Int8Array(N).fill(-1)
  let gen = 0
  const MAX_EXPAND = 3_000_000

  order.forEach(({ e, i }, n) => {
    onProgress?.(n, order.length)
    gen++
    const starts = ring(e.from).filter((s) => !blocked[s.cell])
    const goals = ring(e.to).filter((s) => !blocked[s.cell])
    const exempt = new Set((e.exempt ?? []).map((id) => softIds.indexOf(id)).filter((k) => k >= 0))
    const tr = span(e.to, c)
    const heur = (cell: number) => { const x = cell % W, y = (cell / W) | 0; return (x < tr[0] ? tr[0] - x : x > tr[1] ? x - tr[1] : 0) + (y < tr[2] ? tr[2] - y : y > tr[3] ? y - tr[3] : 0) }
    const goalEdge = new Map<number, Pt>()
    for (const s of goals) { goalDir[s.cell] = (s.out + 2) % 4; goalEdge.set(s.cell, s.edge) }
    const startEdge = new Map<number, Pt>()
    const heap = new Heap()
    for (const s of starts) {
      const st = s.cell * 4 + s.out
      seen[st] = gen; gScore[st] = 0; prev[st] = -1
      startEdge.set(s.cell, s.edge)
      heap.push(heur(s.cell), st)
    }
    let best = Infinity, bestState = -1, expanded = 0
    while (heap.n && heap.peek() < best && expanded < MAX_EXPAND) {
      const st = heap.pop()
      const cell = st >> 2, d = st & 3
      const gs = gScore[st]
      expanded++
      if (goalDir[cell] >= 0) {
        const total = gs + (d === goalDir[cell] ? 0 : COST.bend)
        if (total < best) { best = total; bestState = st }
      }
      const x = cell % W, y = (cell / W) | 0
      for (let nd = 0; nd < 4; nd++) {
        if (nd === ((d + 2) & 3)) continue
        const nx = x + DX[nd], ny = y + DY[nd]
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue
        const nc = ny * W + nx
        if (blocked[nc]) continue
        let cost = 1 + (nd !== d ? COST.bend : 0)
        const horiz = nd === 0 || nd === 2
        const same = horiz ? usedH : usedV, other = horiz ? usedV : usedH
        if (same[nc]) cost += COST.parallel * same[nc]
        if (other[nc]) cost += COST.cross
        if (horiz) {
          if (ny > 0 && usedH[nc - W]) cost += COST.near * 2
          if (ny < H - 1 && usedH[nc + W]) cost += COST.near * 2
          if (ny > 1 && usedH[nc - 2 * W]) cost += COST.near
          if (ny < H - 2 && usedH[nc + 2 * W]) cost += COST.near
        } else {
          if (nx > 0 && usedV[nc - 1]) cost += COST.near * 2
          if (nx < W - 1 && usedV[nc + 1]) cost += COST.near * 2
          if (nx > 1 && usedV[nc - 2]) cost += COST.near
          if (nx < W - 2 && usedV[nc + 2]) cost += COST.near
        }
        if (soft[nc] >= 0 && !exempt.has(soft[nc])) cost += COST.soft
        const ns = nc * 4 + nd
        const ng = gs + cost
        if (seen[ns] === gen && gScore[ns] <= ng) continue
        seen[ns] = gen; gScore[ns] = ng; prev[ns] = st
        heap.push(ng + heur(nc), ns)
      }
    }
    for (const s of goals) goalDir[s.cell] = -1

    if (bestState < 0) {
      // Fallback: a simple Z route, counted as failed.
      const a = centre(e.from), b = centre(e.to)
      const fromRight = b[0] > a[0]
      const p1: Pt = [fromRight ? e.from.x + e.from.w : e.from.x, a[1]], p4: Pt = [fromRight ? e.to.x : e.to.x + e.to.w, b[1]]
      const mx = (p1[0] + p4[0]) / 2
      out[i] = { id: e.id, ok: false, points: simplify([p1, [mx, p1[1]], [mx, p4[1]], p4]) }
      return
    }
    const cells: number[] = []
    for (let s = bestState; s >= 0; s = prev[s]) cells.push(s >> 2)
    cells.reverse()
    // Mark usage so later lines keep their distance.
    for (let k = 1; k < cells.length; k++) {
      const horiz = Math.abs(cells[k] - cells[k - 1]) === 1
      const arr = horiz ? usedH : usedV
      arr[cells[k]]++; if (k === 1) arr[cells[0]]++
    }
    const pts: Pt[] = [startEdge.get(cells[0])!, ...cells.map((cl): Pt => [(cl % W) * g, ((cl / W) | 0) * g]), goalEdge.get(cells[cells.length - 1])!]
    const points = simplify(pts)
    out[i] = { id: e.id, ok: true, points, label: e.label ? labelAt(points) : undefined }
  })
  onProgress?.(order.length, order.length)
  for (const r of out) if (r && !r.label && input.edges.find((e) => e.id === r.id)?.label) r.label = labelAt(r.points)
  return out
}

/** Merge collinear points so lines have the fewest bends. */
export function simplify(pts: Pt[]): Pt[] {
  const out: Pt[] = []
  for (const p of pts) {
    const q = out[out.length - 1]
    if (q && Math.abs(q[0] - p[0]) < 0.01 && Math.abs(q[1] - p[1]) < 0.01) continue
    out.push(p)
    while (out.length >= 3) {
      const [a, b, cc] = out.slice(-3)
      const col = (Math.abs(a[0] - b[0]) < 0.01 && Math.abs(b[0] - cc[0]) < 0.01) || (Math.abs(a[1] - b[1]) < 0.01 && Math.abs(b[1] - cc[1]) < 0.01)
      if (!col) break
      out.splice(out.length - 2, 1)
    }
  }
  return out
}

/** Label position: the middle of the segment at the line's half-way point (or the longest one if that's too short). */
export function labelAt(pts: Pt[]): { x: number; y: number } {
  const segs = pts.slice(1).map((p, i) => ({ a: pts[i], b: p, len: Math.abs(p[0] - pts[i][0]) + Math.abs(p[1] - pts[i][1]) }))
  const total = segs.reduce((s, x) => s + x.len, 0)
  let acc = 0
  let seg = segs[0]
  for (const s of segs) { if (acc + s.len >= total / 2) { seg = s; break } acc += s.len }
  if (seg.len < 60) seg = segs.reduce((m, s) => (s.len > m.len ? s : m), segs[0])
  return { x: (seg.a[0] + seg.b[0]) / 2, y: (seg.a[1] + seg.b[1]) / 2 }
}

/** Count routed lines that cross a box they don't belong to (should be 0). */
export function crossings(routes: RouteOut[], obstacles: Rect[], ends: Map<string, Rect[]>): number {
  let n = 0
  for (const r of routes) {
    const mine = ends.get(r.id) ?? []
    for (let k = 1; k < r.points.length; k++) {
      const [a, b] = [r.points[k - 1], r.points[k]]
      const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1])
      if (obstacles.some((o) => !mine.includes(o) && x1 > o.x + 0.5 && x0 < o.x + o.w - 0.5 && y1 > o.y + 0.5 && y0 < o.y + o.h - 0.5)) { n++; break }
    }
  }
  return n
}
