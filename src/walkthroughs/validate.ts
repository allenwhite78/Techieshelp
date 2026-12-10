import { EL, REL } from '../apps/Archi.model'
import type { Action, Scene } from './types'
import { admPhase } from '../reference/togaf'
import { AWS_ICONS, AZURE_ICONS } from './icons/manifest'

/** Vendor kinds drawn as a plain labelled box because the vendor's set has no icon for them. */
export const LABEL_ONLY = new Set(['azure:entra-id'])
const vendorKindOk = (kind: string) => {
  const [ns, k] = kind.split(':')
  return LABEL_ONLY.has(kind) || (ns === 'aws' ? k in AWS_ICONS || k === 'az' : ns === 'azure' ? k in AZURE_ICONS : false)
}

export type SceneIssue = { level: 'error' | 'warn'; where: string; msg: string }

const NET = new Set(['client', 'server', 'router', 'firewall', 'switch', 'load-balancer', 'cloud', 'database', 'dns', 'certificate', 'user'])
const C4 = new Set(['person', 'system', 'external', 'container', 'database', 'component'])
export const CAPTION_MAX = 260

function kindOk(kind: string): boolean {
  const [ns, k] = kind.split(':')
  if (ns === 'archimate') return !!EL[k]
  if (ns === 'net') return NET.has(k)
  if (ns === 'c4') return C4.has(k)
  if (ns === 'togaf') return !!admPhase(k)
  if (ns === 'flow') return ['start', 'check', 'allow', 'deny'].includes(k)
  if (ns === 'aws' || ns === 'azure') return vendorKindOk(kind) && k !== 'az'
  return kind === 'seq:lifeline'
}
function edgeKindOk(kind: string): boolean {
  const [ns, k] = kind.split(':')
  if (ns === 'archimate') return !!REL[k]
  return ['net:link', 'net:flow', 'c4:rel', 'seq:message', 'seq:reply'].includes(kind)
}

/** Check a scene before it ships: every id resolves, kinds are known, captions are short enough. */
export function validateScene(s: Scene): SceneIssue[] {
  const out: SceneIssue[] = []
  const err = (where: string, msg: string) => out.push({ level: 'error', where, msg })
  const warn = (where: string, msg: string) => out.push({ level: 'warn', where, msg })
  if (!/^[a-z0-9-]+$/.test(s.slug)) err('scene', `slug "${s.slug}" must be lowercase letters, numbers and hyphens`)
  if (!s.steps.length) err('scene', 'no steps')
  const all = new Map<string, 'node' | 'edge' | 'group'>()
  const add = (id: string, t: 'node' | 'edge' | 'group') => { if (all.has(id)) err(t, `duplicate id "${id}"`); all.set(id, t) }
  for (const n of s.nodes) {
    add(n.id, 'node')
    if (!kindOk(n.kind)) err(`node ${n.id}`, `unknown kind "${n.kind}"`)
    if (n.x < 0 || n.y < 0 || n.x + (n.w ?? 0) > s.canvas.w || n.y + (n.h ?? 0) > s.canvas.h) warn(`node ${n.id}`, 'outside the canvas')
  }
  for (const g of s.groups ?? []) {
    add(g.id, 'group')
    if (/^(aws|azure):/.test(g.kind) && !vendorKindOk(g.kind)) err(`group ${g.id}`, `unknown kind "${g.kind}"`)
  }
  // Vendor icon terms: official icons only appear in AWS and Azure walkthroughs (and vendor-style comparisons).
  const usesVendor = [...s.nodes.map((n) => n.kind), ...(s.groups ?? []).map((g) => g.kind)].some((k) => /^(aws|azure):/.test(k))
  if (usesVendor && !['aws', 'azure'].includes(s.notation) && s.comparison?.iconStyle !== 'vendor')
    err('scene', 'AWS and Azure icons may only be used in a walkthrough with the aws or azure notation, or a vendor-style comparison')
  for (const e of s.edges) {
    add(e.id, 'edge')
    if (!edgeKindOk(e.kind)) err(`edge ${e.id}`, `unknown kind "${e.kind}"`)
    for (const end of [e.from, e.to]) if (!s.nodes.some((n) => n.id === end)) err(`edge ${e.id}`, `"${end}" is not a node`)
    if (e.from === e.to) err(`edge ${e.id}`, 'an edge needs two different ends; use a badge for something a node does by itself')
  }
  const stepIds = new Set<string>()
  s.steps.forEach((st, i) => {
    const where = `step ${i + 1} (${st.id})`
    if (stepIds.has(st.id)) err(where, 'duplicate step id')
    stepIds.add(st.id)
    if (!st.title.trim()) err(where, 'missing title')
    if (!st.caption.trim()) err(where, 'missing caption')
    if (st.caption.length > CAPTION_MAX) err(where, `caption is ${st.caption.length} characters; keep it under ${CAPTION_MAX}`)
    for (const [k, v] of Object.entries(st.depths ?? {})) {
      if (v !== undefined && !v.trim()) err(where, `${k} caption is empty`)
      if (v && v.length > CAPTION_MAX) err(where, `${k} caption is ${v.length} characters; keep it under ${CAPTION_MAX}`)
    }
    for (const a of st.actions) checkAction(a, where)
  })
  function checkAction(a: Action, where: string) {
    const need = (id: string, types: ('node' | 'edge' | 'group')[]) => {
      const t = all.get(id)
      if (!t) err(where, `${a.do}: "${id}" doesn't exist`)
      else if (!types.includes(t)) err(where, `${a.do}: "${id}" is a ${t}, expected ${types.join(' or ')}`)
    }
    const list = (x: string | string[]) => (Array.isArray(x) ? x : [x])
    switch (a.do) {
      case 'show': case 'hide': list(a.target).forEach((id) => need(id, ['node', 'edge', 'group'])); break
      case 'highlight': list(a.target).forEach((id) => need(id, ['node', 'edge', 'group'])); break
      case 'draw': case 'label': need(a.edge, ['edge']); break
      case 'packet': need(a.edge, ['edge']); if ((a.count ?? 1) < 1 || (a.count ?? 1) > 5) err(where, 'packet count must be 1 to 5'); break
      case 'dim': a.except.forEach((id) => need(id, ['node', 'edge', 'group'])); break
      case 'badge': need(a.target, ['node', 'group']); if (a.text.length > 28) warn(where, `badge "${a.text}" is long; keep badges under 28 characters`); break
      case 'move': case 'morph': need(a.target, ['node']); break
      case 'camera': if (a.focus !== 'all') a.focus.forEach((id) => need(id, ['node', 'group'])); if ((a.zoom ?? 1) <= 0) err(where, 'zoom must be positive'); break
    }
    if ((a.at ?? 0) < 0) err(where, `${a.do}: "at" can't be negative`)
  }
  return out
}
