/**
 * Step state and frames. Everything here is pure: the state at step n is built by applying steps
 * 0..n in order, so it's the same however the viewer got there (play, scrub, deep link or jump back).
 */
import { boxOf, cameraBox, type Box } from './geometry'
import type { Accent, Action, CaptionDepth, Node, Scene, Step } from './types'

/** Animation length of each action type at 1× speed, in ms. */
export const LEN: Record<Action['do'], number> = { show: 450, hide: 450, draw: 900, packet: 1500, highlight: 450, dim: 450, badge: 350, label: 350, move: 900, morph: 900, camera: 1000 }
const PACKET_GAP = 380

export const actionLen = (a: Action) => (a.do === 'packet' ? LEN.packet + ((a.count ?? 1) - 1) * PACKET_GAP : LEN[a.do])
export const animEnd = (s: Step) => Math.max(0, ...s.actions.map((a) => (a.at ?? 0) + actionLen(a)))
/** Animation plus time to read the caption, unless the step sets its own duration. */
export const stepDuration = (s: Step) => s.duration ?? Math.max(animEnd(s) + 900, 2400 + s.caption.length * 28)

type Mark = { text: string; key: string; tone?: 'ok' | 'warn' | 'fail'; pos?: number }
export type Persist = {
  visible: Record<string, boolean>
  drawn: Record<string, boolean>
  over: Record<string, Partial<Node>>
  labels: Record<string, Mark>
  sticky: Record<string, Mark>
  camera: { focus: string[] | 'all'; zoom: number }
}

const ids = (t: string | string[]) => (Array.isArray(t) ? t : [t])

export function initial(scene: Scene): Persist {
  const visible: Record<string, boolean> = {}
  const drawn: Record<string, boolean> = {}
  for (const n of scene.nodes) visible[n.id] = !n.hidden
  for (const g of scene.groups ?? []) visible[g.id] = !g.hidden
  for (const e of scene.edges) { visible[e.id] = !e.hidden; drawn[e.id] = !e.hidden }
  return { visible, drawn, over: {}, labels: {}, sticky: {}, camera: { focus: 'all', zoom: 1 } }
}

const isEdge = (scene: Scene, id: string) => scene.edges.some((e) => e.id === id)

/** Apply one step's lasting changes. Highlights, dimming, packets and non-sticky badges only last for their own step. */
export function applyStep(scene: Scene, p: Persist, step: Step, si: number): Persist {
  const n: Persist = { visible: { ...p.visible }, drawn: { ...p.drawn }, over: { ...p.over }, labels: { ...p.labels }, sticky: { ...p.sticky }, camera: p.camera }
  step.actions.forEach((a, ai) => {
    const key = `${si}-${ai}`
    switch (a.do) {
      case 'show': case 'hide':
        for (const id of ids(a.target)) { n.visible[id] = a.do === 'show'; if (isEdge(scene, id)) n.drawn[id] = a.do === 'show'; if (a.do === 'hide') delete n.sticky[id] }
        break
      case 'draw': n.visible[a.edge] = true; n.drawn[a.edge] = true; break
      case 'label': n.labels[a.edge] = { text: a.text, key, pos: a.pos }; break
      case 'badge': if (a.sticky) n.sticky[a.target] = { text: a.text, tone: a.tone, key }; break
      case 'move': case 'morph': n.over[a.target] = { ...n.over[a.target], ...a.to }; break
      case 'camera': n.camera = { focus: a.focus, zoom: a.zoom ?? 1 }; break
    }
  })
  return n
}

/** The lasting state once step `n` (0-based) has finished. -1 is the starting state. */
export function stateAfter(scene: Scene, n: number): Persist {
  let s = initial(scene)
  for (let i = 0; i <= Math.min(n, scene.steps.length - 1); i++) s = applyStep(scene, s, scene.steps[i], i)
  return s
}

// ---------- Frames ----------

export type Frame = {
  step: number
  t: number
  opacity: Record<string, number>
  draw: Record<string, number>
  over: Record<string, Partial<Node>>
  highlights: { id: string; colour: Accent; strength: number }[]
  packets: { key: string; edge: string; label?: string; colour: Accent; locked?: boolean; f: number; opacity: number }[]
  badges: { key: string; target: string; text: string; tone?: 'ok' | 'warn' | 'fail'; opacity: number }[]
  labels: { key: string; edge: string; text: string; opacity: number; pos?: number }[]
  view: Box
}

const clamp = (v: number) => Math.max(0, Math.min(1, v))
export const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const lerpBox = (a: Box, b: Box, t: number): Box => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) })

/**
 * What the scene looks like `t` ms into step `n`. With `reduced` (reduced motion), every step is shown
 * in its finished state and packets sit still halfway along their line, with their label.
 */
/** The nodes a step is about: what it highlights, badges, shows or sends packets between. */
export function stepFocus(scene: Scene, n: number): string[] {
  const out = new Set<string>()
  const edgeEnds = (id: string) => { const e = scene.edges.find((x) => x.id === id); if (e) { out.add(e.from); out.add(e.to) } }
  for (const a of scene.steps[n]?.actions ?? []) {
    if (a.do === 'highlight' || a.do === 'show') for (const id of ids(a.target)) { if (scene.edges.some((e) => e.id === id)) edgeEnds(id); else out.add(id) }
    if (a.do === 'badge' || a.do === 'move' || a.do === 'morph') out.add(a.target)
    if (a.do === 'packet' || a.do === 'draw' || a.do === 'label') edgeEnds(a.edge)
  }
  // Containers are too big to frame; frame what's inside them instead, unless they're all there is.
  const real = [...out].filter((id) => !scene.nodes.find((x) => x.id === id)?.container)
  return real.length ? real : [...out]
}

/**
 * The view for small screens: zoom to what the step is about, never narrower than `minW` canvas units,
 * easing over from the previous step's view.
 */
export function focusView(scene: Scene, n: number, t: number, minW: number, reduced = false): Box {
  const box = (k: number): Box => {
    if (k < 0) return { x: 0, y: 0, w: scene.canvas.w, h: scene.canvas.h }
    const f = stepFocus(scene, k)
    if (!f.length) return box(k - 1)
    const b = cameraBox(scene, f, 1)
    if (b.w >= minW) return b
    const ar = scene.canvas.w / scene.canvas.h
    const w = minW, h = w / ar
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2
    return { x: Math.max(0, Math.min(scene.canvas.w - w, cx - w / 2)), y: Math.max(0, Math.min(scene.canvas.h - h, cy - h / 2)), w, h }
  }
  const to = box(n)
  if (reduced) return to
  return lerpBox(box(n - 1), to, ease(clamp(t / 900)))
}

export function frameAt(scene: Scene, n: number, t: number, opts: { reduced?: boolean; prev?: Persist } = {}): Frame {
  const step = scene.steps[n]
  const before = opts.prev ?? stateAfter(scene, n - 1)
  const reduced = !!opts.reduced
  const prog = (a: Action) => (reduced ? 1 : clamp((t - (a.at ?? 0)) / actionLen(a)))

  const opacity: Record<string, number> = {}
  const draw: Record<string, number> = {}
  for (const [id, v] of Object.entries(before.visible)) opacity[id] = v ? 1 : 0
  for (const [id, v] of Object.entries(before.drawn)) draw[id] = v ? 1 : 0
  const over: Record<string, Partial<Node>> = Object.fromEntries(Object.entries(before.over).map(([k, v]) => [k, { ...v }]))
  const labels = Object.entries(before.labels).map(([edge, m]) => ({ key: m.key, edge, text: m.text, opacity: 1, pos: m.pos }))
  const badges = Object.entries(before.sticky).map(([target, m]) => ({ key: m.key, target, text: m.text, tone: m.tone, opacity: 1 }))
  const highlights: Frame['highlights'] = []
  const packets: Frame['packets'] = []
  let dim: { except: Set<string>; p: number } | null = null
  let view = cameraBox(scene, before.camera.focus, before.camera.zoom, new Map(Object.entries(before.over)))

  step.actions.forEach((a, ai) => {
    const key = `${n}-${ai}`
    const p = prog(a)
    switch (a.do) {
      case 'show': case 'hide':
        for (const id of ids(a.target)) {
          const from = before.visible[id] ? 1 : 0, to = a.do === 'show' ? 1 : 0
          opacity[id] = lerp(from, to, p)
          if (id in draw) draw[id] = to === 1 ? 1 : draw[id]
        }
        break
      case 'draw':
        opacity[a.edge] = 1
        draw[a.edge] = before.drawn[a.edge] ? 1 : ease(p)
        break
      case 'highlight':
        for (const id of ids(a.target)) {
          const pulse = a.pulse && !reduced ? 0.8 + 0.2 * Math.sin(t / 260) : 1
          highlights.push({ id, colour: a.colour ?? 'cyan', strength: ease(p) * pulse })
        }
        break
      case 'dim': dim = { except: new Set(a.except), p: ease(p) }; break
      case 'badge':
        if (!a.sticky || !before.sticky[a.target] || before.sticky[a.target].key !== key) {
          // A new badge replaces every earlier one on the same box, including one set earlier in this step.
          for (const old of badges) if (old.target === a.target) old.opacity = Math.min(old.opacity, 1 - p)
          badges.push({ key, target: a.target, text: a.text, tone: a.tone, opacity: p })
        }
        break
      case 'label': {
        const old = labels.find((l) => l.edge === a.edge)
        if (old) old.opacity = 1 - p
        labels.push({ key, edge: a.edge, text: a.text, opacity: p, pos: a.pos })
        break
      }
      case 'packet': {
        const count = a.count ?? 1
        for (let i = 0; i < count; i++) {
          const travel = reduced ? 0.5 : clamp((t - (a.at ?? 0) - i * PACKET_GAP) / (LEN.packet - 300))
          const started = reduced || t >= (a.at ?? 0) + i * PACKET_GAP
          const f = ease(travel)
          packets.push({ key: `${key}-${i}`, edge: a.edge, label: a.label, colour: a.colour ?? 'cyan', locked: a.locked, f: a.reverse ? 1 - f : f, opacity: started ? 1 : 0 })
        }
        break
      }
      case 'move': case 'morph': {
        const node = scene.nodes.find((x) => x.id === a.target)
        if (!node) break
        const from = { ...node, ...before.over[a.target] }
        const cur = { ...over[a.target] }
        for (const k of ['x', 'y', 'w', 'h'] as const) if (a.to[k] !== undefined) cur[k] = lerp((from[k] as number) ?? 0, a.to[k] as number, ease(p))
        if (a.to.label !== undefined && p >= 0.5) cur.label = a.to.label
        if (a.to.sublabel !== undefined && p >= 0.5) cur.sublabel = a.to.sublabel
        over[a.target] = cur
        break
      }
      case 'camera': {
        const target = cameraBox(scene, a.focus, a.zoom ?? 1, new Map(Object.entries(over)))
        view = lerpBox(view, target, ease(p))
        break
      }
    }
  })

  if (dim) {
    const d = dim as { except: Set<string>; p: number }
    const keep = new Set(d.except)
    // Keep the containers and groups that hold a kept node, and edges between kept nodes.
    for (const nd of scene.nodes) if (keep.has(nd.id)) for (const c of scene.nodes) if (c.container && inside(nd, c)) keep.add(c.id)
    for (const e of scene.edges) if (keep.has(e.from) && keep.has(e.to)) keep.add(e.id)
    for (const id of Object.keys(opacity)) if (!keep.has(id)) opacity[id] *= 1 - 0.72 * d.p
  }
  return { step: n, t, opacity, draw, over, highlights, packets, badges: badges.map((b) => ({ ...b, opacity: b.opacity * (opacity[b.target] ?? 1) })).filter((b) => b.opacity > 0.001), labels: labels.filter((l) => l.opacity > 0.001), view }
}

function inside(child: Node, parent: Node): boolean {
  const c = boxOf(child), p = boxOf(parent)
  return c.x >= p.x && c.y >= p.y && c.x + c.w <= p.x + p.w && c.y + c.h <= p.y + p.h
}

/** The finished look of step `n`. Used for the server render, deep links, PNG export and reduced motion. */
export const finalFrame = (scene: Scene, n: number, reduced = true) => frameAt(scene, n, stepDuration(scene.steps[n]), { reduced })

/** Total running time in ms at 1×, and where each step starts. */
export function timeline(scene: Scene) {
  const starts: number[] = []
  let total = 0
  for (const s of scene.steps) { starts.push(total); total += stepDuration(s) }
  return { starts, total }
}

/** The caption for a step at a depth, falling back to the Practitioner caption when that depth isn't written. */
export const captionAt = (s: Step, depth: CaptionDepth) => (depth === 'practitioner' ? s.caption : s.depths?.[depth] || s.caption)
/** True when any step has a Beginner or Expert caption. */
export const hasDepths = (scene: Scene) => scene.steps.some((s) => s.depths?.beginner || s.depths?.expert)
/** The scene with every caption swapped for the chosen depth (for the player and its exports). */
export function atDepth(scene: Scene, depth: CaptionDepth): Scene {
  if (depth === 'practitioner' || !hasDepths(scene)) return scene
  return { ...scene, steps: scene.steps.map((s) => ({ ...s, caption: captionAt(s, depth) })) }
}
