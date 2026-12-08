import type { Edge, Node, Scene } from '../types'
import { ADM_PHASES } from '../../reference/togaf'

/**
 * No. 51 (handoff part 2 §3.2): the ADM as a working cycle rather than a tour of phases (that is S3): how work
 * flows round it, how Requirements Management feeds every phase, the four iteration cycles TOGAF describes
 * (capability, development, transition planning, governance), and how Phase H starts the next cycle. Our own
 * drawing and wording, summarising the TOGAF Standard, 10th Edition.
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
  { id: 'requirements', kind: 'togaf:requirements', label: req.name, x: CX - 110, y: CY - 60, w: 220, h: 120 },
  ...lettered.map((p, i): Node => {
    const a = ((-90 + i * 45) * Math.PI) / 180
    return { id: p.id, kind: `togaf:${p.id}` as Node['kind'], label: p.short, x: Math.round(CX + RX * Math.cos(a) - PW / 2), y: Math.round(CY + RY * Math.sin(a) - PH / 2), w: PW, h: PH }
  }),
]

const edges: Edge[] = [
  { id: 'p-a', from: 'preliminary', to: 'a', kind: 'net:flow', route: 'straight' },
  ...lettered.map((p, i): Edge => ({ id: `${p.id}-next`, from: p.id, to: lettered[(i + 1) % lettered.length]!.id, kind: 'net:flow', route: 'straight' })),
  ...lettered.map((p): Edge => ({ id: `${p.id}-req`, from: 'requirements', to: p.id, kind: 'net:link', route: 'straight', hidden: true })),
]
const ids = (s: string) => s.split('')

export const togafAdmCycle: Scene = {
  slug: 'togaf-adm-cycle',
  title: 'The TOGAF ADM cycle',
  summary: 'How the TOGAF Architecture Development Method works as a cycle: work flowing from Preliminary through phases A to H, Requirements Management at the centre, the four iteration cycles, and how change starts the next round.',
  category: 'archimate',
  notation: 'togaf',
  canvas: { w: 1200, h: 720 },
  nodes,
  edges,
  steps: [
    {
      id: 'whole', title: 'One cycle, many runs',
      caption: 'The Architecture Development Method is a cycle you run for each piece of architecture work, from a whole enterprise strategy to a single programme. The Preliminary phase sets up the practice once; then the cycle turns.',
      actions: [{ do: 'highlight', target: 'preliminary', pulse: true }],
    },
    {
      id: 'flow', title: 'Work flows round the wheel',
      caption: 'A request for architecture work starts Phase A. Each phase builds on the last: a vision, then business, information systems and technology architectures, then the plan to reach them, then governing the delivery.',
      actions: [
        { do: 'packet', edge: 'p-a', label: 'request' },
        ...lettered.slice(0, -1).map((p, i) => ({ do: 'packet' as const, edge: `${p.id}-next`, at: 900 + i * 700 })),
      ],
      duration: 7500,
    },
    {
      id: 'requirements', title: 'Requirements Management feeds every phase',
      caption: 'Requirements Management sits in the middle, not at a point on the wheel. Every phase reads requirements from it and sends changes back, so a new requirement found in Phase D can still change the vision.',
      actions: [...lettered.map((p, i) => ({ do: 'draw' as const, edge: `${p.id}-req`, at: i * 120 })), { do: 'highlight', target: 'requirements', pulse: true, at: 900 }],
    },
    {
      id: 'capability', title: 'Iteration 1: architecture capability',
      caption: 'TOGAF groups phases into iteration cycles that are often run several times. The first sets up or improves the architecture capability itself, using the Preliminary phase and Phase A.',
      actions: [{ do: 'highlight', target: ['preliminary', 'a'], colour: 'violet', pulse: true }, { do: 'badge', target: 'preliminary', text: 'Capability', tone: 'ok', place: 'top-left' }],
    },
    {
      id: 'development', title: 'Iteration 2: architecture development',
      caption: 'Phases B, C and D are often iterated together: describe baseline and target, find the gaps, and go round again as each domain affects the others. Phase A can join the loop when the vision needs refining.',
      actions: [{ do: 'highlight', target: ids('bcd'), colour: 'cyan', pulse: true }, { do: 'packet', edge: 'b-next', label: 'refine' }, { do: 'packet', edge: 'c-next', label: 'refine', at: 800 }],
    },
    {
      id: 'transition', title: 'Iteration 3: transition planning',
      caption: 'Phases E and F turn the gaps into work packages, transition architectures and a roadmap the organisation can afford, often iterating with the business as priorities and costs become clear.',
      actions: [{ do: 'highlight', target: ids('ef'), colour: 'amber', pulse: true }, { do: 'packet', edge: 'e-next', label: 'roadmap' }],
    },
    {
      id: 'governance', title: 'Iteration 4: architecture governance',
      caption: 'Phases G and H run alongside delivery: checking that projects build what was agreed, and watching for changes in the business and technology that might need a response.',
      actions: [{ do: 'highlight', target: ids('gh'), colour: 'lime', pulse: true }],
    },
    {
      id: 'reentry', title: 'Change starts the next cycle',
      caption: 'When Phase H finds a change too big to handle in place, it raises a new request for architecture work, and the cycle starts again at Phase A with the current architecture as its baseline.',
      actions: [{ do: 'highlight', target: ['h', 'a'], colour: 'amber' }, { do: 'packet', edge: 'h-next', label: 'new request', colour: 'amber', at: 400 }],
    },
    {
      id: 'levels', title: 'Cycles at different levels',
      caption: 'Many cycles run at once: a strategic architecture for the enterprise, segment architectures for business areas, and capability architectures for individual changes. Each is tailored to the depth its decisions need.',
      actions: [{ do: 'highlight', target: [...lettered.map((p) => p.id), 'requirements'], colour: 'cyan' }],
    },
  ],
  transcript: 'TOGAF® is a registered trademark of The Open Group. This walkthrough summarises the TOGAF Standard, 10th Edition, in our own words: the ADM cycle, Requirements Management, iteration cycles and architecture levels. The drawing is our own.',
  related: { tools: ['architecture-principles'], cheatSheets: ['togaf-adm'], walkthroughs: ['togaf-in-5-minutes', 'togaf-phase-a', 'gap-analysis'] },
}
