import type { Edge, Node, Scene, Side } from './types'

export type Pt = [number, number]
export type Box = { x: number; y: number; w: number; h: number }

const DEFAULT_SIZE: Record<string, [number, number]> = {
  archimate: [180, 64],
  net: [120, 96],
  aws: [120, 96],
  azure: [120, 96],
  c4: [200, 110],
  seq: [150, 52],
}

/** A node's box, with any `move`/`morph` overrides applied. */
export function boxOf(n: Node, over?: Partial<Node>): Box {
  const m = { ...n, ...over }
  const [dw, dh] = DEFAULT_SIZE[n.kind.split(':')[0]] ?? [160, 64]
  return { x: m.x, y: m.y, w: m.w ?? dw, h: m.h ?? dh }
}

export const centre = (b: Box): Pt => [b.x + b.w / 2, b.y + b.h / 2]

function anchor(b: Box, side: Side, offset = 0): Pt {
  switch (side) {
    case 'left': return [b.x, b.y + b.h / 2 + offset]
    case 'right': return [b.x + b.w, b.y + b.h / 2 + offset]
    case 'top': return [b.x + b.w / 2 + offset, b.y]
    case 'bottom': return [b.x + b.w / 2 + offset, b.y + b.h]
  }
}

/** The side of `a` that faces `b`. */
export function facing(a: Box, b: Box): Side {
  const [ax, ay] = centre(a), [bx, by] = centre(b)
  const dx = bx - ax, dy = by - ay
  // Prefer horizontal unless the boxes overlap horizontally.
  const overlapX = a.x < b.x + b.w && b.x < a.x + a.w
  if (!overlapX && Math.abs(dx) >= Math.abs(dy) * 0.5) return dx > 0 ? 'right' : 'left'
  return dy > 0 ? 'bottom' : 'top'
}

const horizontal = (s: Side) => s === 'left' || s === 'right'

/** The polyline an edge follows, from the edge of one box to the edge of the other. */
export function route(e: Edge, from: Box, to: Box): Pt[] {
  if (e.kind === 'seq:message' || e.kind === 'seq:reply') {
    const y = e.y ?? from.y + from.h + 40
    const fx = from.x + from.w / 2, tx = to.x + to.w / 2
    return [[fx, y], [tx, y]]
  }
  const fs = e.fromSide ?? facing(from, to)
  const ts = e.toSide ?? facing(to, from)
  const [fo, to_] = Array.isArray(e.offset) ? e.offset : [e.offset ?? 0, e.offset ?? 0]
  const a = anchor(from, fs, fo), b = anchor(to, ts, to_)
  if (Array.isArray(e.route)) return [a, ...e.route, b]
  if (e.route === 'straight') return [a, b]
  // Orthogonal: one bend between a horizontal and a vertical side, two between parallel sides.
  if (horizontal(fs) && horizontal(ts)) {
    if (Math.abs(a[1] - b[1]) < 1) return [a, b]
    const mx = (a[0] + b[0]) / 2
    return [a, [mx, a[1]], [mx, b[1]], b]
  }
  if (!horizontal(fs) && !horizontal(ts)) {
    if (Math.abs(a[0] - b[0]) < 1) return [a, b]
    const my = (a[1] + b[1]) / 2
    return [a, [a[0], my], [b[0], my], b]
  }
  return horizontal(fs) ? [a, [b[0], a[1]], b] : [a, [a[0], b[1]], b]
}

export function length(pts: Pt[]): number {
  let L = 0
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
  return L
}

/** The point a fraction `f` (0–1) of the way along a polyline, and the direction there in degrees. */
export function pointAt(pts: Pt[], f: number): { p: Pt; angle: number } {
  const total = length(pts)
  let want = Math.max(0, Math.min(1, f)) * total
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]
    const seg = Math.hypot(x1 - x0, y1 - y0)
    if (want <= seg || i === pts.length - 1) {
      const t = seg ? Math.min(1, want / seg) : 0
      return { p: [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t], angle: (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI }
    }
    want -= seg
  }
  return { p: pts[0], angle: 0 }
}

export const pathD = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${r1(p[0])} ${r1(p[1])}`).join('')
export const r1 = (n: number) => Math.round(n * 10) / 10

export function union(boxes: Box[]): Box {
  const x = Math.min(...boxes.map((b) => b.x)), y = Math.min(...boxes.map((b) => b.y))
  const X = Math.max(...boxes.map((b) => b.x + b.w)), Y = Math.max(...boxes.map((b) => b.y + b.h))
  return { x, y, w: X - x, h: Y - y }
}

/** The view box for a camera focus, padded and widened to the canvas's aspect ratio, never beyond the canvas. */
export function cameraBox(scene: Scene, focus: string[] | 'all', zoom = 1, over: Map<string, Partial<Node>> = new Map()): Box {
  const full: Box = { x: 0, y: 0, w: scene.canvas.w, h: scene.canvas.h }
  if (focus === 'all') return full
  const boxes = focus.map((id) => {
    const n = scene.nodes.find((x) => x.id === id)
    if (n) return boxOf(n, over.get(id))
    const g = scene.groups?.find((x) => x.id === id)
    return g ? { x: g.x, y: g.y, w: g.w, h: g.h } : null
  }).filter(Boolean) as Box[]
  if (!boxes.length) return full
  const u = union(boxes)
  const pad = 60
  let w = (u.w + pad * 2) / zoom, h = (u.h + pad * 2) / zoom
  const ar = full.w / full.h
  if (w / h > ar) h = w / ar
  else w = h * ar
  w = Math.min(w, full.w); h = Math.min(h, full.h)
  const cx = u.x + u.w / 2, cy = u.y + u.h / 2
  const x = Math.max(0, Math.min(full.w - w, cx - w / 2)), y = Math.max(0, Math.min(full.h - h, cy - h / 2))
  return { x, y, w, h }
}
