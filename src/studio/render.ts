/**
 * Draws a Studio view as SVG (D2: viewing and thumbnails; the editor in D3 builds on it).
 * ArchiMate shapes come from the shared notation drawing (src/apps/Archi.svg.ts); C4 shapes follow the
 * C4 model's usual conventions. Text is always escaped.
 */
import { element as archimateElement, esc, markerDefs, REL_STYLE } from '../apps/Archi.svg'
import type { StudioElement, StudioProject, StudioView, ViewNode } from './model'
import { groupStyle, iconHref, type CloudVendor } from './cloud'

const INK = '#2B2B2B'
const f1 = (n: number) => Math.round(n * 10) / 10

/** C4 colours as commonly drawn (Structurizr's defaults). */
export const C4_STYLE: Record<string, { fill: string; text: string; label: string; stroke?: string }> = {
  person: { fill: '#08427B', text: '#FFFFFF', label: 'Person' },
  'software-system': { fill: '#1168BD', text: '#FFFFFF', label: 'Software System' },
  'external-system': { fill: '#8A8A8A', text: '#FFFFFF', label: 'Software System' },
  container: { fill: '#438DD5', text: '#FFFFFF', label: 'Container' },
  database: { fill: '#438DD5', text: '#FFFFFF', label: 'Container' },
  component: { fill: '#85BBF0', text: '#000000', label: 'Component' },
  boundary: { fill: 'none', text: '#444444', label: 'Boundary', stroke: '#8A8A8A' },
  'deployment-node': { fill: '#FFFFFF', text: '#333333', label: 'Deployment Node', stroke: '#888888' },
}

function wrap(text: string, width: number, size: number, maxLines = 3): string[] {
  const per = Math.max(4, Math.floor(width / (size * 0.56)))
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let cur = ''
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > per && cur) { lines.push(cur); cur = w } else cur = (cur + ' ' + w).trim()
  }
  if (cur) lines.push(cur)
  if (lines.length > maxLines) { lines.length = maxLines; lines[maxLines - 1] = `${lines[maxLines - 1]!.slice(0, per - 1)}…` }
  return lines
}
const text = (lines: string[], x: number, y: number, size: number, fill: string, weight?: number, anchor = 'middle') =>
  lines.map((l, i) => `<text x="${f1(x)}" y="${f1(y + i * size * 1.25)}" font-size="${size}" text-anchor="${anchor}" fill="${fill}"${weight ? ` font-weight="${weight}"` : ''}>${esc(l)}</text>`).join('')

function c4Shape(type: string, n: ViewNode, name: string, tech?: string, desc?: string): string {
  const s = C4_STYLE[type] ?? C4_STYLE.container!
  const { x, y, w, h } = n
  if (n.container || type === 'boundary' || type === 'deployment-node') {
    const label = `[${s.label}${tech ? `: ${tech}` : ''}]`
    return `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="8" fill="${type === 'deployment-node' ? '#FFFFFF' : 'none'}" stroke="${s.stroke ?? '#8A8A8A'}" stroke-dasharray="${type === 'deployment-node' ? '' : '8 5'}" stroke-width="1.3"/>`
      + text([name], x + 12, y + h - 26, 13, '#333', 700, 'start') + text([label], x + 12, y + h - 10, 10.5, '#555', undefined, 'start')
  }
  const kind = `[${s.label}${tech ? `: ${tech}` : ''}]`
  const body = [...wrap(name, w - 20, 13, 2)]
  const lines = desc ? wrap(desc, w - 20, 10.5, 3) : []
  const total = body.length * 16 + 14 + lines.length * 13
  let ty = y + h / 2 - total / 2 + 12
  const parts: string[] = []
  if (type === 'person') {
    const r = Math.min(18, h * 0.18)
    parts.push(`<circle cx="${f1(x + w / 2)}" cy="${f1(y + r)}" r="${f1(r)}" fill="${s.fill}"/><rect x="${f1(x)}" y="${f1(y + r * 1.6)}" width="${f1(w)}" height="${f1(h - r * 1.6)}" rx="22" fill="${s.fill}"/>`)
    ty += r * 0.8
  } else if (type === 'database') {
    const e = 9
    parts.push(`<path d="M${f1(x)} ${f1(y + e)}V${f1(y + h - e)}A${f1(w / 2)} ${e} 0 0 0 ${f1(x + w)} ${f1(y + h - e)}V${f1(y + e)}" fill="${s.fill}" stroke="#2E6295"/><ellipse cx="${f1(x + w / 2)}" cy="${f1(y + e)}" rx="${f1(w / 2)}" ry="${e}" fill="${s.fill}" stroke="#2E6295"/>`)
    ty += 6
  } else {
    parts.push(`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="8" fill="${s.fill}" stroke="${type === 'external-system' ? '#6B6B6B' : '#0B4884'}"/>`)
  }
  parts.push(text(body, x + w / 2, ty, 13, s.text, 700))
  ty += body.length * 16
  parts.push(text([kind], x + w / 2, ty, 10, s.text))
  ty += 16
  if (lines.length) parts.push(text(lines, x + w / 2, ty, 10.5, s.text))
  return `<g>${parts.join('')}</g>`
}

/** An AWS or Azure icon with its name underneath (and the product name, if the name differs), or a group frame. */
function cloudShape(e: StudioElement, n: ViewNode, thumbnail?: boolean): string {
  const vendor = e.notation as CloudVendor
  const g = groupStyle(vendor, e.type)
  const { x, y, w, h } = n
  if (g) {
    const icon = g.icon ? iconHref(vendor, g.icon) : null
    const tx = icon ? x + 34 : x + 10
    return `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${g.fill ?? '#FFFFFF'}" fill-opacity="${g.fill ? 1 : 0}" stroke="${g.stroke}" stroke-width="1.5"${g.dash ? ' stroke-dasharray="7 4"' : ''}/>`
      + (icon ? `<image href="${icon}" x="${f1(x)}" y="${f1(y)}" width="26" height="26"/>` : '')
      + text([e.name || g.label], tx, y + 17, 12, g.stroke, 600, 'start')
  }
  const href = iconHref(vendor, e.type)
  const size = Math.max(24, Math.min(48, w - 20, h - 40))
  const parts = [`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="#FFFFFF" fill-opacity="0"/>`]
  parts.push(href ? `<image href="${href}" x="${f1(x + w / 2 - size / 2)}" y="${f1(y + 4)}" width="${size}" height="${size}"/>` : `<rect x="${f1(x + w / 2 - size / 2)}" y="${f1(y + 4)}" width="${size}" height="${size}" rx="6" fill="#E9EBED" stroke="#7D8998"/>`)
  const name = wrap(e.name, w + 10, 11.5, 2)
  parts.push(text(name, x + w / 2, y + size + 20, 11.5, '#232F3E', 600))
  if (!thumbnail && e.technology && e.technology !== e.name) parts.push(text(wrap(e.technology, w + 10, 10, 2), x + w / 2, y + size + 20 + name.length * 14.5, 10, '#545B64'))
  return `<g>${parts.join('')}</g>`
}

const centre = (n: ViewNode) => [n.x + n.w / 2, n.y + n.h / 2] as const
/** Where the straight line between two boxes leaves the first box. */
function edgePoint(a: ViewNode, b: ViewNode): [number, number] {
  const [ax, ay] = centre(a), [bx, by] = centre(b)
  const dx = bx - ax, dy = by - ay
  if (!dx && !dy) return [ax, ay]
  const sx = dx ? (a.w / 2) / Math.abs(dx) : Infinity, sy = dy ? (a.h / 2) / Math.abs(dy) : Infinity
  const s = Math.min(sx, sy)
  return [ax + dx * s, ay + dy * s]
}

export type RenderViewOpts = {
  /** Small preview: no relationship labels. */
  thumbnail?: boolean
  pad?: number
  /** Editor: a fixed viewBox (kept still while dragging). */
  bounds?: { x: number; y: number; w: number; h: number }
  /** Editor: selection outlines, line hit areas, and resize and connect handles. */
  edit?: { selected: string[]; selectedRel?: string | null; preview?: { from: string; x: number; y: number } | null; target?: string | null }
}

/** The view's bounding box, for the viewBox. */
export function viewBounds(v: StudioView, pad = 30) {
  if (!v.nodes.length) return { x: 0, y: 0, w: 800, h: 500 }
  const x0 = Math.min(...v.nodes.map((n) => n.x)) - pad, y0 = Math.min(...v.nodes.map((n) => n.y)) - pad
  const x1 = Math.max(...v.nodes.map((n) => n.x + n.w)) + pad, y1 = Math.max(...v.nodes.map((n) => n.y + n.h)) + pad
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}

export function renderView(p: StudioProject, viewId: string, o: RenderViewOpts = {}): string {
  const v = p.views.find((x) => x.id === viewId) ?? p.views[0]
  if (!v) return ''
  const els = new Map(p.elements.map((e) => [e.id, e]))
  const rels = new Map(p.relationships.map((r) => [r.id, r]))
  const at = new Map(v.nodes.map((n) => [n.element, n]))
  const b = o.bounds ?? viewBounds(v, o.pad ?? 30)
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f1(b.x)} ${f1(b.y)} ${f1(b.w)} ${f1(b.h)}" font-family="'Segoe UI', 'Helvetica Neue', Arial, sans-serif" role="img" aria-label="${esc(`${p.name}: ${v.name}`)}">`,
    `<title>${esc(`${p.name}: ${v.name}`)}</title>`,
    markerDefs(INK, 'mk'),
    `<marker id="c4-arrow" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0 0L10 5L0 10Z" fill="#707070"/></marker>`,
    `<marker id="cloud-arrow" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0 0L10 5L0 10Z" fill="#545B64"/></marker>`,
    `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" fill="#FFFFFF"/>`,
  ]
  // Containers first (behind), then edges, then boxes, so lines run under boxes but over containers.
  const ordered = [...v.nodes].sort((a, c) => Number(Boolean(c.container)) - Number(Boolean(a.container)))
  const drawNode = (n: ViewNode) => {
    const e = els.get(n.element)
    if (!e) return ''
    const node = n
    if (e.notation === 'archimate') {
      if (e.type === 'grouping' || n.container && e.type === 'grouping') {
        return `<g data-el="${esc(e.id)}"><rect x="${f1(n.x)}" y="${f1(n.y)}" width="${f1(n.w)}" height="${f1(n.h)}" rx="6" fill="none" stroke="#8C8C8C" stroke-dasharray="7 4" stroke-width="1.2"/>${text([e.name], n.x + 10, n.y + 20, 12.5, '#333', 700, 'start')}</g>`
      }
      return `<g data-el="${esc(e.id)}">${archimateElement(e.type, node, e.name, 'standard', { titleTop: n.container, size: 12 })}</g>`
    }
    if (e.notation === 'aws' || e.notation === 'azure') return `<g data-el="${esc(e.id)}">${cloudShape(e, node, o.thumbnail)}</g>`
    return `<g data-el="${esc(e.id)}">${c4Shape(e.type, node, e.name, e.technology, o.thumbnail ? undefined : e.description)}</g>`
  }
  for (const n of ordered.filter((x) => x.container)) parts.push(drawNode(n))
  for (const edge of v.edges) {
    const r = rels.get(edge.relationship)
    if (!r) continue
    const a = at.get(r.source), c = at.get(r.target)
    if (!a || !c) continue
    const [x1, y1] = edgePoint(a, c), [x2, y2] = edgePoint(c, a)
    if (r.notation === 'archimate') {
      const s = REL_STYLE[r.type] ?? {}
      parts.push(`<path d="M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}" fill="none" stroke="${INK}" stroke-width="1.2"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}${s.start ? ` marker-start="url(#${s.start})"` : ''}${s.end ? ` marker-end="url(#${s.end})"` : ''}/>`)
    } else if (r.notation === 'aws' || r.notation === 'azure') {
      parts.push(`<path d="M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}" fill="none" stroke="#545B64" stroke-width="1.5" marker-end="url(#cloud-arrow)"/>`)
    } else {
      parts.push(`<path d="M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}" fill="none" stroke="#707070" stroke-width="1.3" stroke-dasharray="6 4" marker-end="url(#c4-arrow)"/>`)
    }
    if (o.edit) parts.push(`<path data-rel="${esc(r.id)}" d="M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}" fill="none" stroke="${o.edit.selectedRel === r.id ? '#0EA5E9' : 'transparent'}" stroke-opacity="${o.edit.selectedRel === r.id ? 0.5 : 1}" stroke-width="10" style="cursor:pointer"/>`)
    const label = [r.name ?? '', r.technology ? `[${r.technology}]` : ''].filter((l): l is string => Boolean(l))
    if (!o.thumbnail && label.length) {
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2
      const w = Math.max(...label.map((l) => l.length)) * 5.6 + 10
      parts.push(`<rect x="${f1(mx - w / 2)}" y="${f1(my - 9)}" width="${f1(w)}" height="${label.length * 13 + 4}" rx="3" fill="#FFFFFF" fill-opacity="0.92"/>${text(label, mx, my + 3, 10, '#444')}`)
    }
  }
  for (const n of ordered.filter((x) => !x.container)) parts.push(drawNode(n))
  if (o.edit) parts.push(editOverlay(v, o.edit))
  parts.push('</svg>')
  return parts.join('')
}

/** Selection outlines and handles. The handles carry data-handle so the canvas knows what was grabbed. */
function editOverlay(v: StudioView, e: NonNullable<RenderViewOpts['edit']>): string {
  const out: string[] = []
  const at = new Map(v.nodes.map((n) => [n.element, n]))
  for (const id of e.selected) {
    const n = at.get(id)
    if (n) out.push(`<rect x="${f1(n.x - 4)}" y="${f1(n.y - 4)}" width="${f1(n.w + 8)}" height="${f1(n.h + 8)}" rx="6" fill="none" stroke="#0EA5E9" stroke-width="2" stroke-dasharray="5 3" pointer-events="none"/>`)
  }
  if (e.target) {
    const n = at.get(e.target)
    if (n) out.push(`<rect x="${f1(n.x - 5)}" y="${f1(n.y - 5)}" width="${f1(n.w + 10)}" height="${f1(n.h + 10)}" rx="6" fill="none" stroke="#16A34A" stroke-width="3" pointer-events="none"/>`)
  }
  if (e.preview) {
    const n = at.get(e.preview.from)
    if (n) out.push(`<path d="M${f1(n.x + n.w / 2)} ${f1(n.y + n.h / 2)}L${f1(e.preview.x)} ${f1(e.preview.y)}" stroke="#0EA5E9" stroke-width="2" stroke-dasharray="6 4" fill="none" pointer-events="none"/>`)
  }
  if (e.selected.length === 1 && !e.preview) {
    const n = at.get(e.selected[0]!)
    if (n) {
      out.push(`<rect data-handle="resize" x="${f1(n.x + n.w - 5)}" y="${f1(n.y + n.h - 5)}" width="14" height="14" rx="2" fill="#FFFFFF" stroke="#0EA5E9" stroke-width="2" style="cursor:nwse-resize"><title>Drag to resize</title></rect>`)
      out.push(`<circle data-handle="connect" cx="${f1(n.x + n.w + 14)}" cy="${f1(n.y + n.h / 2)}" r="8" fill="#0EA5E9" stroke="#FFFFFF" stroke-width="2" style="cursor:crosshair"><title>Drag to another shape to connect</title></circle>`)
    }
  }
  return `<g class="sd-overlay">${out.join('')}</g>`
}
