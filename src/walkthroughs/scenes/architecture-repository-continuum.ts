import type { Node, Scene } from '../types'

/**
 * No. 55 (handoff part 2 §3.2): the Enterprise Continuum (generic to organisation-specific, for architectures and
 * for solutions) and the Architecture Repository that stores the results. Area names follow the TOGAF Standard,
 * 10th Edition (Standards Library and Governance Repository; earlier editions called them the Standards Information
 * Base and Governance Log). Our own drawing and wording; examples are fictional.
 */
const A = ['Foundation architectures', 'Common systems architectures', 'Industry architectures', 'Organisation-specific architectures']
const S = ['Foundation solutions', 'Common systems solutions', 'Industry solutions', 'Organisation-specific solutions']
const REPO: [string, string][] = [
  ['r-meta', 'Architecture Metamodel'], ['r-cap', 'Architecture Capability'], ['r-land', 'Architecture Landscape'], ['r-std', 'Standards Library'],
  ['r-ref', 'Reference Library'], ['r-gov', 'Governance Repository'], ['r-req', 'Architecture Requirements Repository'], ['r-sol', 'Solutions Landscape'],
]
const X = [40, 330, 620, 910]
const nodes: Node[] = [
  ...A.map((label, i): Node => ({ id: `a${i}`, kind: 'archimate:business-object', label, x: X[i]!, y: 70, w: 250, h: 60 })),
  ...S.map((label, i): Node => ({ id: `s${i}`, kind: 'archimate:business-object', label, x: X[i]!, y: 200, w: 250, h: 60, hidden: true })),
  ...REPO.map(([id, label], i): Node => ({ id, kind: 'archimate:business-object', label, x: X[i % 4]!, y: i < 4 ? 410 : 530, w: 250, h: 60, hidden: true })),
]
export const architectureRepositoryContinuum: Scene = {
  slug: 'architecture-repository-continuum',
  title: 'Architecture Repository and the Enterprise Continuum',
  summary: 'How TOGAF organises reusable architecture: the Enterprise Continuum from generic foundations to your own organisation, for architectures and for solutions, and the Architecture Repository where it all, and the governance record, is kept.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [
    { id: 'g-cont', kind: 'archimate:grouping', label: 'Enterprise Continuum', x: 20, y: 20, w: 1160, h: 260 },
    { id: 'g-repo', kind: 'archimate:grouping', label: 'Architecture Repository', x: 20, y: 360, w: 1160, h: 250, hidden: true },
  ],
  nodes,
  edges: [
    ...[0, 1, 2].map((i) => ({ id: `ea${i}`, from: `a${i + 1}`, to: `a${i}`, kind: 'archimate:specialization' as const, fromSide: 'left' as const, toSide: 'right' as const, route: 'straight' as const, hidden: true })),
    ...[0, 1, 2].map((i) => ({ id: `es${i}`, from: `s${i + 1}`, to: `s${i}`, kind: 'archimate:specialization' as const, fromSide: 'left' as const, toSide: 'right' as const, route: 'straight' as const, hidden: true })),
    ...[0, 1, 2, 3].map((i) => ({ id: `ev${i}`, from: `s${i}`, to: `a${i}`, kind: 'archimate:realization' as const, fromSide: 'top' as const, toSide: 'bottom' as const, route: 'straight' as const, hidden: true })),
  ],
  steps: [
    {
      id: 'why', title: 'Don’t start from a blank page',
      caption: 'Most of what an architect needs has been described before: by standards bodies, by vendors, by your industry, or by your own colleagues. The Enterprise Continuum is TOGAF’s way of sorting those assets so they can be reused.',
      actions: [{ do: 'highlight', target: 'g-cont' }],
    },
    {
      id: 'arch', title: 'From generic to specific',
      caption: 'The Architecture Continuum runs from foundation architectures that suit almost anyone, through common systems and industry architectures, to your organisation’s own. Each step adds detail for a narrower audience.',
      actions: [...[0, 1, 2].map((i) => ({ do: 'draw' as const, edge: `ea${i}`, at: i * 400 })), { do: 'highlight', target: ['a0', 'a1', 'a2', 'a3'], colour: 'violet', at: 1300 }],
    },
    {
      id: 'examples', title: 'Examples along the way',
      caption: 'A foundation could be a generic platform model; common systems, a reference security architecture; industry, a retail or banking reference model; organisation-specific, Contoso’s own target architecture.',
      actions: [{ do: 'highlight', target: 'a0', colour: 'cyan' }, { do: 'highlight', target: 'a1', colour: 'cyan', at: 600 }, { do: 'highlight', target: 'a2', colour: 'cyan', at: 1200 }, { do: 'highlight', target: 'a3', colour: 'cyan', at: 1800 }],
    },
    {
      id: 'solutions', title: 'The same for solutions',
      caption: 'The Solutions Continuum mirrors it with real things: products and services, from foundation solutions such as operating systems to solutions built just for you. Each level realises the architecture at the same level.',
      actions: [{ do: 'show', target: ['s0', 's1', 's2', 's3'] }, ...[0, 1, 2, 3].map((i) => ({ do: 'draw' as const, edge: `ev${i}`, at: 400 + i * 200 })), ...[0, 1, 2].map((i) => ({ do: 'draw' as const, edge: `es${i}`, at: 1300 + i * 200 }))],
    },
    {
      id: 'repo', title: 'The Architecture Repository',
      caption: 'The Architecture Repository is where all of this is kept, along with your own architecture work. TOGAF describes it as a set of areas, each holding a different kind of content.',
      actions: [{ do: 'show', target: 'g-repo' }, { do: 'show', target: REPO.map(([id]) => id), at: 400 }],
    },
    {
      id: 'practice', title: 'How the practice works',
      caption: 'The Architecture Metamodel defines what can be stored and how it connects. Architecture Capability describes the practice itself: its people, processes and governance.',
      actions: [{ do: 'highlight', target: ['r-meta', 'r-cap'], colour: 'violet', pulse: true }],
    },
    {
      id: 'content', title: 'What you have, and what to follow',
      caption: 'The Architecture Landscape holds baseline and target architectures. The Standards Library holds the standards new work must follow; the Reference Library holds reusable reference models, patterns and templates.',
      actions: [{ do: 'highlight', target: ['r-land', 'r-std', 'r-ref'], colour: 'cyan', pulse: true }, { do: 'highlight', target: ['a0', 'a1', 'a2'], colour: 'cyan', at: 800 }],
    },
    {
      id: 'governance', title: 'Requirements, solutions and the governance record',
      caption: 'The Governance Repository records compliance assessments, dispensations and decisions. The Architecture Requirements Repository holds agreed requirements, and the Solutions Landscape the solution building blocks in use.',
      actions: [{ do: 'highlight', target: ['r-gov', 'r-req', 'r-sol'], colour: 'amber', pulse: true }],
    },
  ],
  transcript: 'TOGAF® is a registered trademark of The Open Group. This walkthrough summarises the Enterprise Continuum and the Architecture Repository in the TOGAF Standard, 10th Edition, in our own words. The 10th Edition calls two repository areas the Standards Library and the Governance Repository; earlier editions called them the Standards Information Base and the Governance Log.',
  related: { tools: [], cheatSheets: ['togaf-adm'], walkthroughs: ['building-blocks-abb-sbb', 'arb-decision-flow', 'togaf-adm-cycle'] },
}
