/**
 * The techieshelp line icon set for templates: drawn in-house on a 24-unit grid and emitted as editable
 * PowerPoint custom-geometry shapes (no images, no third-party icon fonts). Stroke only; recolour with Shape Outline.
 */

type Pt = [number, number]
/** A subpath: straight segments, plus optional cubic segments as [c1, c2, end]. */
type Seg = { move: Pt; parts: ({ line: Pt } | { cubic: [Pt, Pt, Pt] })[]; close?: boolean }


const poly = (...pts: Pt[]): Seg => ({ move: pts[0]!, parts: pts.slice(1).map((p) => ({ line: p })) })
const closed = (...pts: Pt[]): Seg => ({ ...poly(...pts), close: true })
const rect = (x: number, y: number, w: number, h: number) => closed([x, y], [x + w, y], [x + w, y + h], [x, y + h])

/** Arc from angle a0 to a1 (degrees, 0 = east, clockwise because y points down), split into ≤90° cubics. */
function arc(cx: number, cy: number, r: number, a0: number, a1: number): Seg {
  const rad = (d: number) => (d * Math.PI) / 180
  const at = (d: number): Pt => [cx + r * Math.cos(rad(d)), cy + r * Math.sin(rad(d))]
  const steps = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 90))
  const step = (a1 - a0) / steps
  const seg: Seg = { move: at(a0), parts: [] }
  for (let i = 0; i < steps; i++) {
    const s = a0 + i * step
    const e = s + step
    const k = (4 / 3) * Math.tan(rad(step) / 4) * r
    const [sx, sy] = at(s)
    const [ex, ey] = at(e)
    seg.parts.push({ cubic: [[sx - k * Math.sin(rad(s)), sy + k * Math.cos(rad(s))], [ex + k * Math.sin(rad(e)), ey - k * Math.cos(rad(e))], [ex, ey]] })
  }
  return seg
}
const circle = (cx: number, cy: number, r: number): Seg => ({ ...arc(cx, cy, r, 0, 360), close: true })

/** Rounded rectangle with corner radius r. */
function rrect(x: number, y: number, w: number, h: number, r: number): Seg {
  const c = (cx: number, cy: number, a0: number) => arc(cx, cy, r, a0, a0 + 90).parts
  return {
    move: [x + r, y],
    parts: [{ line: [x + w - r, y] }, ...c(x + w - r, y + r, -90), { line: [x + w, y + h - r] }, ...c(x + w - r, y + h - r, 0), { line: [x + r, y + h] }, ...c(x + r, y + h - r, 90), { line: [x, y + r] }, ...c(x + r, y + r, 180)],
    close: true,
  }
}

export const ICONS: Record<string, Seg[]> = {
  server: [rrect(4, 3, 16, 7, 1.5), rrect(4, 14, 16, 7, 1.5), poly([7.5, 6.5], [8.5, 6.5]), poly([7.5, 17.5], [8.5, 17.5]), poly([12, 6.5], [17, 6.5]), poly([12, 17.5], [17, 17.5])],
  database: [arc(12, 5.5, 8, 0, 360), poly([4, 5.5], [4, 18.5]), poly([20, 5.5], [20, 18.5]), arc(12, 18.5, 8, 0, 180), arc(12, 12, 8, 0, 180)].map((s, i) => (i === 0 ? { ...s, ...scaleY(s, 5.5, 0.3) } : i >= 3 ? { ...s, ...scaleY(s, i === 3 ? 18.5 : 12, 0.3) } : s)),
  cloud: [{ move: [7, 19], parts: [...arc(7, 14.5, 4.5, 90, 270).parts, ...arc(12.5, 9.5, 5.5, 200, 340).parts, ...arc(17, 14.5, 4.5, -60, 90).parts, { line: [7, 19] }], close: true }],
  user: [circle(12, 8, 4), arc(12, 21, 7.5, 180, 360)],
  users: [circle(9, 8, 3.5), arc(9, 20, 6.5, 180, 360), arc(16, 8, 3, -80, 120), arc(17, 19.5, 5, 225, 360)],
  lock: [rrect(5, 11, 14, 10, 1.5), { ...arc(12, 11, 4.5, 180, 360), move: [7.5, 11] }, poly([12, 15], [12, 17])],
  key: [circle(8, 15, 4), poly([11, 12], [20, 3]), poly([17, 6], [19.5, 8.5]), poly([15, 8], [17, 10])],
  shield: [{ move: [12, 3], parts: [{ line: [20, 6] }, { line: [20, 11] }, { cubic: [[20, 16], [16.5, 19.5], [12, 21.5]] }, { cubic: [[7.5, 19.5], [4, 16], [4, 11]] }, { line: [4, 6] }], close: true }, poly([8.5, 12], [11, 14.5], [15.5, 9.5])],
  globe: [circle(12, 12, 9), poly([3, 12], [21, 12]), { move: [12, 3], parts: [{ cubic: [[16, 7], [16, 17], [12, 21]] }] }, { move: [12, 3], parts: [{ cubic: [[8, 7], [8, 17], [12, 21]] }] }],
  network: [circle(12, 5, 2.5), circle(5, 19, 2.5), circle(19, 19, 2.5), poly([12, 7.5], [12, 12]), poly([5, 16.5], [5, 12], [19, 12], [19, 16.5])],
  laptop: [rrect(5, 4, 14, 10, 1), poly([2, 18], [22, 18]), poly([3.5, 18], [5, 14]), poly([20.5, 18], [19, 14])],
  phone: [rrect(7, 2.5, 10, 19, 2), poly([11, 18.5], [13, 18.5])],
  monitor: [rrect(2.5, 3.5, 19, 13, 1.5), poly([12, 16.5], [12, 20.5]), poly([8, 20.5], [16, 20.5])],
  document: [closed([6, 2.5], [14, 2.5], [19, 7.5], [19, 21.5], [6, 21.5]), poly([14, 2.5], [14, 7.5], [19, 7.5]), poly([9, 12], [16, 12]), poly([9, 15.5], [16, 15.5]), poly([9, 19], [13, 19])],
  folder: [closed([2.5, 5], [9, 5], [11, 7.5], [21.5, 7.5], [21.5, 19.5], [2.5, 19.5])],
  mail: [rrect(2.5, 5, 19, 14, 1.5), poly([3, 6], [12, 13], [21, 6])],
  chat: [{ ...rrect(3, 4, 18, 12, 2) }, poly([8, 16], [8, 20.5], [12.5, 16])],
  settings: [circle(12, 12, 3), circle(12, 12, 7), ...[0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const r = (a * Math.PI) / 180; return poly([12 + 7 * Math.cos(r), 12 + 7 * Math.sin(r)], [12 + 9.5 * Math.cos(r), 12 + 9.5 * Math.sin(r)]) })],
  search: [circle(10.5, 10.5, 6.5), poly([15.2, 15.2], [21, 21])],
  bell: [{ move: [5, 17], parts: [{ line: [6.5, 15] }, { line: [6.5, 10] }, ...arc(12, 10, 5.5, 180, 360).parts, { line: [17.5, 15] }, { line: [19, 17] }], close: true }, arc(12, 18.5, 2.5, 0, 180)],
  calendar: [rrect(3, 5, 18, 16, 1.5), poly([3, 10], [21, 10]), poly([8, 3], [8, 7]), poly([16, 3], [16, 7]), rect(7, 13.5, 3, 3)],
  clock: [circle(12, 12, 9), poly([12, 6.5], [12, 12], [16, 14.5])],
  check: [circle(12, 12, 9), poly([7.5, 12.5], [10.5, 15.5], [16.5, 9])],
  cross: [circle(12, 12, 9), poly([8.5, 8.5], [15.5, 15.5]), poly([15.5, 8.5], [8.5, 15.5])],
  warning: [closed([12, 3], [22, 20.5], [2, 20.5]), poly([12, 9.5], [12, 14.5]), poly([12, 17.2], [12, 17.8])],
  info: [circle(12, 12, 9), poly([12, 11], [12, 17]), poly([12, 7.2], [12, 7.8])],
  'bar-chart': [poly([3, 3], [3, 21], [21, 21]), rect(6.5, 12, 3, 9), rect(11.5, 7, 3, 14), rect(16.5, 14, 3, 7)],
  'line-chart': [poly([3, 3], [3, 21], [21, 21]), poly([6, 16], [10, 11], [13.5, 14], [20, 6])],
  'pie-chart': [circle(12, 12, 9), poly([12, 3], [12, 12], [20, 16])],
  target: [circle(12, 12, 9), circle(12, 12, 5.5), circle(12, 12, 2)],
  flag: [poly([5, 21.5], [5, 3]), closed([5, 4], [19, 4], [16, 8.5], [19, 13], [5, 13])],
  lightbulb: [{ move: [9, 16.5], parts: [{ line: [9, 14.5] }, ...arc(12, 9, 6.5, 152, 388).parts, { line: [15, 16.5] }], close: true }, poly([9.5, 19.5], [14.5, 19.5]), poly([10.5, 22], [13.5, 22])],
  code: [poly([8, 6], [2.5, 12], [8, 18]), poly([16, 6], [21.5, 12], [16, 18]), poly([14, 4.5], [10, 19.5])],
  terminal: [rrect(2.5, 4, 19, 16, 1.5), poly([6.5, 9], [9.5, 12], [6.5, 15]), poly([12, 15], [17, 15])],
  container: [closed([12, 2.5], [20.5, 7], [20.5, 17], [12, 21.5], [3.5, 17], [3.5, 7]), poly([3.5, 7], [12, 11.5], [20.5, 7]), poly([12, 11.5], [12, 21.5])],
  queue: [rect(3, 4, 18, 4), rect(3, 10, 18, 4), rect(3, 16, 18, 4)],
  sync: [{ ...arc(12, 12, 7.5, 200, 340) }, poly([17.5, 4.5], [19, 9.5], [14, 9.5]), { ...arc(12, 12, 7.5, 20, 160) }, poly([6.5, 19.5], [5, 14.5], [10, 14.5])],
  link: [{ ...rrect(2.5, 8.5, 11, 7, 3.5) }, { ...rrect(10.5, 8.5, 11, 7, 3.5) }],
  tag: [closed([3, 3], [11.5, 3], [21, 12.5], [12.5, 21], [3, 11.5]), circle(7.5, 7.5, 1.5)],
  home: [poly([2.5, 11.5], [12, 3], [21.5, 11.5]), poly([5, 9.5], [5, 21], [19, 21], [19, 9.5]), poly([10, 21], [10, 15], [14, 15], [14, 21])],
  building: [rect(4, 3, 11, 18), poly([15, 9], [20, 9], [20, 21]), poly([2.5, 21], [21.5, 21]), poly([7, 7], [8, 7]), poly([11, 7], [12, 7]), poly([7, 11], [8, 11]), poly([11, 11], [12, 11]), poly([7, 15], [8, 15]), poly([11, 15], [12, 15])],
  pin: [{ move: [12, 21.5], parts: [{ line: [6.5, 13] }, ...arc(12, 9, 6.5, 148, 392).parts], close: true }, circle(12, 9, 2.5)],
  plug: [poly([9, 2.5], [9, 7]), poly([15, 2.5], [15, 7]), { move: [6, 7], parts: [{ line: [18, 7] }, { line: [18, 11] }, ...arc(12, 11, 6, 0, 180).parts], close: true }, poly([12, 17], [12, 21.5])],
  wifi: [arc(12, 19, 15, 225, 315), arc(12, 19, 10, 225, 315), arc(12, 19, 5, 225, 315), poly([12, 18.6], [12, 19.4])],
  upload: [poly([12, 15], [12, 3]), poly([7, 8], [12, 3], [17, 8]), poly([3.5, 15], [3.5, 20.5], [20.5, 20.5], [20.5, 15])],
  download: [poly([12, 3], [12, 15]), poly([7, 10], [12, 15], [17, 10]), poly([3.5, 15], [3.5, 20.5], [20.5, 20.5], [20.5, 15])],
  layers: [closed([12, 3], [21.5, 8], [12, 13], [2.5, 8]), poly([2.5, 12], [12, 17], [21.5, 12]), poly([2.5, 16], [12, 21], [21.5, 16])],
  branch: [circle(6, 5, 2.5), circle(6, 19, 2.5), circle(18, 7, 2.5), poly([6, 7.5], [6, 16.5]), { move: [18, 9.5], parts: [{ cubic: [[18, 14], [6, 12], [6, 16.5]] }] }],
  hourglass: [poly([6, 2.5], [18, 2.5]), poly([6, 21.5], [18, 21.5]), closed([7, 2.5], [17, 2.5], [12, 12]), closed([12, 12], [17, 21.5], [7, 21.5])],
  star: [closed(...Array.from({ length: 10 }, (_, i): Pt => { const a = ((-90 + i * 36) * Math.PI) / 180; const r = i % 2 ? 4 : 9.5; return [12 + r * Math.cos(a), 12.5 + r * Math.sin(a)] }))],
  money: [rrect(2.5, 6, 19, 12, 1.5), circle(12, 12, 3), poly([5.5, 9], [5.5, 9.5]), poly([18.5, 14.5], [18.5, 15])],
  handshake: [poly([2.5, 8], [7, 8], [12, 12.5], [9.5, 15], [5.5, 11.5]), poly([21.5, 8], [17, 8], [13.5, 6], [9.5, 9.5]), poly([17, 8], [19.5, 14], [14.5, 19], [9.5, 15])],
}

/** Vertical squash of an arc/circle about y = cy (for the database's elliptical rims). */
function scaleY(s: Seg, cy: number, f: number): Seg {
  const sy = ([x, y]: Pt): Pt => [x, cy + (y - cy) * f]
  return { move: sy(s.move), parts: s.parts.map((p) => ('line' in p ? { line: sy(p.line) } : { cubic: p.cubic.map(sy) as [Pt, Pt, Pt] })), close: s.close }
}

export type PptPoint =
  | { x: number; y: number; moveTo?: boolean }
  | { x: number; y: number; curve: { type: 'cubic'; x1: number; y1: number; x2: number; y2: number } }
  | { close: true }

/** Points for pptxgenjs addShape(custGeom), in inches inside a box of the given size. */
export function iconPoints(name: string, size: number): PptPoint[] {
  const segs = ICONS[name]
  if (!segs) throw new Error(`Unknown icon ${name}`)
  const k = size / 24
  const out: PptPoint[] = []
  for (const s of segs) {
    out.push({ x: s.move[0] * k, y: s.move[1] * k, moveTo: true })
    for (const p of s.parts) {
      if ('line' in p) out.push({ x: p.line[0] * k, y: p.line[1] * k })
      else out.push({ x: p.cubic[2][0] * k, y: p.cubic[2][1] * k, curve: { type: 'cubic', x1: p.cubic[0][0] * k, y1: p.cubic[0][1] * k, x2: p.cubic[1][0] * k, y2: p.cubic[1][1] * k } })
    }
    if (s.close) out.push({ close: true })
  }
  return out
}
