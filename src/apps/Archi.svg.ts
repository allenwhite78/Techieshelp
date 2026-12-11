/**
 * SVG drawing of a laid-out landscape in ArchiMate 3.2 notation (drawn from the published
 * specification, not copied from any stencil set), or as a coloured systems map.
 */
import { EL, REL, index, relKey, type Landscape, type Layer } from './Archi.model'
import { K, PX, textW, type Box, type Layout, type Rect } from './Archi.layout'
import type { EdgeIn, RouteIn, RouteOut } from './Archi.route'

export type Style = 'archimate' | 'coloured'
export type Palette = 'standard' | 'chalkimate'
export const PALETTES: Record<Palette, Record<Layer, string>> = {
  standard: { business: '#FFFFB5', application: '#B5FFFF', technology: '#C9E7B7', physical: '#C9E7B7', motivation: '#CCCCFF', strategy: '#F5DEAA', implementation: '#FFE0E0', other: '#FFFFFF', common: '#EDEFF2' },
  chalkimate: { business: '#F6F5B1', application: '#B7E0E8', technology: '#CCFFCC', physical: '#CCFFCC', motivation: '#CCCCFF', strategy: '#F7E4B8', implementation: '#FCDFDF', other: '#FFFFFF', common: '#EDEFF2' },
}
const BAND = {
  business: { fill: '#FFFDE6', line: '#E2D98C', label: '#8A7F1E' },
  application: { fill: '#F4FBFC', line: '#9BD3DC', label: '#2D7C88' },
  technology: { fill: '#F3F9EE', line: '#A9CF95', label: '#4C7A33' },
}
const INK = '#2B2B2B'
const FONT = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif"

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const f1 = (n: number) => Math.round(n * 10) / 10

// ---------- Planning the routes ----------

export type Plan = RouteIn & { rels: { id: string; key: string; label?: string; from: string; to: string }[]; ends: Map<string, Rect[]> }

/** Everything the router needs, built from the layout. */
export function plan(m: Landscape, L: Layout, step = 0.05 * PX): Plan {
  const idx = index(m)
  const edges: EdgeIn[] = []
  const rels: Plan['rels'] = []
  const ends = new Map<string, Rect[]>()
  const owner = (id: string) => { const b = L.byId.get(id); return b?.kind === 'function' ? b.parent : b?.kind === 'component' ? b.id : undefined }
  const obstacleOf = (b: Box) => L.obstacles.find((o) => o === b) ?? L.obstacles.find((o) => o.x === b.x && o.y === b.y && o.w === b.w)
  m.relationships.forEach((r, i) => {
    const k = relKey(r.type)
    const a = L.byId.get(r.from), b = L.byId.get(r.to)
    if (!k || !a || !b || !idx.has(r.from) || !idx.has(r.to) || r.from === r.to || a.kind === 'band' || b.kind === 'band') return
    const id = `r${i}`
    edges.push({ id, from: a, to: b, label: r.label, exempt: [owner(r.from), owner(r.to)].filter(Boolean) as string[] })
    rels.push({ id, key: k, label: r.label, from: r.from, to: r.to })
    ends.set(id, [obstacleOf(a), obstacleOf(b)].filter(Boolean) as Rect[])
  })
  const softs = L.boxes.filter((b) => b.kind === 'component' && L.boxes.some((f) => f.parent === b.id)).map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h }))
  const cells = (L.width / step) * (L.height / step)
  const s = cells > 700_000 ? step * 2 : step
  return { width: L.width, height: L.height, step: s, clearance: 0.08 * PX, obstacles: L.obstacles, softs, edges, rels, ends }
}

// ---------- Text ----------

/** Wrap a name into at most `max` lines that fit `w` at `size` px. */
export function wrap(s: string, w: number, size: number, max = 3, bold = false): string[] {
  const words = s.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let cur = ''
  for (const word of words) {
    const t = cur ? `${cur} ${word}` : word
    if (textW(t, size, bold) <= w || !cur) cur = t
    else { lines.push(cur); cur = word }
  }
  if (cur) lines.push(cur)
  if (lines.length > max) { const keep = lines.slice(0, max); keep[max - 1] = keep[max - 1].replace(/\s*\S*$/, '') + '…'; return keep }
  return lines
}
function textBlock(lines: string[], cx: number, cy: number, size: number, opts: { anchor?: 'middle' | 'start'; weight?: number; fill?: string } = {}) {
  const lh = size * 1.22
  const y0 = cy - ((lines.length - 1) * lh) / 2 + size * 0.35
  return `<text x="${f1(cx)}" y="${f1(y0)}" font-size="${size}"${opts.weight ? ` font-weight="${opts.weight}"` : ''} text-anchor="${opts.anchor ?? 'middle'}" fill="${opts.fill ?? INK}">${lines.map((l, i) => `<tspan x="${f1(cx)}" dy="${i ? f1(lh) : 0}">${esc(l)}</tspan>`).join('')}</text>`
}

// ---------- Icons (16 × 16, drawn in the top-right corner) ----------

export function icon(el: string, x: number, y: number, fill: string, s = 1): string {
  const st = `fill="${fill}" stroke="${INK}" stroke-width="${f1(1.1 / s)}" stroke-linejoin="round"`
  const ln = `fill="none" stroke="${INK}" stroke-width="${f1(1.1 / s)}" stroke-linecap="round"`
  const g = (inner: string) => `<g transform="translate(${f1(x)},${f1(y)}) scale(${s})">${inner}</g>`
  const base = el.replace(/^(business|application|technology)-/, '')
  switch (el) {
    case 'application-component': return g(`<rect x="4" y="1.5" width="11" height="13" ${st}/><rect x="1.5" y="4" width="5" height="2.5" ${st}/><rect x="1.5" y="9.5" width="5" height="2.5" ${st}/>`)
    case 'business-actor': case 'stakeholder': if (el === 'business-actor') return g(`<circle cx="8" cy="3.5" r="2.5" ${st}/><path d="M8 6v5M3.5 8h9M8 11l-3.5 4M8 11l3.5 4" ${ln}/>`); break
    case 'node': return g(`<path d="M1 5.5L4 2.5H15V11.5L12 14.5H1Z" ${st}/><path d="M1 5.5H12V14.5M12 5.5L15 2.5" ${ln}/>`)
    case 'device': return g(`<rect x="1.5" y="1.5" width="13" height="9" rx="1.5" ${st}/><path d="M4.5 14.5L6 10.5H10L11.5 14.5Z" ${st}/>`)
    case 'system-software': return g(`<circle cx="10" cy="6" r="4.8" ${st}/><circle cx="7" cy="9" r="5.2" ${st}/>`)
    case 'communication-network': return g(`<path d="M4.5 4.5H14M2 11.5H11.5M4.5 4.5L2 11.5M14 4.5L11.5 11.5" ${ln}/><circle cx="4.5" cy="4.5" r="1.4" fill="${INK}"/><circle cx="14" cy="4.5" r="1.4" fill="${INK}"/><circle cx="2" cy="11.5" r="1.4" fill="${INK}"/><circle cx="11.5" cy="11.5" r="1.4" fill="${INK}"/>`)
    case 'artifact': return g(`<path d="M3 1H10L14 5V15H3Z" ${st}/><path d="M10 1V5H14" ${ln}/>`)
    case 'equipment': return g(`<circle cx="6" cy="10" r="3.6" ${st}/><circle cx="11.5" cy="4.5" r="2.6" ${st}/><path d="M6 5.5v1.2M6 13.3v1.2M1.6 10h1.2M9.2 10h1.2M11.5 1v1M11.5 7v1M8.3 4.5h1M13.7 4.5h1" ${ln}/>`)
    case 'facility': return g(`<path d="M1 15V6.5L5 9V6.5L9 9V3H11.5V1H14V15Z" ${st}/>`)
    case 'capability': return g(`<path d="M1 15H15V1H10.5V5.7H5.8V10.3H1Z" ${st}/><path d="M5.8 10.3V15M10.5 5.7V15M5.8 10.3H15M10.5 5.7H15" ${ln}/>`)
    case 'value-stream': return g(`<path d="M1 4H11L15 8L11 12H1L4 8Z" ${st}/>`)
    case 'resource': return g(`<rect x="1" y="4.5" width="12" height="7" rx="1.5" ${st}/><rect x="13" y="6.5" width="2" height="3" ${st}/><path d="M4 6.5v3M6.5 6.5v3M9 6.5v3" ${ln}/>`)
    case 'goal': return g(`<circle cx="8" cy="8" r="6.5" ${st}/><circle cx="8" cy="8" r="4" ${st}/><circle cx="8" cy="8" r="1.5" fill="${INK}"/>`)
    case 'requirement': return g(`<path d="M4 4H15L12 12H1Z" ${st}/>`)
    case 'principle': return g(`<rect x="2" y="1.5" width="12" height="13" ${st}/><path d="M8 4v6" stroke="${INK}" stroke-width="2"/><circle cx="8" cy="12.3" r="1" fill="${INK}"/>`)
    case 'driver': return g(`<circle cx="8" cy="8" r="4.5" ${st}/><circle cx="8" cy="8" r="1.4" fill="${INK}"/><path d="M8 1V15M1 8H15M3 3L13 13M13 3L3 13" ${ln}/>`)
    case 'assessment': return g(`<circle cx="6.5" cy="6.5" r="4.5" ${st}/><path d="M9.8 9.8L15 15" ${ln}/>`)
    case 'outcome': return g(`<circle cx="7" cy="9" r="5.5" ${st}/><circle cx="7" cy="9" r="3" ${st}/><circle cx="7" cy="9" r="1" fill="${INK}"/><path d="M7 9L14.5 1.5M11.5 1.5H14.5V4.5" ${ln}/>`)
    case 'constraint': return g(`<path d="M4 4H15L12 12H1Z" ${st}/><path d="M6.5 4L3.5 12" ${ln}/>`)
    case 'plateau': return g(`<path d="M5 3.5H15M3 8H13M1 12.5H11" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`)
    case 'work-package': return g(`<path d="M13 8A5 5 0 1 1 8 3" ${ln}/><path d="M7 1L9.5 3L7 5" ${ln}/>`)
    case 'location': return g(`<path d="M8 15C3.5 9.5 3 8 3 6A5 5 0 0 1 13 6C13 8 12.5 9.5 8 15Z" ${st}/><circle cx="8" cy="6" r="1.6" fill="${INK}"/>`)
    case 'grouping': return ''
    // Elements the diagram generator doesn't place yet, drawn for the reference pages and cheat sheets.
    case 'business-contract': return g(`<rect x="1.5" y="2.5" width="13" height="11" ${st}/><path d="M1.5 5.8H14.5M1.5 9.6H14.5" ${ln}/>`)
    case 'representation': case 'deliverable': return g(`<path d="M1.5 2.5H14.5V12C11.5 10 8 14.5 1.5 12.5Z" ${st}/>`)
    case 'product': return g(`<rect x="1.5" y="2.5" width="13" height="11" ${st}/><path d="M1.5 5.8H8V2.5" ${ln}/>`)
    case 'path': return g(`<path d="M3 8H13" ${ln} stroke-dasharray="2 1.6"/><path d="M4.5 5L1.5 8L4.5 11M11.5 5L14.5 8L11.5 11" ${ln}/>`)
    case 'distribution-network': return g(`<path d="M3 6.5H13M3 9.5H13" ${ln}/><path d="M4.5 4L1.5 8L4.5 12M11.5 4L14.5 8L11.5 12" ${ln}/>`)
    case 'material': return g(`<path d="M4.5 2H11.5L15 8L11.5 14H4.5L1 8Z" ${st}/><path d="M5.5 4H10.5M3.2 9.5L5.6 13.3M12.8 9.5L10.4 13.3" ${ln}/>`)
    case 'course-of-action': return g(`<circle cx="10" cy="6" r="4.5" ${st}/><circle cx="10" cy="6" r="2" ${st}/><path d="M1.5 14.5C2.5 10.5 4.5 8.5 7.5 7.5" ${ln}/><path d="M5.5 6.2L7.8 7.4L6.4 9.6" ${ln}/>`)
    case 'value': return g(`<ellipse cx="8" cy="8" rx="7" ry="4.5" ${st}/>`)
    case 'meaning': return g(`<path d="M4 12.5A3 3 0 0 1 3 6.8A3.5 3.5 0 0 1 8.5 4A3.2 3.2 0 0 1 13.6 6.5A2.8 2.8 0 0 1 12.5 12.5Z" ${st}/>`)
    case 'implementation-event': return g(`<path d="M1.5 4H11A4 4 0 0 1 11 12H1.5L4.5 8Z" ${st}/>`)
    case 'gap': return g(`<circle cx="8" cy="8" r="5.5" ${st}/><path d="M1 6.5H15M1 9.5H15" ${ln}/>`)
    case 'junction': return g(`<circle cx="8" cy="8" r="4" fill="${INK}"/>`)
  }
  switch (base) {
    case 'role': case 'stakeholder': return g(`<path d="M12 4H5A2.5 4 0 0 0 5 12H12" ${st}/><ellipse cx="12" cy="8" rx="2.5" ry="4" ${st}/>`)
    case 'collaboration': return g(`<circle cx="5.8" cy="8" r="4.5" fill="none" stroke="${INK}" stroke-width="1.1"/><circle cx="10.2" cy="8" r="4.5" fill="none" stroke="${INK}" stroke-width="1.1"/>`)
    case 'interface': return g(`<circle cx="10.5" cy="8" r="4" ${st}/><path d="M1 8H6.5" ${ln}/>`)
    case 'process': return g(`<path d="M1 6H9.5V3L15 8L9.5 13V10H1Z" ${st}/>`)
    case 'function': return g(`<path d="M3 15V5L8 1L13 5V15L8 11Z" ${st}/>`)
    case 'interaction': return g(`<path d="M7 2.5A5.5 5.5 0 0 0 7 13.5Z" ${st}/><path d="M9 2.5A5.5 5.5 0 0 1 9 13.5Z" ${st}/>`)
    case 'event': return g(`<path d="M1.5 4H11A4 4 0 0 1 11 12H1.5L4.5 8Z" ${st}/>`)
    case 'service': return g(`<rect x="1" y="4" width="14" height="8" rx="4" ${st}/>`)
    case 'object': case 'data-object': return g(`<rect x="1.5" y="2.5" width="13" height="11" ${st}/><path d="M1.5 5.8H14.5" ${ln}/>`)
  }
  return ''
}

// ---------- Element boxes ----------

const lighten = (hex: string, t: number) => {
  const n = parseInt(hex.slice(1), 16)
  const ch = (v: number) => Math.round(v + (255 - v) * t)
  return `#${[ch(n >> 16), ch((n >> 8) & 255), ch(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')}`
}
const darken = (hex: string, t: number) => {
  const n = parseInt(hex.slice(1), 16)
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * (1 - t)).toString(16).padStart(2, '0')).join('')}`
}
const isDark = (hex: string) => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 150 }

/** One ArchiMate element as a rectangle (rounded for behaviour, cut corners for motivation) with its corner icon. */
export function element(el: string, r: Rect, name: string, pal: Palette, opts: { fill?: string; titleTop?: boolean; size?: number } = {}): string {
  const def = EL[el] ?? EL['application-component']
  const fill = opts.fill ?? PALETTES[pal][def.layer]
  const stroke = darken(fill === '#FFFFFF' ? '#BBBBBB' : fill, 0.55)
  const { x, y, w, h } = r
  let shape: string
  if (def.aspect === 'behaviour') shape = `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="9" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>`
  else if (def.aspect === 'motivation') { const c = 7; shape = `<path d="M${f1(x + c)} ${f1(y)}H${f1(x + w - c)}L${f1(x + w)} ${f1(y + c)}V${f1(y + h - c)}L${f1(x + w - c)} ${f1(y + h)}H${f1(x + c)}L${f1(x)} ${f1(y + h - c)}V${f1(y + c)}Z" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>` }
  else if (el === 'business-object' || el === 'data-object') shape = `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/><path d="M${f1(x)} ${f1(y + 12)}H${f1(x + w)}" stroke="${stroke}" stroke-width="1"/>`
  else if (el === 'grouping') shape = `<path d="M${f1(x)} ${f1(y + 16)}V${f1(y + h)}H${f1(x + w)}V${f1(y + 16)}H${f1(x + Math.min(w, 120))}V${f1(y)}H${f1(x)}Z" fill="none" stroke="${INK}" stroke-width="1.1" stroke-dasharray="6 4"/>`
  else shape = `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>`
  const size = opts.size ?? 11
  const text = opts.titleTop
    ? textBlock(wrap(name, w - 40, 12.5, 2, true), x + 10, y + 14 + (wrap(name, w - 40, 12.5, 2, true).length - 1) * 7.5, 12.5, { anchor: 'start', weight: 600 })
    : textBlock(wrap(name, w - 26, size, h > 40 ? 3 : 2), x + w / 2 - 4, y + h / 2 + 2, size)
  return `<g>${shape}${icon(el, x + w - 20, y + 4, fill)}${text}</g>`
}

// ---------- Relationship markers ----------

/** Arrowheads and line ends for every relationship. `ink` and `prefix` let other drawings (walkthroughs) reuse them. */
export function markerDefs(ink = INK, prefix = 'mk', paper = '#FFFFFF'): string {
  return `<defs>
<marker id="${prefix}-fill" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0 0L10 5L0 10Z" fill="${ink}"/></marker>
<marker id="${prefix}-open" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="10" markerHeight="10" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0.5 0.5L9.5 5L0.5 9.5" fill="none" stroke="${ink}" stroke-width="1.2"/></marker>
<marker id="${prefix}-tri" viewBox="0 0 12 12" refX="11.5" refY="6" markerWidth="12" markerHeight="12" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0.6 0.6L11.4 6L0.6 11.4Z" fill="${paper}" stroke="${ink}" stroke-width="1.1"/></marker>
<marker id="${prefix}-small" viewBox="0 0 8 8" refX="7.5" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0.5 0.5L7.5 4L0.5 7.5" fill="none" stroke="${ink}" stroke-width="1.1"/></marker>
<marker id="${prefix}-dot" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="7" markerHeight="7" orient="auto" markerUnits="userSpaceOnUse"><circle cx="4" cy="4" r="3.3" fill="${ink}"/></marker>
<marker id="${prefix}-dia" viewBox="0 0 16 10" refX="0.5" refY="5" markerWidth="15" markerHeight="9" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0.5 5L8 0.6L15.5 5L8 9.4Z" fill="${ink}" stroke="${ink}"/></marker>
<marker id="${prefix}-dia-o" viewBox="0 0 16 10" refX="0.5" refY="5" markerWidth="15" markerHeight="9" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0.5 5L8 0.6L15.5 5L8 9.4Z" fill="${paper}" stroke="${ink}" stroke-width="1.1"/></marker>
</defs>`
}
/** Line style and ends for each relationship, from the ArchiMate 3.2 notation. */
export const REL_STYLE: Record<string, { dash?: string; start?: string; end?: string }> = {
  flow: { dash: '6 4', end: 'mk-fill' },
  serving: { end: 'mk-open' },
  realization: { dash: '6 4', end: 'mk-tri' },
  triggering: { end: 'mk-fill' },
  access: { dash: '1.5 3', end: 'mk-small' },
  association: {},
  assignment: { start: 'mk-dot', end: 'mk-fill' },
  composition: { start: 'mk-dia' },
  aggregation: { start: 'mk-dia-o' },
  specialization: { end: 'mk-tri' },
  influence: { dash: '6 4', end: 'mk-open' },
}
function line(key: string, pts: [number, number][], colour = INK, width = 1.2): string {
  const s = REL_STYLE[key] ?? {}
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${f1(p[0])} ${f1(p[1])}`).join('')
  return `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}${s.start ? ` marker-start="url(#${s.start})"` : ''}${s.end ? ` marker-end="url(#${s.end})"` : ''} stroke-linejoin="round"/>`
}

// ---------- The page ----------

export type RenderOpts = { style: Style; palette: Palette; showLabels: boolean; highlight?: string; archimate4?: boolean }

export function renderSvg(m: Landscape, L: Layout, routes: RouteOut[] | null, p: Plan, o: RenderOpts): string {
  const pal = o.palette
  const parts: string[] = []
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f1(L.width)} ${f1(L.height)}" width="${f1(L.width)}" height="${f1(L.height)}" font-family="${esc(FONT)}" role="img" aria-label="${esc(L.title ?? 'Architecture diagram')}">`)
  parts.push(`<title>${esc(L.title ?? 'Architecture diagram')}</title>`, markerDefs(), `<rect width="100%" height="100%" fill="#FFFFFF"/>`)
  if (L.title) parts.push(`<text x="${K.margin}" y="${K.margin + 24}" font-size="24" font-weight="700" fill="#1F2933">${esc(L.title)}</text>`)
  if (L.subtitle) parts.push(`<text x="${K.margin}" y="${K.margin + (L.title ? 48 : 22)}" font-size="13" fill="#52606D">${esc(L.subtitle)}</text>`)

  const coloured = o.style === 'coloured'
  for (const b of L.boxes) {
    const pick = b.kind !== 'band'
    if (pick) parts.push(`<g data-id="${esc(b.id)}"${o.highlight === b.id ? ' class="hl"' : ''}>`)
    if (b.kind === 'band') {
      const c = BAND[b.band!]
      parts.push(`<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" rx="10" fill="${c.fill}" stroke="${c.line}" stroke-width="1.4" stroke-dasharray="9 5"/><text x="${f1(b.x + 14)}" y="${f1(b.y + 22)}" font-size="13" font-weight="700" fill="${c.label}" letter-spacing="0.06em">${esc(b.name.toUpperCase())}</text>`)
    } else if (b.kind === 'group') {
      parts.push(`<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" rx="9" fill="#FFFFFF" fill-opacity="0.55" stroke="#8C8C8C" stroke-width="1.3" stroke-dasharray="7 4"/><text x="${f1(b.x + 12)}" y="${f1(b.y + 22)}" font-size="13.5" font-weight="700" fill="#333">${esc(b.name)}</text>`)
    } else if (b.kind === 'component') {
      const hasFns = L.boxes.some((f) => f.parent === b.id)
      if (coloured) {
        const col = /^#[0-9a-f]{6}$/i.test(b.colour ?? '') ? b.colour! : '#5B8DB8'
        const txt = isDark(col) ? '#FFFFFF' : '#1F2933'
        parts.push(`<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" rx="8" fill="${col}" stroke="${darken(col, 0.25)}" stroke-width="1.2"/>`)
        parts.push(textBlock(wrap(b.name, b.w - 20, 12.5, 2, true), b.x + (hasFns ? 10 : b.w / 2), hasFns ? b.y + 18 : b.y + b.h / 2, 12.5, { anchor: hasFns ? 'start' : 'middle', weight: 700, fill: txt }))
      } else {
        const base = PALETTES[pal][EL[b.el]?.layer ?? 'application']
        parts.push(element(b.el, b, b.name, pal, { fill: hasFns ? lighten(base, 0.45) : base, titleTop: hasFns }))
      }
    } else if (b.kind === 'function') {
      if (coloured) parts.push(`<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" rx="6" fill="#FFFFFF" stroke="#D0D7DE" stroke-width="1"/>${textBlock(wrap(b.name, b.w - 14, 11, 3), b.x + b.w / 2, b.y + b.h / 2, 11)}`)
      else parts.push(element(b.el, b, b.name, pal))
    } else if (b.kind === 'actor') {
      parts.push(coloured ? `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" rx="${f1(b.h / 2)}" fill="#FFF7D6" stroke="#C9B458" stroke-width="1.2"/>${icon('business-actor', b.x + 12, b.y + b.h / 2 - 8, '#FFF7D6')}${textBlock(wrap(b.name, b.w - 44, 12, 2), b.x + b.w / 2 + 10, b.y + b.h / 2, 12)}` : element(b.el, b, b.name, pal, { size: 12 }))
    } else if (b.kind === 'techframe') {
      const fill = coloured ? '#F1F5EF' : lighten(PALETTES[pal].technology, 0.55)
      if (b.el === 'grouping') parts.push(`<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" rx="9" fill="none" stroke="#4C7A33" stroke-width="1.3" stroke-dasharray="7 4"/><text x="${f1(b.x + 12)}" y="${f1(b.y + 22)}" font-size="13" font-weight="700" fill="#2F4F20">${esc(b.name)}</text>`)
      else parts.push(element(b.el, b, b.name, pal, { fill, titleTop: true }))
    } else if (b.kind === 'tech') {
      parts.push(coloured ? `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" rx="6" fill="#E3EFDC" stroke="#86A872" stroke-width="1.2"/>${textBlock(wrap(b.name, b.w - 16, 11.5, 2), b.x + b.w / 2, b.y + b.h / 2, 11.5)}` : element(b.el, b, b.name, pal))
    }
    if (pick) {
      if (o.highlight === b.id) parts.push(`<rect x="${f1(b.x - 3)}" y="${f1(b.y - 3)}" width="${f1(b.w + 6)}" height="${f1(b.h + 6)}" rx="8" fill="none" stroke="#0B6BCB" stroke-width="2.5"/>`)
      parts.push('</g>')
    }
  }

  // Lines and labels
  if (routes) {
    const labels: string[] = []
    const relOf = new Map(p.rels.map((r) => [r.id, r]))
    for (const r of routes) {
      if (!r) continue
      const rel = relOf.get(r.id)!
      const hl = o.highlight && [rel.from, rel.to, L.byId.get(rel.from)?.parent, L.byId.get(rel.to)?.parent].includes(o.highlight)
      const colour = !r.ok ? '#C0392B' : hl ? '#0B6BCB' : coloured ? '#4A5560' : INK
      parts.push(`<g data-rel="${r.id}">${line(rel.key, r.points, colour, hl ? 2 : 1.2)}</g>`)
      if (o.showLabels && rel.label && r.label) {
        const lines = wrap(rel.label, 120, 10, 2)
        const w = Math.max(...lines.map((l) => textW(l, 10))) + 8, h = lines.length * 12.2 + 4
        labels.push(`<g data-rel-label="${r.id}"><rect x="${f1(r.label.x - w / 2)}" y="${f1(r.label.y - h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="3" fill="#FFFFFF" fill-opacity="0.92"/>${textBlock(lines, r.label.x, r.label.y, 10, { fill: hl ? '#0B6BCB' : '#3E4C59' })}</g>`)
      }
    }
    parts.push(...labels)
  }

  // Legend
  const lg = L.legend
  parts.push(`<rect x="${f1(lg.x)}" y="${f1(lg.y)}" width="${f1(lg.w)}" height="${f1(lg.h)}" rx="8" fill="#FAFBFC" stroke="#D0D7DE"/><text x="${f1(lg.x + 14)}" y="${f1(lg.y + 22)}" font-size="13" font-weight="700" fill="#333">Legend</text>`)
  const cellW = K.legendCell, cellH = K.legendRow
  const perRow = Math.max(1, Math.floor((lg.w - 0.4 * PX) / cellW))
  let i = 0
  const pos = () => { const x = lg.x + 14 + (i % perRow) * cellW, y = lg.y + 0.5 * PX + Math.floor(i / perRow) * cellH; i++; return { x, y } }
  const legendEls = coloured ? lg.elements.filter((e) => ['business-actor', 'application-component', 'application-function'].includes(e)) : lg.elements
  for (const el of legendEls) {
    const { x, y } = pos()
    if (coloured) parts.push(`<rect x="${f1(x)}" y="${f1(y + 4)}" width="44" height="24" rx="5" fill="${el === 'application-component' ? '#5B8DB8' : el === 'business-actor' ? '#FFF7D6' : '#FFFFFF'}" stroke="#9AA5B1"/>`)
    else if (el === 'grouping') parts.push(`<rect x="${f1(x)}" y="${f1(y + 4)}" width="44" height="24" rx="4" fill="none" stroke="#8C8C8C" stroke-dasharray="5 3"/>`)
    else parts.push(`<rect x="${f1(x)}" y="${f1(y + 4)}" width="44" height="24" rx="${EL[el].aspect === 'behaviour' ? 6 : 0}" fill="${PALETTES[pal][EL[el].layer]}" stroke="${darken(PALETTES[pal][EL[el].layer], 0.55)}"/>${icon(el, x + 25, y + 6, PALETTES[pal][EL[el].layer], 0.95)}`)
    parts.push(`<text x="${f1(x + 54)}" y="${f1(y + 20)}" font-size="11.5" fill="#333">${esc(coloured && el === 'application-component' ? 'System (own colour)' : coloured && el === 'application-function' ? 'Function' : EL[el].label)}</text>`)
  }
  if (legendEls.length % perRow) i += perRow - (legendEls.length % perRow)
  for (const k of lg.relations) {
    const { x, y } = pos()
    parts.push(line(k, [[x, y + 16], [x + 46, y + 16]], coloured ? '#4A5560' : INK), `<text x="${f1(x + 56)}" y="${f1(y + 20)}" font-size="11.5" fill="#333">${esc(REL[k].label)}</text>`)
  }
  parts.push(`<text x="${f1(lg.x + lg.w - 10)}" y="${f1(lg.y + lg.h - 8)}" font-size="9.5" fill="#7B8794" text-anchor="end">${o.archimate4 ? 'ArchiMate 4 view (guidance). ' : ''}ArchiMate® is a registered trademark of The Open Group. Drawn with techieshelp.com</text>`)
  parts.push('</svg>')
  return parts.join('\n')
}
