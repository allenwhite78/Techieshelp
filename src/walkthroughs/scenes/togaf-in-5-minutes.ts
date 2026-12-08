import type { Edge, Node, Scene, Step } from '../types'
import { ADM_PHASES } from '../../reference/togaf'

/**
 * S3 (handoff part 2 §3.0): the TOGAF ADM in five minutes, phase by phase, each with one sentence and its key
 * output. The drawing is our own (not The Open Group's figure); the captions come from src/reference/togaf.ts so
 * they never drift from the reference page and cheat sheet.
 */
const CX = 600
const CY = 360
const RX = 330
const RY = 238
const PW = 158
const PH = 96

const lettered = ADM_PHASES.filter((p) => p.key.length === 1)
const prelim = ADM_PHASES.find((p) => p.id === 'preliminary')!
const req = ADM_PHASES.find((p) => p.id === 'requirements')!

const nodes: Node[] = [
  { id: 'preliminary', kind: 'togaf:preliminary', label: prelim.name, x: 40, y: 28, w: 190, h: 70 },
  { id: 'requirements', kind: 'togaf:requirements', label: req.name, x: CX - 110, y: CY - 60, w: 220, h: 120, hidden: true },
  ...lettered.map((p, i): Node => {
    const a = ((-90 + i * 45) * Math.PI) / 180
    return { id: p.id, kind: `togaf:${p.id}` as Node['kind'], label: p.short, x: Math.round(CX + RX * Math.cos(a) - PW / 2), y: Math.round(CY + RY * Math.sin(a) - PH / 2), w: PW, h: PH, hidden: true }
  }),
]

const edges: Edge[] = [
  { id: 'p-a', from: 'preliminary', to: 'a', kind: 'net:flow', route: 'straight', hidden: true },
  ...lettered.map((p, i): Edge => ({ id: `${p.id}-next`, from: p.id, to: lettered[(i + 1) % lettered.length]!.id, kind: 'net:flow', route: 'straight', hidden: true })),
  ...lettered.map((p): Edge => ({ id: `${p.id}-req`, from: 'requirements', to: p.id, kind: 'net:link', route: 'straight', hidden: true })),
]

/** One sentence and the key output, kept under the caption limit. */
const caption = (p: (typeof ADM_PHASES)[number]) => `${p.purpose} Key output: ${p.outputs[0]}.`

const steps: Step[] = [
  {
    id: 'what', title: 'A method, not a diagram',
    caption: 'TOGAF is The Open Group’s framework for enterprise architecture, and its core is the Architecture Development Method (ADM): a cycle you run for each piece of architecture work. Here it is in ten stops.',
    actions: [{ do: 'highlight', target: 'preliminary' }],
  },
  { id: 'preliminary', title: 'Preliminary', caption: caption(prelim), actions: [{ do: 'highlight', target: 'preliminary', pulse: true }] },
  ...lettered.map((p, i): Step => ({
    id: `phase-${p.id}`,
    title: `Phase ${p.key}: ${p.name}`,
    caption: caption(p),
    actions: [
      { do: 'show', target: p.id },
      i === 0 ? { do: 'draw', edge: 'p-a', at: 300 } : { do: 'draw', edge: `${lettered[i - 1]!.id}-next`, at: 300 },
      ...(i === lettered.length - 1 ? [{ do: 'draw' as const, edge: `${p.id}-next`, at: 900 }] : []),
      { do: 'highlight', target: p.id, at: 300 },
    ],
  })),
  {
    id: 'requirements', title: 'Requirements Management, at the centre',
    caption: caption(req),
    actions: [{ do: 'show', target: 'requirements' }, ...lettered.map((p, i) => ({ do: 'draw' as const, edge: `${p.id}-req`, at: 300 + i * 120 }))],
  },
  {
    id: 'tailor', title: 'Tailor it',
    caption: 'TOGAF expects you to tailor the cycle: combine phases, run them at the depth the decision needs, and iterate. Small teams often run a light A to F plus an architecture review board. Hover any phase to learn more.',
    actions: [{ do: 'highlight', target: lettered.map((p) => p.id), colour: 'lime' }],
  },
]

export const togafIn5Minutes: Scene = {
  slug: 'togaf-in-5-minutes',
  title: 'TOGAF in 5 minutes',
  summary: 'Walk round the TOGAF Architecture Development Method phase by phase, from the Preliminary phase through vision, business, information systems and technology to planning, governance and change.',
  category: 'archimate',
  notation: 'togaf',
  canvas: { w: 1200, h: 720 },
  nodes,
  edges,
  steps,
  transcript: 'TOGAF® is a registered trademark of The Open Group. This walkthrough summarises the TOGAF Standard, 10th Edition, in our own words.',
  related: { tools: ['architecture-principles', 'adr-generator'], cheatSheets: ['togaf-adm'], walkthroughs: ['archimate-in-5-minutes', 'baseline-to-target-architecture'] },
}
