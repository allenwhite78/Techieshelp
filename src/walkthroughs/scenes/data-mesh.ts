import type { Action, Edge, Node, Scene } from '../types'

/**
 * No. 136 (handoff part 2 §3.9): data mesh, from Zhamak Dehghani's four principles: domain-oriented ownership, data
 * as a product, a self-serve data platform and federated computational governance, starting from the central-team
 * bottleneck it replaces. ArchiMate Groupings, Business Actors, Application Components and a Constraint. Fictional.
 */
const DOM: [string, string, string][] = [['orders', 'Orders domain', 'Daily orders'], ['cust', 'Customer domain', 'Customer 360'], ['logi', 'Logistics domain', 'Delivery times']]
const X = [20, 420, 820]
const nodes: Node[] = [
  ...DOM.map(([id], i): Node => ({ id: `${id}-team`, kind: 'archimate:business-actor', label: 'Domain team', x: X[i]! + 30, y: 80, w: 300, h: 60 })),
  ...DOM.map(([id, , product], i): Node => ({ id: `${id}-dp`, kind: 'archimate:application-component', label: `Data product: ${product}`, x: X[i]! + 30, y: 180, w: 300, h: 70, hidden: true })),
  { id: 'central', kind: 'archimate:business-actor', label: 'Central data team and lake', x: 420, y: 330, w: 360, h: 80 },
  { id: 'consumer', kind: 'archimate:business-actor', label: 'Analysts and data scientists', x: 420, y: 330, w: 360, h: 80, hidden: true },
  { id: 'platform', kind: 'archimate:technology-service', label: 'Self-serve data platform: storage, pipelines, catalogue, access', x: 20, y: 470, w: 1160, h: 64, hidden: true },
  { id: 'gov', kind: 'archimate:constraint', label: 'Federated governance: shared standards, enforced by the platform', x: 20, y: 560, w: 1160, h: 60, hidden: true },
]
const edges: Edge[] = [
  ...DOM.map(([id], i): Edge => ({ id: `${id}-c`, from: `${id}-team`, to: 'central', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: [0, (i - 1) * 120] })),
  ...DOM.map(([id]): Edge => ({ id: `${id}-own`, from: `${id}-team`, to: `${id}-dp`, kind: 'archimate:assignment', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true })),
  ...DOM.map(([id], i): Edge => ({ id: `${id}-use`, from: `${id}-dp`, to: 'consumer', kind: 'archimate:serving', fromSide: 'bottom', toSide: 'top', offset: [0, (i - 1) * 120], hidden: true })),
]
const each = (f: (id: string, i: number) => Action[]) => DOM.flatMap(([id], i) => f(id, i))

export const dataMesh: Scene = {
  slug: 'data-mesh',
  title: 'Data mesh',
  summary: 'How data mesh replaces a central data team bottleneck with its four principles: domains own their data, publish it as products, build on a self-serve platform and follow federated governance.',
  category: 'data-integration',
  notation: 'archimate',
  canvas: { w: 1200, h: 640 },
  groups: DOM.map(([id, label], i) => ({ id: `g-${id}`, kind: 'archimate:grouping' as const, label, x: X[i]!, y: 30, w: 360, h: 250 })),
  nodes,
  edges,
  steps: [
    {
      id: 'bottleneck', title: 'The central bottleneck',
      caption: 'In many organisations every domain sends its data to one central team, which builds pipelines into a data lake. That team doesn’t know each domain’s data well, and every new request joins its queue.',
      actions: [...each((id, i) => [{ do: 'packet', edge: `${id}-c`, label: 'raw data', at: i * 300 }]), { do: 'badge', target: 'central', text: 'Backlog: 9 months', tone: 'fail', at: 1500 }],
    },
    {
      id: 'ownership', title: '1. Domain ownership',
      caption: 'Data mesh, described by Zhamak Dehghani, moves responsibility to the domains that create the data. The orders team owns its analytical data as well as its systems, because it understands that data best.',
      actions: [{ do: 'hide', target: ['central', ...DOM.map(([id]) => `${id}-c`)] }, { do: 'highlight', target: DOM.map(([id]) => `g-${id}`), colour: 'violet', at: 400 }],
    },
    {
      id: 'product', title: '2. Data as a product',
      caption: 'Each domain publishes data products for others to use: discoverable, documented, trustworthy and easy to access, with an owner and quality guarantees. Other teams are its customers.',
      actions: [{ do: 'show', target: DOM.map(([id]) => `${id}-dp`) }, ...each((id, i) => [{ do: 'draw', edge: `${id}-own`, at: 300 + i * 150 }])],
    },
    {
      id: 'consume', title: 'Consumers use products directly',
      caption: 'Analysts and data scientists find products in a catalogue and use them directly, combining orders, customers and deliveries without waiting for a central team to build a pipeline.',
      actions: [{ do: 'show', target: 'consumer' }, ...each((id, i) => [{ do: 'draw', edge: `${id}-use`, at: 300 + i * 150 }, { do: 'packet', edge: `${id}-use`, label: 'query', colour: 'lime', at: 1000 + i * 250 }])],
    },
    {
      id: 'platform', title: '3. A self-serve platform',
      caption: 'Domain teams aren’t data engineering experts, so a platform team gives them self-service tools for storage, pipelines, the catalogue and access control. Building a data product should be routine.',
      actions: [{ do: 'show', target: 'platform' }, { do: 'highlight', target: 'platform', colour: 'cyan', at: 300 }],
    },
    {
      id: 'governance', title: '4. Federated governance',
      caption: 'Domains agree shared rules, such as identifiers, privacy classification and quality measures, through a federated group. Where possible the platform enforces them automatically: computational governance.',
      actions: [{ do: 'show', target: 'gov' }, { do: 'highlight', target: 'gov', colour: 'amber', at: 300 }],
    },
    {
      id: 'tradeoffs', title: 'What it takes',
      caption: 'Data mesh is mainly an organisational change: domains need data skills and budget, and the platform must be good. It suits large organisations whose central team has become the bottleneck, less so small ones.',
      actions: [{ do: 'highlight', target: DOM.map(([id]) => `g-${id}`), colour: 'cyan' }],
    },
  ],
  transcript: 'Data mesh and its four principles (domain-oriented ownership, data as a product, self-serve data infrastructure as a platform, and federated computational governance) were introduced by Zhamak Dehghani. This walkthrough explains them in our own words; the organisation is fictional.',
  related: { tools: ['data-product-canvas', 'data-pattern-advisor'], walkthroughs: ['data-mesh-vs-fabric', 'ddd-bounded-contexts', 'medallion-lakehouse'] },
}
