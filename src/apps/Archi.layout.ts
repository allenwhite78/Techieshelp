/**
 * Page layout, ported from Chalkimate: title → Business band → capability groups in rows →
 * Technology band → legend. Distances are Chalkimate's (in inches), drawn at 72 px per inch.
 */
import { archType, EL, index, relKey, type Landscape, type Tech } from './Archi.model'

export const PX = 72
const IN = (v: number) => v * PX
export const K = {
  fnW: IN(1.6), fnH: IN(0.6), fnGap: IN(0.3), compHeader: IN(0.55), compPad: IN(0.3), compGap: IN(0.7),
  groupPad: IN(0.45), groupTitle: IN(0.45), groupGap: IN(1.1), margin: IN(0.8),
  bandLabel: IN(0.4), bandPad: IN(0.4), actorW: IN(1.6), actorH: IN(0.6), techW: IN(1.6), techH: IN(0.6), itemGap: IN(0.5),
  titleH: IN(0.95), bandGap: IN(0.5), legendCell: IN(2.7), legendRow: IN(0.5),
}

export type Rect = { x: number; y: number; w: number; h: number }
export type BoxKind = 'band' | 'group' | 'component' | 'function' | 'actor' | 'tech' | 'techframe'
export type Box = Rect & { id: string; kind: BoxKind; el: string; name: string; colour?: string; parent?: string; band?: 'business' | 'application' | 'technology'; titleW?: number }
export type Layout = {
  width: number
  height: number
  title?: string
  subtitle?: string
  boxes: Box[]
  /** Areas lines must not cross: boxes, component headers, group and band titles, the title and legend. */
  obstacles: Rect[]
  legend: Rect & { elements: string[]; relations: string[] }
  byId: Map<string, Box>
}

/** Rough text width for layout (Segoe UI / Helvetica at this size). */
export const textW = (s: string, size: number, bold = false) => s.length * size * (bold ? 0.58 : 0.53)

export function layout(m: Landscape): Layout {
  const idx = index(m)
  const boxes: Box[] = []
  const obstacles: Rect[] = []

  // ----- Components and their functions -----
  const fnsOf = new Map<string, typeof m.functions>()
  for (const f of m.functions) { if (!fnsOf.has(f.component)) fnsOf.set(f.component, []); fnsOf.get(f.component)!.push(f) }
  type CompSize = { id: string; w: number; h: number; cols: number }
  const compSize = new Map<string, CompSize>()
  for (const c of m.components) {
    const fns = fnsOf.get(c.id) ?? []
    const cols = Math.max(1, Math.min(fns.length || 1, Math.round(c.functionColumns || 1)))
    const rows = Math.ceil(fns.length / cols)
    const nameW = textW(c.name, 12.5, true) + IN(0.55)
    const w = Math.max(cols * K.fnW + (cols - 1) * K.fnGap + 2 * K.compPad, Math.min(nameW, IN(3.6)))
    const h = fns.length ? K.compHeader + rows * K.fnH + (rows - 1) * K.fnGap + K.compPad : K.compHeader + IN(0.45)
    compSize.set(c.id, { id: c.id, w, h, cols })
  }

  // ----- Groups (components laid out Components Per Row) -----
  const groupIds = new Set(m.groups.map((g) => g.id))
  const groups = [...m.groups]
  const orphanGroups = [...new Set(m.components.filter((c) => !groupIds.has(c.group)).map((c) => c.group || '_other'))]
  for (const id of orphanGroups) groups.push({ id, name: id === '_other' ? 'Other systems' : id })
  const compsOf = (gid: string) => m.components.filter((c) => (groupIds.has(c.group) ? c.group : c.group || '_other') === gid)
  type GroupSize = { id: string; w: number; h: number; cells: { id: string; dx: number; dy: number }[] }
  const gsize = new Map<string, GroupSize>()
  for (const g of groups) {
    const comps = compsOf(g.id)
    const per = Math.max(1, Math.round(g.componentsPerRow || Math.min(2, comps.length || 1)))
    const colW: number[] = [], rowH: number[] = []
    comps.forEach((c, i) => { const s = compSize.get(c.id)!; const col = i % per, row = Math.floor(i / per); colW[col] = Math.max(colW[col] ?? 0, s.w); rowH[row] = Math.max(rowH[row] ?? 0, s.h) })
    const cells = comps.map((c, i) => {
      const col = i % per, row = Math.floor(i / per)
      return { id: c.id, dx: K.groupPad + colW.slice(0, col).reduce((a, b) => a + b, 0) + col * K.compGap, dy: K.groupTitle + K.groupPad * 0.5 + rowH.slice(0, row).reduce((a, b) => a + b, 0) + row * K.compGap }
    })
    const inner = colW.reduce((a, b) => a + b, 0) + Math.max(0, colW.length - 1) * K.compGap
    const titleW = textW(g.name, 13.5, true) + IN(0.4)
    const w = Math.max(inner + 2 * K.groupPad, titleW, IN(2.4))
    const h = K.groupTitle + K.groupPad * 0.5 + rowH.reduce((a, b) => a + b, 0) + Math.max(0, rowH.length - 1) * K.compGap + K.groupPad
    gsize.set(g.id, { id: g.id, w, h: comps.length ? h : K.groupTitle + IN(0.6), cells })
  }

  // Group rows: by Row and Order when given; otherwise keep groups that exchange flows next to each other.
  const ownerGroup = new Map<string, string>()
  for (const c of m.components) ownerGroup.set(c.id, groupIds.has(c.group) ? c.group : c.group || '_other')
  for (const f of m.functions) { const g = ownerGroup.get(f.component); if (g) ownerGroup.set(f.id, g) }
  const placed = groups.filter((g) => g.row)
  const unplaced = groups.filter((g) => !g.row)
  const rowsMap = new Map<number, typeof groups>()
  for (const g of placed) { if (!rowsMap.has(g.row!)) rowsMap.set(g.row!, []); rowsMap.get(g.row!)!.push(g) }
  for (const r of rowsMap.values()) r.sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
  let rows = [...rowsMap.entries()].sort((a, b) => a[0] - b[0]).map(([, r]) => r)
  if (unplaced.length) {
    const aff = new Map<string, number>()
    const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)
    for (const r of m.relationships) { const a = ownerGroup.get(r.from), b = ownerGroup.get(r.to); if (a && b && a !== b) aff.set(key(a, b), (aff.get(key(a, b)) ?? 0) + 1) }
    const deg = (g: string) => [...aff.entries()].filter(([k]) => k.split('|').includes(g)).reduce((s, [, v]) => s + v, 0)
    const left = [...unplaced].sort((a, b) => deg(b.id) - deg(a.id))
    const chain = [left.shift()!]
    while (left.length) {
      let best = 0, bestScore = -1, atStart = false
      left.forEach((g, i) => {
        const s1 = aff.get(key(g.id, chain[chain.length - 1].id)) ?? 0, s0 = aff.get(key(g.id, chain[0].id)) ?? 0
        if (Math.max(s0, s1) > bestScore) { bestScore = Math.max(s0, s1); best = i; atStart = s0 > s1 }
      })
      const [g] = left.splice(best, 1)
      if (atStart) chain.unshift(g); else chain.push(g)
    }
    const per = Math.max(rows[0]?.length ?? 0, Math.min(4, Math.ceil(Math.sqrt(chain.length * 1.6))))
    for (let i = 0; i < chain.length; i += per) rows.push(chain.slice(i, i + per))
  }
  rows = rows.filter((r) => r.length)

  const rowSizes = rows.map((r) => ({ w: r.reduce((s, g) => s + gsize.get(g.id)!.w, 0) + (r.length - 1) * K.groupGap, h: Math.max(...r.map((g) => gsize.get(g.id)!.h)) }))
  const appInnerW = Math.max(0, ...rowSizes.map((r) => r.w))

  // ----- Actors (business band) and technology (bottom band) sizes -----
  const actorBoxes = m.actors.map((a) => ({ a, w: Math.max(K.actorW, Math.min(IN(2.6), textW(a.name, 12, false) + IN(0.6))) }))
  const techById = new Map(m.technology.map((t) => [t.id, t]))
  const kids = (id?: string) => m.technology.filter((t) => (t.parent && techById.has(t.parent) ? t.parent : undefined) === id && t.id !== t.parent)
  type TechUnit = { t: Tech; w: number; h: number; children: TechUnit[] }
  const techUnit = (t: Tech, depth = 0): TechUnit => {
    const ch = depth > 6 ? [] : kids(t.id).map((c) => techUnit(c, depth + 1))
    if (!ch.length) return { t, w: Math.max(K.techW, Math.min(IN(2.6), textW(t.name, 12, false) + IN(0.6))), h: K.techH, children: [] }
    const w = ch.reduce((s, c) => s + c.w, 0) + (ch.length - 1) * K.itemGap * 0.6 + 2 * IN(0.3)
    return { t, w: Math.max(w, textW(t.name, 12.5, true) + IN(0.7)), h: IN(0.5) + Math.max(...ch.map((c) => c.h)) + IN(0.3), children: ch }
  }
  const techRoots = kids(undefined).map((t) => techUnit(t))

  const contentW = Math.max(appInnerW + 2 * K.bandPad, actorBoxes.reduce((s, a) => s + a.w + K.itemGap, K.bandPad * 2), techRoots.reduce((s, u) => s + u.w + K.itemGap, K.bandPad * 2), IN(9))
  const width = contentW + 2 * K.margin
  let y = K.margin

  // Title
  const title = m.diagram.title, subtitle = m.diagram.subtitle
  if (title || subtitle) { obstacles.push({ x: K.margin, y, w: contentW, h: K.titleH - IN(0.2) }); y += K.titleH }

  const x0 = K.margin
  const groupX = new Map<string, number>() // centre x of each group, for placing actors and technology

  // Application band position is needed first for group centres; compute rows now (y filled later).
  const appRowsLayout = rows.map((r, ri) => {
    let x = x0 + (contentW - rowSizes[ri].w) / 2
    return r.map((g) => { const gx = x; x += gsize.get(g.id)!.w + K.groupGap; groupX.set(g.id, gx + gsize.get(g.id)!.w / 2); return { g, x: gx } })
  })

  /** Place items at their preferred centre x without overlaps, inside the content width. */
  const spread = <T,>(items: { item: T; w: number; want: number }[]) => {
    const sorted = [...items].sort((a, b) => a.want - b.want)
    const minX = x0 + K.bandPad, maxX = x0 + contentW - K.bandPad
    const xs: number[] = []
    sorted.forEach((it, i) => { const want = it.want - it.w / 2; xs[i] = Math.max(want, i ? xs[i - 1] + sorted[i - 1].w + K.itemGap : minX) })
    for (let i = sorted.length - 1; i >= 0; i--) { const lim = (i === sorted.length - 1 ? maxX : xs[i + 1] - K.itemGap) - sorted[i].w; if (xs[i] > lim) xs[i] = Math.max(minX, lim) }
    return sorted.map((it, i) => ({ item: it.item, x: xs[i], w: it.w }))
  }
  const evenly = (i: number, n: number) => x0 + (contentW * (i + 1)) / (n + 1)

  // ----- Business band -----
  if (m.actors.length) {
    const h = K.bandLabel + K.actorH + K.bandPad
    boxes.push({ id: '_band_business', kind: 'band', el: 'band', name: 'Business', x: x0, y, w: contentW, h, band: 'business' })
    obstacles.push({ x: x0, y, w: textW('Business', 13, true) + IN(0.4), h: K.bandLabel - IN(0.05) })
    const placedA = spread(actorBoxes.map((a, i) => ({ item: a.a, w: a.w, want: a.a.nearGroup && groupX.has(a.a.nearGroup) ? groupX.get(a.a.nearGroup)! : evenly(i, actorBoxes.length) })))
    for (const p of placedA) {
      const b: Box = { id: p.item.id, kind: 'actor', el: archType('actor', p.item.type), name: p.item.name, x: p.x, y: y + K.bandLabel, w: p.w, h: K.actorH, band: 'business' }
      boxes.push(b); obstacles.push(b)
    }
    y += h + K.bandGap
  }

  // ----- Application band with group rows -----
  if (rows.length) {
    const top = y
    y += K.bandLabel
    appRowsLayout.forEach((r, ri) => {
      const rh = rowSizes[ri].h
      for (const { g, x } of r) {
        const gs = gsize.get(g.id)!
        const gb: Box = { id: `_group_${g.id}`, kind: 'group', el: 'grouping', name: g.name, x, y, w: gs.w, h: rh, band: 'application', titleW: textW(g.name, 13.5, true) + IN(0.3) }
        boxes.push(gb)
        obstacles.push({ x: x + IN(0.05), y: y + IN(0.04), w: Math.min(gs.w - IN(0.1), gb.titleW!), h: K.groupTitle - IN(0.08) })
        for (const cell of gs.cells) {
          const c = m.components.find((x) => x.id === cell.id)!
          const s = compSize.get(c.id)!
          const cb: Box = { id: c.id, kind: 'component', el: archType('component', c.type), name: c.name, x: x + cell.dx, y: y + cell.dy, w: s.w, h: s.h, colour: c.colour, parent: gb.id, band: 'application' }
          boxes.push(cb)
          const fns = fnsOf.get(c.id) ?? []
          if (!fns.length) obstacles.push(cb)
          else obstacles.push({ x: cb.x, y: cb.y, w: cb.w, h: K.compHeader - IN(0.08) })
          fns.forEach((f, i) => {
            const col = i % s.cols, row = Math.floor(i / s.cols)
            const fb: Box = { id: f.id, kind: 'function', el: archType('function', f.type), name: f.name, x: cb.x + K.compPad + col * (K.fnW + K.fnGap) + (cb.w - (s.cols * K.fnW + (s.cols - 1) * K.fnGap) - 2 * K.compPad) / 2, y: cb.y + K.compHeader + row * (K.fnH + K.fnGap), w: K.fnW, h: K.fnH, parent: c.id, band: 'application' }
            boxes.push(fb); obstacles.push(fb)
          })
        }
      }
      y += rh + (ri < rows.length - 1 ? K.groupGap : 0)
    })
    y += K.bandPad
    boxes.splice(boxes.findIndex((b) => b.kind === 'group'), 0, { id: '_band_application', kind: 'band', el: 'band', name: 'Application', x: x0, y: top, w: contentW, h: y - top, band: 'application' })
    obstacles.push({ x: x0, y: top, w: textW('Application', 13, true) + IN(0.4), h: K.bandLabel - IN(0.05) })
    y += K.bandGap
  }

  // ----- Technology band -----
  if (techRoots.length) {
    const h = K.bandLabel + Math.max(...techRoots.map((u) => u.h)) + K.bandPad
    boxes.push({ id: '_band_technology', kind: 'band', el: 'band', name: 'Technology', x: x0, y, w: contentW, h, band: 'technology' })
    obstacles.push({ x: x0, y, w: textW('Technology', 13, true) + IN(0.4), h: K.bandLabel - IN(0.05) })
    const placedT = spread(techRoots.map((u, i) => ({ item: u, w: u.w, want: u.t.nearGroup && groupX.has(u.t.nearGroup) ? groupX.get(u.t.nearGroup)! : evenly(i, techRoots.length) })))
    const put = (u: TechUnit, x: number, yy: number, parent?: string) => {
      const el = archType('tech', u.t.type)
      const b: Box = { id: u.t.id, kind: u.children.length ? 'techframe' : 'tech', el, name: u.t.name, x, y: yy, w: u.w, h: u.h, parent, band: 'technology' }
      boxes.push(b)
      if (u.children.length) {
        obstacles.push({ x, y: yy, w: u.w, h: IN(0.42) })
        let cx = x + IN(0.3)
        for (const c of u.children) { put(c, cx, yy + IN(0.5), u.t.id); cx += c.w + K.itemGap * 0.6 }
      } else obstacles.push(b)
    }
    for (const p of placedT) put(p.item, p.x, y + K.bandLabel)
    y += h + K.bandGap
  }

  // ----- Legend: only the types actually used -----
  const used = new Set<string>()
  for (const b of boxes) if (b.kind !== 'band' && b.kind !== 'group' && b.el !== 'grouping') used.add(b.el)
  if (boxes.some((b) => b.kind === 'group' || b.el === 'grouping')) used.add('grouping')
  const elOrder = Object.keys(EL)
  const elements = [...used].filter((k) => EL[k]).sort((a, b) => elOrder.indexOf(a) - elOrder.indexOf(b))
  const relSet = new Set<string>()
  for (const r of m.relationships) { const k = relKey(r.type); if (k && idx.has(r.from) && idx.has(r.to)) relSet.add(k) }
  const relations = ['flow', 'serving', 'realization', 'triggering', 'access', 'association', 'assignment', 'composition', 'aggregation', 'specialization', 'influence'].filter((k) => relSet.has(k))
  const cellW = K.legendCell, cellH = K.legendRow
  const perRow = Math.max(1, Math.floor((contentW - IN(0.4)) / cellW))
  const legendRows = Math.ceil(elements.length / perRow) + Math.ceil(relations.length / perRow)
  const legendH = IN(0.5) + legendRows * cellH + IN(0.2)
  const legend = { x: x0, y, w: contentW, h: legendH, elements, relations }
  obstacles.push(legend)
  y += legendH

  const height = y + K.margin
  return { width, height, title, subtitle, boxes, obstacles, legend, byId: new Map(boxes.map((b) => [b.id, b])) }
}
