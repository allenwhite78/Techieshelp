/**
 * Draws a scene as SVG. The base drawing holds every element a scene can ever show, each with an id;
 * a frame is a set of attribute changes on those ids. The same code serves the server render, the
 * live player (which sets attributes, never re-rendering React per frame) and video export.
 */
import { EL, REL } from '../apps/Archi.model'
import { element, esc, icon, markerDefs, REL_STYLE, wrap } from '../apps/Archi.svg'
import { textW } from '../apps/Archi.layout'
import { boxOf, length, pathD, pointAt, r1, route, type Box, type Pt } from './geometry'
import type { Frame } from './state'
import type { Accent, Edge, Node, Scene, VendorIcon } from './types'
import { admPhase } from '../reference/togaf'

export type Theme = {
  name: 'light' | 'dark'
  paper: string
  ink: string
  text: string
  muted: string
  panel: string
  line: string
  accents: Record<Accent, string>
  onAccent: string
}
export const THEMES: Record<'light' | 'dark', Theme> = {
  light: {
    name: 'light', paper: '#FFFFFF', ink: '#2B2B2B', text: '#1F2933', muted: '#52606D', panel: '#F6F8FB', line: '#D5DCE6',
    accents: { cyan: '#0E7490', violet: '#6D28D9', lime: '#4D7C0F', amber: '#B45309', rose: '#BE123C', blue: '#1D4ED8' }, onAccent: '#FFFFFF',
  },
  dark: {
    name: 'dark', paper: '#0E121A', ink: '#C9D3E2', text: '#E8EDF5', muted: '#9AA6B8', panel: '#151B27', line: '#2A3344',
    accents: { cyan: '#22D3EE', violet: '#A78BFA', lime: '#A3E635', amber: '#FBBF24', rose: '#FB7185', blue: '#60A5FA' }, onAccent: '#06080C',
  },
}
const TONE: Record<'ok' | 'warn' | 'fail', { accent: Accent; mark: string }> = { ok: { accent: 'lime', mark: '✓' }, warn: { accent: 'amber', mark: '!' }, fail: { accent: 'rose', mark: '✕' } }
const FONT = "'Geist', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif"

// ---------- A tiny element tree, so frames can override attributes when serialising ----------

export type El = { t: string; a?: Record<string, string | number | undefined>; c?: (El | string)[]; raw?: string }
export type Ops = Record<string, Record<string, string>>

export function toSvg(el: El, ops: Ops = {}): string {
  const id = el.a?.id as string | undefined
  const attrs = { ...el.a, ...(id ? ops[id] : undefined) }
  const text = attrs['#text']
  delete attrs['#text']
  const a = Object.entries(attrs).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => ` ${k}="${esc(String(v))}"`).join('')
  const inner = text !== undefined ? esc(String(text)) : (el.raw ?? '') + (el.c ?? []).map((c) => (typeof c === 'string' ? esc(c) : toSvg(c, ops))).join('')
  return `<${el.t}${a}>${inner}</${el.t}>`
}

// ---------- Ids ----------

export const ID = {
  node: (u: string, id: string) => `${u}n-${id}`,
  hl: (u: string, id: string) => `${u}h-${id}`,
  group: (u: string, id: string) => `${u}g-${id}`,
  edge: (u: string, id: string) => `${u}e-${id}`,
  edgePath: (u: string, id: string) => `${u}ep-${id}`,
  mask: (u: string, id: string) => `${u}em-${id}`,
  maskPath: (u: string, id: string) => `${u}emp-${id}`,
  glow: (u: string, id: string) => `${u}eg-${id}`,
  packet: (u: string, key: string) => `${u}pk-${key}`,
  badge: (u: string, key: string) => `${u}bd-${key}`,
  label: (u: string, key: string) => `${u}lb-${key}`,
  text: (u: string, id: string) => `${u}et-${id}`,
}

// ---------- Shapes ----------

const g = (a: El['a'], c: (El | string)[] = []): El => ({ t: 'g', a, c })
const raw = (s: string): El => ({ t: 'g', raw: s })

function textLines(lines: string[], x: number, y: number, size: number, fill: string, opts: { weight?: number; anchor?: string } = {}): El {
  const lh = size * 1.25
  return {
    t: 'text',
    a: { x: r1(x), y: r1(y), 'font-size': size, fill, 'text-anchor': opts.anchor ?? 'middle', 'font-weight': opts.weight },
    c: lines.map((l, i) => ({ t: 'tspan', a: { x: r1(x), dy: i ? r1(lh) : 0 }, c: [l] })),
  }
}

/** In-house line icons for network diagrams (no vendor artwork). Drawn in a 40×40 box. */
export function netIcon(kind: string, x: number, y: number, ink: string, fill: string): string {
  const s = `fill="${fill}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`
  const l = `fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"`
  const T = (inner: string) => `<g transform="translate(${r1(x)},${r1(y)})">${inner}</g>`
  switch (kind) {
    case 'client': return T(`<rect x="4" y="6" width="32" height="21" rx="2" ${s}/><path d="M14 34h12M20 27v7" ${l}/>`)
    case 'server': return T(`<rect x="8" y="3" width="24" height="10" rx="2" ${s}/><rect x="8" y="15" width="24" height="10" rx="2" ${s}/><rect x="8" y="27" width="24" height="10" rx="2" ${s}/><path d="M13 8h2M13 20h2M13 32h2" ${l}/>`)
    case 'router': return T(`<circle cx="20" cy="20" r="15" ${s}/><path d="M12 15h12l-3-3M28 25H16l3 3" ${l}/>`)
    case 'firewall': return T(`<rect x="4" y="6" width="32" height="28" ${s}/><path d="M4 15h32M4 25h32M14 6v9M26 15v10M14 25v9" ${l}/>`)
    case 'switch': return T(`<rect x="3" y="12" width="34" height="16" rx="3" ${s}/><path d="M9 18h4M16 18h4M23 18h4M9 23h18" ${l}/>`)
    case 'load-balancer': return T(`<circle cx="20" cy="20" r="15" ${s}/><path d="M8 20h8M16 20l10-7M16 20h10M16 20l10 7" ${l}/><path d="M24 11l3 2-3 2M24 18l3 2-3 2M24 25l3 2-3 2" ${l}/>`)
    case 'cloud': return T(`<path d="M11 31h19a7 7 0 0 0 0-14 10 10 0 0 0-19-2 8 8 0 0 0 0 16z" ${s}/>`)
    case 'database': return T(`<ellipse cx="20" cy="9" rx="13" ry="5" ${s}/><path d="M7 9v22c0 3 6 5 13 5s13-2 13-5V9" ${s}/><path d="M7 20c0 3 6 5 13 5s13-2 13-5" ${l}/>`)
    case 'dns': return T(`<circle cx="20" cy="20" r="15" ${s}/><path d="M5 20h30M20 5c-6 7-6 23 0 30M20 5c6 7 6 23 0 30" ${l}/>`)
    case 'certificate': return T(`<rect x="5" y="6" width="30" height="22" rx="2" ${s}/><path d="M10 13h20M10 19h12" ${l}/><circle cx="27" cy="27" r="5" ${s}/><path d="M24 31l-1 6 4-2 4 2-1-6" ${l}/>`)
    case 'user': return T(`<circle cx="20" cy="13" r="7" ${s}/><path d="M7 36c0-8 6-12 13-12s13 4 13 12" ${s}/>`)
  }
  return ''
}

// ---------- Official AWS and Azure icons ----------
// Drawn exactly as supplied: never recoloured, cropped, rotated or stretched (the viewBox keeps the aspect ratio).
// The full product name always sits under the icon. Highlights are the usual ring around the box, never a recolour.

/** One icon as a nested SVG. Ids inside are re-prefixed per use, so two copies on one page never share a gradient. */
export function vendorIconSvg(ic: VendorIcon, th: Theme, x: number, y: number, size: number, prefix: string): string {
  const v = th.name === 'dark' && ic.dark ? ic.dark : ic.light
  const body = v.body.replace(/id="|url\(#|href="#/g, (m) => m + prefix)
  return `<svg x="${r1(x)}" y="${r1(y)}" width="${r1(size)}" height="${r1(size)}" viewBox="${v.viewBox}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">${body}</svg>`
}

function vendorNode(n: Node, b: Box, th: Theme, ic: VendorIcon | undefined, prefix: string): El {
  const hit: El = { t: 'rect', a: { x: r1(b.x), y: r1(b.y), width: r1(b.w), height: r1(b.h), rx: 10, fill: th.paper, 'fill-opacity': 0 } }
  if (!ic) {
    // No official icon (Entra ID, for one, isn't in the Azure set): a plain labelled box.
    const lines = wrap(n.label, b.w - 16, 12, 2, true)
    return g({}, [
      { t: 'rect', a: { x: r1(b.x), y: r1(b.y), width: r1(b.w), height: r1(b.h), rx: 10, fill: th.panel, stroke: th.line, 'stroke-width': 1.2 } },
      textLines(lines, b.x + b.w / 2, b.y + b.h / 2 + (lines.length > 1 ? -3 : 4) - (n.sublabel ? 6 : 0), 12, th.text, { weight: 600 }),
      ...(n.sublabel ? [textLines([n.sublabel], b.x + b.w / 2, b.y + b.h - 10, 10, th.muted)] : []),
    ])
  }
  // Icon, then the node's own name, then the full product name (both vendors ask for it near the icon) and any detail.
  const label = wrap(n.label, b.w - 4, 11.5, 2, true)
  const extra = [...(n.label.toLowerCase().includes(ic.name.toLowerCase()) ? [] : [ic.name]), ...(n.sublabel ? [n.sublabel] : [])]
  const size = Math.max(24, Math.min(48, b.w - 8, b.h - 18 - label.length * 14 - extra.length * 13))
  const ty = b.y + size + 20
  return g({}, [
    hit,
    raw(vendorIconSvg(ic, th, b.x + (b.w - size) / 2, b.y + 4, size, prefix)),
    textLines(label, b.x + b.w / 2, ty, 11.5, th.text, { weight: 600 }),
    ...extra.map((t, i) => textLines(wrap(t, b.w + 20, 10, 1, false), b.x + b.w / 2, ty + label.length * 14 + i * 13, 10, th.muted)),
  ])
}

/** AWS group boundaries, in AWS's own colours (Architecture Icons guidelines). Azure groups are a grey dashed box. */
const AWS_GROUP: Record<string, { stroke: string; dash?: string; fill?: boolean }> = {
  'grp-cloud': { stroke: '#232F3E' },
  'grp-account': { stroke: '#E7157B' },
  'grp-region': { stroke: '#00A4A6', dash: '6 4' },
  az: { stroke: '#147EBA', dash: '6 4' },
  'grp-vpc': { stroke: '#8C4FFF' },
  'grp-public-subnet': { stroke: '#7AA116', fill: true },
  'grp-private-subnet': { stroke: '#00A4A6', fill: true },
  'grp-data-center': { stroke: '#7D8998' },
}

function vendorGroup(label: string, b: Box, th: Theme, kind: string, ic: VendorIcon | undefined, prefix: string): El {
  const [vendor, key] = kind.split(':')
  const st = vendor === 'aws' ? AWS_GROUP[key] ?? { stroke: th.line } : { stroke: th.name === 'dark' ? '#8A94A6' : '#7A7A7A', dash: '6 4' }
  // The AWS Cloud boundary is near-black; on the dark theme AWS's own dark variant pairs it with white.
  const stroke = key === 'grp-cloud' && th.name === 'dark' ? th.ink : st.stroke
  const iconSize = vendor === 'aws' ? 26 : 20
  const textX = ic ? b.x + iconSize + (vendor === 'aws' ? 8 : 12) : b.x + 10
  return g({}, [
    { t: 'rect', a: { x: r1(b.x), y: r1(b.y), width: r1(b.w), height: r1(b.h), rx: vendor === 'aws' ? 0 : 6, fill: st.fill ? `${stroke}14` : 'none', stroke, 'stroke-width': 1.4, 'stroke-dasharray': st.dash } },
    ...(ic ? [raw(vendorIconSvg(ic, th, vendor === 'aws' ? b.x : b.x + 6, vendor === 'aws' ? b.y : b.y + 6, iconSize, prefix))] : []),
    textLines([label], textX, b.y + (vendor === 'aws' ? 17.5 : 20), 12, key === 'grp-cloud' || vendor === 'azure' ? th.text : stroke, { anchor: 'start', weight: 600 }),
    // Azure asks for the product name near each icon; AWS group boundaries are labelled with what they contain.
    ...(vendor === 'azure' && ic && !label.toLowerCase().includes(ic.name.toLowerCase())
      ? [textLines([ic.name], textX, b.y + 34, 10.5, th.muted, { anchor: 'start' })] : []),
  ])
}

const C4_FILL: Record<string, string> = { person: '#08427B', system: '#1168BD', external: '#8A8A8A', container: '#438DD5', database: '#438DD5', component: '#85BBF0' }

function nodeShape(n: Node, b: Box, th: Theme, canvasH = 2000, icons: Scene['icons'] = {}, prefix = 'ic-'): El {
  const [ns, kind] = n.kind.split(':')
  if (ns === 'aws' || ns === 'azure') return vendorNode(n, b, th, icons[n.kind], prefix)
  if (ns === 'archimate') {
    if (kind === 'grouping') return groupShape(n.label, b, th)
    const svg = element(kind, b, n.label, 'standard', { titleTop: n.container, size: 12 })
    if (!n.sublabel) return raw(svg)
    return g({}, [raw(svg), textLines([n.sublabel], b.x + (n.container ? 10 : b.w / 2), b.y + (n.container ? 34 : b.h - 10), 10.5, '#52606D', { anchor: n.container ? 'start' : 'middle' })])
  }
  if (ns === 'net') {
    const iconY = b.y + 8
    return g({}, [
      { t: 'rect', a: { x: r1(b.x), y: r1(b.y), width: r1(b.w), height: r1(b.h), rx: 10, fill: th.panel, stroke: th.line, 'stroke-width': 1.2 } },
      raw(netIcon(kind, b.x + b.w / 2 - 20, iconY, th.ink, th.paper)),
      textLines(wrap(n.label, b.w - 12, 12, 2, true), b.x + b.w / 2, b.y + 64, 12, th.text, { weight: 600 }),
      ...(n.sublabel ? [textLines([n.sublabel], b.x + b.w / 2, b.y + b.h - 8, 10, th.muted)] : []),
    ])
  }
  if (ns === 'c4') {
    const fill = C4_FILL[kind] ?? C4_FILL.system
    const ink = kind === 'component' ? '#0B1220' : '#FFFFFF'
    const body: El[] = []
    if (kind === 'person') body.push({ t: 'circle', a: { cx: r1(b.x + b.w / 2), cy: r1(b.y + 18), r: 18, fill, stroke: '#073B6F' } })
    const top = kind === 'person' ? b.y + 30 : b.y
    if (kind === 'database') {
      // A cylinder: the whole lid is drawn, then the front edge of the lid over it.
      body.push({ t: 'path', a: { d: `M${b.x} ${top + 12}a${b.w / 2} 12 0 0 1 ${b.w} 0V${b.y + b.h - 12}a${b.w / 2} 12 0 0 1 ${-b.w} 0Z`, fill, stroke: '#2E6295' } })
      body.push({ t: 'path', a: { d: `M${b.x} ${top + 12}a${b.w / 2} 12 0 0 0 ${b.w} 0`, fill: 'none', stroke: '#2E6295' } })
    } else body.push({ t: 'rect', a: { x: r1(b.x), y: r1(top), width: r1(b.w), height: r1(b.y + b.h - top), rx: kind === 'person' ? 22 : 10, fill, stroke: '#2E6295' } })
    const ty = top + (kind === 'database' ? 42 : 26)
    body.push(textLines(wrap(n.label, b.w - 16, 13, 2, true), b.x + b.w / 2, ty, 13, ink, { weight: 700 }))
    if (n.sublabel) body.push(textLines([`[${n.sublabel}]`], b.x + b.w / 2, ty + 22, 10.5, ink))
    return g({}, body)
  }
  if (ns === 'flow') {
    // Decision trees: a request (start), checks, and Allow / Deny outcomes as pills.
    const tone = kind === 'allow' ? th.accents.lime : kind === 'deny' ? th.accents.rose : null
    const isCheck = kind === 'check'
    return g({}, [
      { t: 'rect', a: { x: r1(b.x), y: r1(b.y), width: r1(b.w), height: r1(b.h), rx: isCheck ? 8 : r1(b.h / 2), fill: tone ? `${tone}22` : th.panel, stroke: tone ?? (isCheck ? th.accents.cyan : th.ink), 'stroke-width': tone ? 2 : 1.4 } },
      ...(isCheck ? [{ t: 'rect', a: { x: r1(b.x), y: r1(b.y), width: 5, height: r1(b.h), rx: 2, fill: th.accents.cyan } } as El] : []),
      textLines(wrap(n.label, b.w - 18, 12.5, 2, true), b.x + b.w / 2, b.y + b.h / 2 + (wrap(n.label, b.w - 18, 12.5, 2, true).length > 1 ? -3 : 4), 12.5, tone ?? th.text, { weight: tone ? 700 : 600 }),
    ])
  }
  if (ns === 'togaf') {
    // An ADM phase: a rounded panel with the phase letter large and its name below (our own drawing).
    const p = admPhase(kind)
    const centre = kind === 'requirements'
    const letter = p && p.key.length === 1 ? p.key : ''
    return g({}, [
      { t: 'rect', a: { x: r1(b.x), y: r1(b.y), width: r1(b.w), height: r1(b.h), rx: r1(Math.min(b.w, b.h) / 2), fill: centre ? th.paper : th.panel, stroke: th.accents.cyan, 'stroke-width': centre ? 2.2 : 1.6 } },
      ...(letter ? [textLines([letter], b.x + b.w / 2, b.y + b.h / 2 - 4, 24, th.accents.cyan, { weight: 700 })] : []),
      textLines(wrap(n.label, b.w - 14, 11.5, 2, true), b.x + b.w / 2, letter ? b.y + b.h / 2 + 16 : b.y + b.h / 2 + 4, 11.5, th.text, { weight: 600 }),
    ])
  }
  // Sequence lifeline: a header box and a dashed line down the canvas.
  return g({}, [
    { t: 'path', a: { d: `M${r1(b.x + b.w / 2)} ${r1(b.y + b.h)}V${r1(canvasH - 16)}`, stroke: th.muted, 'stroke-width': 1.2, 'stroke-dasharray': '5 5' } },
    { t: 'rect', a: { x: r1(b.x), y: r1(b.y), width: r1(b.w), height: r1(b.h), rx: 8, fill: th.panel, stroke: th.ink, 'stroke-width': 1.2 } },
    textLines(wrap(n.label, b.w - 12, 12.5, 2, true), b.x + b.w / 2, b.y + b.h / 2 + 4, 12.5, th.text, { weight: 600 }),
  ])
}

function groupShape(label: string, b: Box, th: Theme, kind = 'archimate:grouping', icons: Scene['icons'] = {}, prefix = 'ic-'): El {
  if (kind.startsWith('aws:') || kind.startsWith('azure:')) return vendorGroup(label, b, th, kind, icons[kind], prefix)
  if (kind === 'archimate:grouping') {
    const tab = Math.min(b.w, Math.max(120, textW(label, 12, true) + 24))
    return g({}, [
      { t: 'path', a: { d: `M${r1(b.x)} ${r1(b.y + 20)}V${r1(b.y + b.h)}H${r1(b.x + b.w)}V${r1(b.y + 20)}H${r1(b.x + tab)}V${r1(b.y)}H${r1(b.x)}Z`, fill: 'none', stroke: th.ink, 'stroke-width': 1.2, 'stroke-dasharray': '7 5' } },
      textLines([label], b.x + 10, b.y + 14.5, 12, th.text, { anchor: 'start', weight: 600 }),
    ])
  }
  const dash = kind === 'trust-boundary' ? '3 4' : '9 6'
  return g({}, [
    { t: 'rect', a: { x: r1(b.x), y: r1(b.y), width: r1(b.w), height: r1(b.h), rx: 14, fill: kind === 'zone' ? th.panel : 'none', stroke: kind === 'trust-boundary' ? th.accents.rose : th.line, 'stroke-width': 1.4, 'stroke-dasharray': dash } },
    textLines([label.toUpperCase()], b.x + 14, b.y + 20, 11, th.muted, { anchor: 'start', weight: 700 }),
  ])
}

const ARROWS: Record<string, { dash?: string; start?: string; end?: string }> = {
  'net:link': {},
  'net:flow': { end: 'fill' },
  'c4:rel': { dash: '6 4', end: 'fill' },
  'seq:message': { end: 'fill' },
  'seq:reply': { dash: '6 4', end: 'open' },
}
function edgeStyle(kind: string): { dash?: string; start?: string; end?: string } {
  const [ns, k] = kind.split(':')
  if (ns === 'archimate') {
    const s = REL_STYLE[k] ?? {}
    return { dash: s.dash, start: s.start?.replace(/^mk-/, ''), end: s.end?.replace(/^mk-/, '') }
  }
  return ARROWS[kind] ?? {}
}

/** The labels a node shows over the scene: its own, then any set by morph actions, in order. */
type LabelVariant = { label: string; sublabel?: string }
const variantKey = (v: LabelVariant) => `${v.label}\u0000${v.sublabel ?? ''}`
/** Every label and sublabel pair a node shows over the walkthrough, in order: morphs carry the other half forward. */
function labelVariants(scene: Scene, n: Node): LabelVariant[] {
  const out: LabelVariant[] = [{ label: n.label, sublabel: n.sublabel }]
  let cur = out[0]
  for (const st of scene.steps) for (const a of st.actions) {
    if (a.do !== 'morph' || a.target !== n.id || (a.to.label === undefined && a.to.sublabel === undefined)) continue
    cur = { label: a.to.label ?? cur.label, sublabel: a.to.sublabel ?? cur.sublabel }
    if (!out.some((v) => variantKey(v) === variantKey(cur))) out.push(cur)
  }
  return out
}

// ---------- Geometry with overrides ----------

export function edgePoints(scene: Scene, e: Edge, over: Record<string, Partial<Node>> = {}): Pt[] {
  const a = scene.nodes.find((n) => n.id === e.from)!, b = scene.nodes.find((n) => n.id === e.to)!
  return route(e, boxOf(a, over[a.id]), boxOf(b, over[b.id]))
}

function chipSize(label: string, locked?: boolean) {
  const w = Math.max(28, textW(label, 11.5, true) + 18 + (locked ? 14 : 0))
  return { w, h: 22 }
}

/** Every packet, badge and label any step can show, so the base drawing can hold them all. */
function dynamicItems(scene: Scene) {
  const packets: { key: string; label?: string; colour: Accent; locked?: boolean }[] = []
  const badges: { key: string; target: string; text: string; tone?: 'ok' | 'warn' | 'fail'; place?: 'top-right' | 'top-left' }[] = []
  const labels: { key: string; edge: string; text: string }[] = []
  scene.steps.forEach((st, si) => st.actions.forEach((a, ai) => {
    const key = `${si}-${ai}`
    if (a.do === 'packet') for (let i = 0; i < (a.count ?? 1); i++) packets.push({ key: `${key}-${i}`, label: a.label, colour: a.colour ?? 'cyan', locked: a.locked })
    if (a.do === 'badge') badges.push({ key, target: a.target, text: a.text, tone: a.tone, place: a.place })
    if (a.do === 'label') labels.push({ key, edge: a.edge, text: a.text })
  }))
  return { packets, badges, labels }
}

function padlock(x: number, y: number, ink: string): El {
  return raw(`<g transform="translate(${r1(x)},${r1(y)})"><rect x="0" y="4.5" width="9" height="7" rx="1.2" fill="${ink}"/><path d="M2 4.5V3a2.5 2.5 0 0 1 5 0v1.5" fill="none" stroke="${ink}" stroke-width="1.4"/></g>`)
}

// ---------- The base drawing ----------

/** Where an edge's always-on label sits: the middle of the line, just above it. */
function textPos(pts: Pt[]): Pt {
  const horiz = pts.length === 2 && Math.abs(pts[0]![1] - pts[1]![1]) < 1
  const { p: [x, y] } = pointAt(pts, 0.5)
  return [x, horiz ? y - 8 : y - 6]
}

export function baseTree(scene: Scene, th: Theme, uid = 'wt-'): El {
  const mk = `${uid}mk`
  const defs: (El | string)[] = []
  const under: El[] = []
  const groupsL: El[] = []
  const nodesL: El[] = []
  const edgesL: El[] = []
  const hlL: El[] = []
  const overlay: El[] = []

  for (const gr of scene.groups ?? []) groupsL.push(g({ id: ID.group(uid, gr.id) }, [groupShape(gr.label, gr, th, gr.kind, scene.icons, `${uid}g-${gr.id}-`)]))

  const ordered = [...scene.nodes].sort((a, b) => (a.layer ?? (a.container ? 0 : 1)) - (b.layer ?? (b.container ? 0 : 1)))
  for (const n of ordered) {
    const b = boxOf(n)
    // A node whose label is morphed gets one drawing per label; frames show the current one.
    const variants = labelVariants(scene, n)
    const shape = (v: LabelVariant, i: number) => nodeShape({ ...n, label: v.label, sublabel: v.sublabel }, b, th, scene.canvas.h, scene.icons, `${uid}n-${n.id}-${i}-`)
    nodesL.push(g({ id: ID.node(uid, n.id), 'data-kind': n.kind, 'data-label': n.label }, variants.length > 1
      ? variants.map((v, i) => g({ id: `${ID.node(uid, n.id)}-v${i}`, opacity: i === 0 ? 1 : 0 }, [shape(v, i)]))
      : [nodeShape(n, b, th, scene.canvas.h, scene.icons, `${uid}n-${n.id}-`)]))
    hlL.push({ t: 'rect', a: { id: ID.hl(uid, n.id), x: r1(b.x - 6), y: r1(b.y - 6), width: r1(b.w + 12), height: r1(b.h + 12), rx: 12, fill: 'none', stroke: th.accents.cyan, 'stroke-width': 3, opacity: 0 } })
  }

  for (const e of scene.edges) {
    const pts = edgePoints(scene, e)
    const d = pathD(pts)
    const L = r1(length(pts))
    const st = edgeStyle(e.kind)
    defs.push({ t: 'mask', a: { id: ID.mask(uid, e.id), maskUnits: 'userSpaceOnUse', x: -50, y: -50, width: scene.canvas.w + 100, height: scene.canvas.h + 100 }, c: [
      { t: 'path', a: { id: ID.maskPath(uid, e.id), d, fill: 'none', stroke: '#FFFFFF', 'stroke-width': 24, 'stroke-dasharray': `${L} ${L + 40}`, 'stroke-dashoffset': 0 } },
    ] })
    under.push({ t: 'path', a: { id: ID.glow(uid, e.id), d, fill: 'none', stroke: th.accents.cyan, 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0 } })
    edgesL.push(g({ id: ID.edge(uid, e.id), mask: `url(#${ID.mask(uid, e.id)})` }, [
      // A halo in the paper colour keeps lines readable where they cross filled shapes.
      { t: 'path', a: { id: `${ID.edgePath(uid, e.id)}-halo`, d, fill: 'none', stroke: th.paper, 'stroke-width': 4, 'stroke-linejoin': 'round', opacity: 0.85 } },
      { t: 'path', a: { id: ID.edgePath(uid, e.id), d, fill: 'none', stroke: th.ink, 'stroke-width': 1.5, 'stroke-dasharray': st.dash, 'stroke-linejoin': 'round', 'marker-start': st.start ? `url(#${mk}-${st.start})` : undefined, 'marker-end': st.end ? `url(#${mk}-${st.end})` : undefined } },
    ]))
  }

  for (const e of scene.edges) {
    if (!e.text) continue
    const [x, y] = textPos(edgePoints(scene, e))
    overlay.push({ t: 'text', a: { id: ID.text(uid, e.id), x: r1(x), y: r1(y), 'font-size': 12.5, 'font-weight': 600, 'text-anchor': 'middle', fill: th.text, stroke: th.paper, 'stroke-width': 4, 'paint-order': 'stroke', 'stroke-linejoin': 'round', opacity: 0 }, c: [e.text] })
  }
  const dyn = dynamicItems(scene)
  for (const l of dyn.labels) {
    const w = textW(l.text, 11, true) + 16
    overlay.push(g({ id: ID.label(uid, l.key), opacity: 0 }, [
      { t: 'rect', a: { x: r1(-w / 2), y: -11, width: r1(w), height: 22, rx: 11, fill: th.paper, stroke: th.ink, 'stroke-width': 1 } },
      { t: 'text', a: { x: 0, y: 4, 'font-size': 11, 'font-weight': 600, 'text-anchor': 'middle', fill: th.text, 'font-family': "'Geist Mono', Consolas, monospace" }, c: [l.text] },
    ]))
  }
  for (const b of dyn.badges) {
    const tone = TONE[b.tone ?? 'ok']
    const label = `${tone.mark} ${b.text}`
    const w = textW(label, 11.5, true) + 18
    const n = scene.nodes.find((x) => x.id === b.target)
    const gr = scene.groups?.find((x) => x.id === b.target)
    const box = n ? boxOf(n) : gr ? { x: gr.x, y: gr.y, w: gr.w, h: gr.h } : { x: 0, y: 0, w: 0, h: 0 }
    const x = b.place === 'top-left' ? Math.max(4, box.x - 6) : Math.min(scene.canvas.w - w - 4, box.x + box.w - w + 6), y = Math.max(2, box.y - 30)
    overlay.push(g({ id: ID.badge(uid, b.key), opacity: 0, transform: `translate(${r1(x)},${r1(y)})` }, [
      { t: 'rect', a: { width: r1(w), height: 24, rx: 12, fill: th.accents[tone.accent] } },
      { t: 'text', a: { x: r1(w / 2), y: 16, 'font-size': 11.5, 'font-weight': 700, 'text-anchor': 'middle', fill: th.onAccent }, c: [label] },
    ]))
  }
  for (const p of dyn.packets) {
    const label = p.label ?? ''
    const { w, h } = label ? chipSize(label, p.locked) : { w: 14, h: 14 }
    const fill = th.accents[p.colour]
    overlay.push(g({ id: ID.packet(uid, p.key), opacity: 0, transform: 'translate(0,0)' }, label ? [
      { t: 'rect', a: { x: r1(-w / 2), y: r1(-h / 2), width: r1(w), height: h, rx: 11, fill, stroke: th.paper, 'stroke-width': 2 } },
      ...(p.locked ? [padlock(-w / 2 + 9, -6.5, th.onAccent)] : []),
      { t: 'text', a: { x: r1(p.locked ? 7 : 0), y: 4, 'font-size': 11.5, 'font-weight': 700, 'text-anchor': 'middle', fill: th.onAccent }, c: [label] },
    ] : [{ t: 'circle', a: { r: 7, fill, stroke: th.paper, 'stroke-width': 2 } }]))
  }

  const { w, h } = scene.canvas
  return {
    t: 'svg',
    a: { xmlns: 'http://www.w3.org/2000/svg', viewBox: `0 0 ${w} ${h}`, id: `${uid}svg`, role: 'img', 'aria-label': scene.title, 'font-family': FONT, preserveAspectRatio: 'xMidYMid meet' },
    c: [
      { t: 'title', c: [scene.title] },
      { t: 'defs', raw: markerDefs(th.ink, mk, th.paper).replace(/^<defs>|<\/defs>$/g, ''), c: defs },
      { t: 'rect', a: { x: -2000, y: -2000, width: w + 4000, height: h + 4000, fill: th.paper } },
      g({ class: 'wt-groups' }, groupsL),
      g({ class: 'wt-under' }, under),
      g({ class: 'wt-nodes' }, nodesL),
      g({ class: 'wt-edges' }, edgesL),
      g({ class: 'wt-hl' }, hlL),
      g({ class: 'wt-overlay' }, overlay),
    ],
  }
}

// ---------- Frames as attribute changes ----------

export function frameOps(scene: Scene, f: Frame, th: Theme, uid = 'wt-'): Ops {
  const ops: Ops = {}
  const set = (id: string, k: string, v: string | number) => { (ops[id] ??= {})[k] = String(v) }
  const op = (n: number) => String(Math.round(n * 1000) / 1000)
  set(`${uid}svg`, 'viewBox', `${r1(f.view.x)} ${r1(f.view.y)} ${r1(f.view.w)} ${r1(f.view.h)}`)
  for (const gr of scene.groups ?? []) set(ID.group(uid, gr.id), 'opacity', op(f.opacity[gr.id] ?? 1))
  const moved = new Set(Object.keys(f.over))
  for (const n of scene.nodes) {
    set(ID.node(uid, n.id), 'opacity', op(f.opacity[n.id] ?? 1))
    const o = f.over[n.id]
    const dx = o?.x !== undefined ? o.x - n.x : 0, dy = o?.y !== undefined ? o.y - n.y : 0
    set(ID.node(uid, n.id), 'transform', `translate(${r1(dx)},${r1(dy)})`)
    set(ID.hl(uid, n.id), 'transform', `translate(${r1(dx)},${r1(dy)})`)
    set(ID.hl(uid, n.id), 'opacity', '0')
    const variants = labelVariants(scene, n)
    if (variants.length > 1) {
      const current = variantKey({ label: o?.label ?? n.label, sublabel: o?.sublabel ?? n.sublabel })
      variants.forEach((v, i) => set(`${ID.node(uid, n.id)}-v${i}`, 'opacity', variantKey(v) === current ? '1' : '0'))
    }
  }
  for (const e of scene.edges) {
    const pts = edgePoints(scene, e, f.over)
    const L = length(pts)
    set(ID.edge(uid, e.id), 'opacity', op(f.opacity[e.id] ?? 1))
    set(ID.maskPath(uid, e.id), 'stroke-dashoffset', r1(L * (1 - (f.draw[e.id] ?? 1))))
    set(ID.glow(uid, e.id), 'opacity', '0')
    if (e.text) set(ID.text(uid, e.id), 'opacity', op((f.opacity[e.id] ?? 1) * Math.max(0, Math.min(1, ((f.draw[e.id] ?? 1) - 0.5) * 2))))
    if (moved.has(e.from) || moved.has(e.to)) {
      const d = pathD(pts)
      set(ID.edgePath(uid, e.id), 'd', d); set(`${ID.edgePath(uid, e.id)}-halo`, 'd', d); set(ID.maskPath(uid, e.id), 'd', d); set(ID.glow(uid, e.id), 'd', d)
      set(ID.maskPath(uid, e.id), 'stroke-dasharray', `${r1(L)} ${r1(L + 40)}`)
      // The label travels with the line when an end moves.
      if (e.text) {
        const [x, y] = textPos(pts)
        set(ID.text(uid, e.id), 'x', r1(x))
        set(ID.text(uid, e.id), 'y', r1(y))
      }
    }
  }
  for (const hl of f.highlights) {
    const colour = th.accents[hl.colour]
    if (scene.edges.some((e) => e.id === hl.id)) { set(ID.glow(uid, hl.id), 'opacity', op(0.35 * hl.strength)); set(ID.glow(uid, hl.id), 'stroke', colour) }
    else if (scene.nodes.some((n) => n.id === hl.id)) { set(ID.hl(uid, hl.id), 'opacity', op(hl.strength)); set(ID.hl(uid, hl.id), 'stroke', colour) }
  }
  // Every dynamic element starts hidden; the frame shows the ones in play.
  const dyn = dynamicItems(scene)
  for (const p of dyn.packets) set(ID.packet(uid, p.key), 'opacity', '0')
  for (const b of dyn.badges) set(ID.badge(uid, b.key), 'opacity', '0')
  for (const l of dyn.labels) set(ID.label(uid, l.key), 'opacity', '0')
  for (const p of f.packets) {
    const e = scene.edges.find((x) => x.id === p.edge)
    if (!e) continue
    const { p: [x, y] } = pointAt(edgePoints(scene, e, f.over), p.f)
    set(ID.packet(uid, p.key), 'transform', `translate(${r1(x)},${r1(y)})`)
    set(ID.packet(uid, p.key), 'opacity', op(p.opacity))
    set(ID.glow(uid, p.edge), 'opacity', op(Math.max(Number(ops[ID.glow(uid, p.edge)]?.opacity ?? 0), 0.22 * p.opacity)))
    set(ID.glow(uid, p.edge), 'stroke', th.accents[p.colour])
  }
  for (const b of f.badges) set(ID.badge(uid, b.key), 'opacity', op(b.opacity))
  for (const l of f.labels) {
    const e = scene.edges.find((x) => x.id === l.edge)
    if (!e) continue
    const { p: [x, y] } = pointAt(edgePoints(scene, e, f.over), l.pos ?? 0.5)
    set(ID.label(uid, l.key), 'transform', `translate(${r1(x)},${r1(y)})`)
    set(ID.label(uid, l.key), 'opacity', op(l.opacity))
  }
  return ops
}

/** A complete, standalone SVG of one frame: server render, PNG and video frames. */
export function frameSvg(scene: Scene, f: Frame, th: Theme, uid = 'wt-'): string {
  return toSvg(baseTree(scene, th, uid), frameOps(scene, f, th, uid))
}

/** Set a frame's attributes on a live SVG built from the same base tree. */
export function applyOps(root: ParentNode, ops: Ops) {
  for (const [id, attrs] of Object.entries(ops)) {
    const el = (root as Document).getElementById ? (root as Document).getElementById(id) : root.querySelector(`#${CSS.escape(id)}`)
    if (!el) continue
    for (const [k, v] of Object.entries(attrs)) if (el.getAttribute(k) !== v) el.setAttribute(k, v)
  }
}

/** A legend icon: the light artwork, plus the dark one where the vendor supplies it (the page CSS shows one). */
function legendIcon(ic: VendorIcon): string {
  const one = (th: Theme, cls: string) => `<svg class="${cls}" viewBox="0 0 22 22" width="22" height="22" aria-hidden="true">${vendorIconSvg(ic, th, 0, 0, 22, `lg-${cls}-${ic.name.replace(/\W+/g, '')}-`)}</svg>`
  return ic.dark ? one(THEMES.light, 'wt-ic-light') + one(THEMES.dark, 'wt-ic-dark') : one(THEMES.light, 'wt-ic')
}

/** The notation key for a scene: each element and relationship type it uses, once. */
export function legend(scene: Scene): { label: string; kind: 'element' | 'relationship' | 'icon'; key: string; svg: string }[] {
  const out: { label: string; kind: 'element' | 'relationship' | 'icon'; key: string; svg: string }[] = []
  const seen = new Set<string>()
  const th = THEMES.light
  for (const n of scene.nodes) {
    if (seen.has(n.kind)) continue
    seen.add(n.kind)
    const [ns, k] = n.kind.split(':')
    if (ns === 'archimate' && EL[k]) out.push({ label: EL[k].label, kind: 'element', key: n.kind, svg: `<svg viewBox="0 0 22 16" width="22" height="16" aria-hidden="true">${icon(k, 3, 0, '#FFFFFF')}</svg>` })
    else if (ns === 'net') out.push({ label: k.replace('-', ' '), kind: 'icon', key: n.kind, svg: `<svg viewBox="0 0 40 40" width="22" height="22" aria-hidden="true">${netIcon(k, 0, 0, 'currentColor', 'none')}</svg>` })
    else if (ns === 'c4') out.push({ label: `C4 ${k}`, kind: 'element', key: n.kind, svg: `<svg viewBox="0 0 22 16" width="22" height="16" aria-hidden="true"><rect x="1" y="1" width="20" height="14" rx="3" fill="${C4_FILL[k]}"/></svg>` })
    else if (ns === 'aws' || ns === 'azure') {
      const ic = scene.icons?.[n.kind]
      if (ic) out.push({ label: ic.name, kind: 'icon', key: n.kind, svg: legendIcon(ic) })
    }
    else if (ns === 'flow' && !seen.has('flow')) {
      seen.add('flow')
      out.push({ label: 'Check', kind: 'element', key: 'flow:check', svg: `<svg viewBox="0 0 22 16" width="22" height="16" aria-hidden="true"><rect x="1" y="2" width="20" height="12" rx="2" fill="none" stroke="currentColor"/><rect x="1" y="2" width="3" height="12" fill="#0E7490"/></svg>` })
    }
    else if (ns === 'togaf' && !seen.has('togaf')) {
      seen.add('togaf')
      out.push({ label: 'ADM phase', kind: 'element', key: n.kind, svg: `<svg viewBox="0 0 22 16" width="22" height="16" aria-hidden="true"><rect x="1" y="1" width="20" height="14" rx="7" fill="none" stroke="currentColor"/></svg>` })
    }
  }
  for (const gr of scene.groups ?? []) if (!seen.has(gr.kind)) {
    seen.add(gr.kind)
    const gi = scene.icons?.[gr.kind]
    if (gi) out.push({ label: gi.name, kind: 'icon', key: gr.kind, svg: legendIcon(gi) })
    if (gr.kind === 'archimate:grouping') out.push({ label: 'Grouping', kind: 'element', key: gr.kind, svg: `<svg viewBox="0 0 22 16" width="22" height="16" aria-hidden="true"><path d="M1 5V15H21V5H10V1H1Z" fill="none" stroke="currentColor" stroke-dasharray="3 2"/></svg>` })
  }
  for (const e of scene.edges) {
    if (seen.has(e.kind)) continue
    seen.add(e.kind)
    const [ns, k] = e.kind.split(':')
    const st = edgeStyle(e.kind)
    const label = ns === 'archimate' ? REL[k]?.label ?? k : k
    out.push({
      label: ns === 'archimate' ? label : `${label} (${ns})`, kind: 'relationship', key: e.kind,
      svg: `<svg viewBox="0 0 34 12" width="34" height="12" aria-hidden="true">${markerDefs('currentColor', `lg-${k}`, 'transparent')}<path d="M2 6H30" stroke="currentColor" stroke-width="1.4"${st.dash ? ` stroke-dasharray="${st.dash.replace('6 4', '4 3')}"` : ''}${st.start ? ` marker-start="url(#lg-${k}-${st.start})"` : ''}${st.end ? ` marker-end="url(#lg-${k}-${st.end})"` : ''}/></svg>`,
    })
  }
  void th
  return out
}
