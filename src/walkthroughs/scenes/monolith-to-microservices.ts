import type { Action, Edge, Node, Scene } from '../types'

/**
 * No. 64 (handoff part 2 §3.2): decomposing a monolith into microservices: find seams along business capabilities,
 * give each service its own data, choose synchronous calls or events between them, and avoid a distributed monolith.
 * ArchiMate Application Components, System Software for databases and the broker. The shop is fictional.
 */
const MOD: [string, string][] = [['m-cat', 'Catalogue'], ['m-cart', 'Cart'], ['m-ord', 'Orders'], ['m-pay', 'Payments'], ['m-ship', 'Shipping']]
const SVC: [string, string, string][] = [['s-cat', 'Catalogue service', 'Catalogue DB'], ['s-ord', 'Orders service (with cart)', 'Orders DB'], ['s-pay', 'Payments service', 'Payments DB'], ['s-ship', 'Shipping service', 'Shipping DB']]
const nodes: Node[] = [
  { id: 'mono', kind: 'archimate:application-component', label: 'Shop monolith', x: 20, y: 30, w: 420, h: 620, container: true },
  ...MOD.map(([id, label], i): Node => ({ id, kind: 'archimate:application-component', label, x: 50, y: 90 + i * 85, w: 360, h: 56 })),
  { id: 'sharedb', kind: 'archimate:system-software', label: 'Shared database', x: 50, y: 540, w: 360, h: 80 },
  ...SVC.map(([id, label], i): Node => ({ id, kind: 'archimate:application-component', label, x: 540, y: 40 + i * 125, w: 260, h: 64, hidden: true })),
  ...SVC.map(([id, , db], i): Node => ({ id: `${id}-db`, kind: 'archimate:system-software', label: db, x: 900, y: 40 + i * 125, w: 260, h: 64, hidden: true })),
  { id: 'broker', kind: 'archimate:system-software', label: 'Event broker', x: 540, y: 560, w: 620, h: 64, hidden: true },
]
const edges: Edge[] = [
  ...SVC.map(([id]): Edge => ({ id: `${id}-data`, from: `${id}-db`, to: id, kind: 'archimate:serving', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true })),
  { id: 'sync', from: 's-ord', to: 's-pay', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'REST: take payment', hidden: true },
  { id: 'pub', from: 's-ord', to: 'broker', kind: 'archimate:flow', fromSide: 'left', toSide: 'left', route: [[515, 197], [515, 592]], hidden: true },
  { id: 'sub', from: 'broker', to: 's-ship', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', offset: [-180, 0], route: 'straight', hidden: true },
  { id: 'in-1', from: 'm-cart', to: 'm-ord', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight' },
  { id: 'in-2', from: 'm-ord', to: 'm-pay', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight' },
  { id: 'in-3', from: 'm-pay', to: 'm-ship', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight' },
]
const showSvc: Action[] = [
  { do: 'show', target: SVC.map(([id]) => id) },
  { do: 'show', target: SVC.map(([id]) => `${id}-db`), at: 500 },
  ...SVC.map(([id], i): Action => ({ do: 'draw', edge: `${id}-data`, at: 800 + i * 150 })),
]

export const monolithToMicroservices: Scene = {
  slug: 'monolith-to-microservices',
  title: 'Monolith to microservices decomposition',
  summary: 'How to split a monolith into microservices without building a distributed monolith: find seams along business capabilities, give each service its own data, choose calls or events between them, and know when not to split.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 680 },
  nodes,
  edges,
  steps: [
    {
      id: 'monolith', title: 'One deployable, one database',
      caption: 'The shop is a monolith: one application, deployed as one unit, with modules calling each other in-process and sharing one database. That is simple to build, test and run, which is why most systems start this way.',
      actions: [{ do: 'packet', edge: 'in-1', label: 'call' }, { do: 'packet', edge: 'in-2', label: 'call', at: 700 }, { do: 'packet', edge: 'in-3', label: 'call', at: 1400 }],
    },
    {
      id: 'pain', title: 'When it starts to hurt',
      caption: 'As the shop and its teams grow, the monolith slows them down: every change means testing and releasing everything, one busy module means scaling the whole application, and teams queue for the same release.',
      actions: [{ do: 'highlight', target: 'mono', colour: 'amber', pulse: true }, { do: 'badge', target: 'mono', text: 'One release for everything', tone: 'warn' }],
    },
    {
      id: 'seams', title: 'Find the seams',
      caption: 'Split along business capabilities, not technical layers. Catalogue, payments and shipping each change for their own reasons. Cart and orders change together constantly, so they stay in one service.',
      actions: [{ do: 'highlight', target: ['m-cat', 'm-pay', 'm-ship'], colour: 'lime' }, { do: 'highlight', target: ['m-cart', 'm-ord'], colour: 'violet', at: 600 }],
    },
    {
      id: 'data', title: 'Each service owns its data',
      caption: 'The hardest part is the database. A service that shares tables with others can’t change on its own, so each one gets its own data store, and other services reach that data only through its API or events.',
      actions: [{ do: 'highlight', target: 'sharedb', colour: 'rose', pulse: true }, { do: 'badge', target: 'sharedb', text: 'Split this', tone: 'fail', at: 600 }],
    },
    {
      id: 'extract', title: 'Extract the services',
      caption: 'Each service is deployed, scaled and released on its own, by the team that owns it. Extract them one at a time, usually behind a facade, as in the strangler fig pattern.',
      actions: showSvc,
    },
    {
      id: 'comms', title: 'Calls or events?',
      caption: 'Use a synchronous call when you need an answer now, such as taking a payment. Use an event when something has happened and others may react: OrderPlaced lets shipping start without orders knowing about shipping.',
      actions: [
        { do: 'draw', edge: 'sync' }, { do: 'packet', edge: 'sync', label: 'pay', at: 500 },
        { do: 'show', target: 'broker', at: 1300 }, { do: 'draw', edge: 'pub', at: 1500 }, { do: 'draw', edge: 'sub', at: 1500 },
        { do: 'packet', edge: 'pub', label: 'OrderPlaced', colour: 'violet', at: 2100 }, { do: 'packet', edge: 'sub', label: 'OrderPlaced', colour: 'violet', at: 3200 },
      ],
    },
    {
      id: 'pitfall', title: 'Avoid a distributed monolith',
      caption: 'If services still share a database, call each other in long chains for every request, or must be released together, you have the costs of both styles and the benefits of neither: a distributed monolith.',
      actions: [{ do: 'highlight', target: ['s-ord', 's-pay'], colour: 'amber', pulse: true }, { do: 'badge', target: 's-pay', text: 'Watch chained calls', tone: 'warn', at: 500 }],
    },
    {
      id: 'when', title: 'Not every monolith should be split',
      caption: 'Microservices add network calls, distributed data and more to operate. A well-structured modular monolith is often the right answer for a small team. Split when independent releases or scaling clearly pay for that cost.',
      actions: [{ do: 'highlight', target: 'mono', colour: 'cyan' }, { do: 'highlight', target: SVC.map(([id]) => id), colour: 'cyan', at: 500 }],
    },
  ],
  transcript: 'A summary in our own words of common guidance on decomposing monoliths into microservices: decomposition by business capability, database per service, synchronous and event-driven communication, and the distributed monolith anti-pattern. The shop is fictional.',
  related: { tools: ['integration-pattern-advisor'], walkthroughs: ['strangler-fig-migration', 'event-driven-pub-sub', 'c4-zoom'] },
}
