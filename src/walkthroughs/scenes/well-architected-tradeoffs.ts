import type { Action, Node, Scene } from '../types'

/**
 * No. 71 (handoff part 2 §3.2): Well-Architected trade-offs: improve one pillar and others move. The six pillars of
 * the AWS Well-Architected Framework (Azure's framework has the same five without sustainability as a pillar) around
 * one workload; each step makes one change and badges show which pillars gain and which pay. ArchiMate Motivation
 * elements (Goals) and an Application Component; the workload and changes are illustrative.
 */
const P: [string, string][] = [['rel', 'Reliability'], ['sec', 'Security'], ['cost', 'Cost optimisation'], ['ops', 'Operational excellence'], ['perf', 'Performance efficiency'], ['sus', 'Sustainability']]
const CX = 600, CY = 310, RX = 430, RY = 230, W = 230, H = 64
const nodes: Node[] = [
  { id: 'wl', kind: 'archimate:application-component', label: 'Online booking workload', x: CX - 150, y: CY - 45, w: 300, h: 90 },
  ...P.map(([id, label], i): Node => {
    const a = ((-90 + i * 60) * Math.PI) / 180
    return { id, kind: 'archimate:goal', label, x: Math.round(CX + RX * Math.cos(a) - W / 2), y: Math.round(CY + RY * Math.sin(a) - H / 2), w: W, h: H }
  }),
]
const change = (text: string, gain: string[], pay: [string, string][]): Action[] => [
  { do: 'badge', target: 'wl', text, tone: 'ok' },
  ...gain.map((id, i): Action => ({ do: 'highlight', target: id, colour: 'lime', pulse: true, at: 400 + i * 150 })),
  ...pay.map(([id, why], i): Action => ({ do: 'badge', target: id, text: why, tone: 'warn', at: 900 + i * 300 })),
  ...pay.map(([id], i): Action => ({ do: 'highlight', target: id, colour: 'amber', at: 900 + i * 300 })),
]

export const wellArchitectedTradeoffs: Scene = {
  slug: 'well-architected-tradeoffs',
  title: 'Well-Architected trade-offs',
  summary: 'See how the Well-Architected pillars pull against each other: improve reliability, cost, security, performance, operations or sustainability for one workload and watch which other pillars gain and which pay.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes,
  edges: P.map(([id]) => ({ id: `e-${id}`, from: 'wl', to: id, kind: 'archimate:influence' as const, route: 'straight' as const })),
  steps: [
    {
      id: 'pillars', title: 'Six pillars, one workload',
      caption: 'The AWS Well-Architected Framework judges a workload on six pillars; Microsoft’s Azure framework uses the same ideas in five. They aren’t independent: improving one usually costs something in another.',
      actions: [{ do: 'highlight', target: P.map(([id]) => id), colour: 'violet' }],
    },
    {
      id: 'reliability', title: 'Pull reliability',
      caption: 'Run the booking system active-active in two regions so it survives a regional outage. Reliability jumps, but you pay for twice the infrastructure, and operating two regions with replicated data is harder.',
      actions: change('Two regions', ['rel'], [['cost', 'Roughly double spend'], ['ops', 'More to run'], ['sus', 'More resources']]),
    },
    {
      id: 'cost', title: 'Pull cost',
      caption: 'Now cut cost: smaller instances, spot capacity for batch jobs and scale-down at night. The bill drops, but spot capacity can be taken back and smaller instances leave less headroom for peaks.',
      actions: change('Smaller and spot', ['cost', 'sus'], [['rel', 'Spot can be reclaimed'], ['perf', 'Less headroom']]),
    },
    {
      id: 'security', title: 'Pull security',
      caption: 'Add a web application firewall, inspect east-west traffic and encrypt everything with customer-managed keys. Risk falls, but each hop adds a little latency, and keys and rules need managing.',
      actions: change('WAF, inspection, own keys', ['sec'], [['perf', 'Added latency'], ['ops', 'Keys and rules to manage'], ['cost', 'More services']]),
    },
    {
      id: 'performance', title: 'Pull performance',
      caption: 'Add a cache and a CDN so pages load fast worldwide. Performance improves and the database does less, but cached data can be stale and there are more parts that can fail.',
      actions: change('Cache and CDN', ['perf'], [['rel', 'More moving parts'], ['cost', 'New services']]),
    },
    {
      id: 'operations', title: 'Pull operations',
      caption: 'Invest in infrastructure as code, automated deployments and good monitoring. It costs time up front, but it is the rare change that also helps reliability and security, because changes become repeatable and visible.',
      actions: change('Automation and monitoring', ['ops', 'rel', 'sec'], [['cost', 'Effort up front']]),
    },
    {
      id: 'sustainability', title: 'Pull sustainability',
      caption: 'Right-size everything, delete idle resources and run batch work where and when the grid is cleaner. Usually that saves money too, but a distant region can add latency for users.',
      actions: change('Right-size, cleaner region', ['sus', 'cost'], [['perf', 'Possible latency']]),
    },
    {
      id: 'decide', title: 'Decide, and write it down',
      caption: 'There is no perfect score on every pillar. Agree which matter most for this workload, record each trade-off and its reason, for example in an architecture decision record, and review them as needs change.',
      actions: [{ do: 'highlight', target: 'wl', colour: 'cyan', pulse: true }, { do: 'highlight', target: P.map(([id]) => id), colour: 'cyan', at: 400 }],
    },
  ],
  transcript: 'Pillars as defined in the AWS Well-Architected Framework (six pillars, including sustainability) and the Microsoft Azure Well-Architected Framework (five pillars). The changes and their effects are illustrative; real impact depends on the workload. Explained in our own words.',
  related: { tools: ['well-architected-checklist', 'adr-generator'], walkthroughs: ['multi-tenancy-models', 'resilience-patterns', 'dr-failover-failback'] },
}
