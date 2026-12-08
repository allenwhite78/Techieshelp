import type { Action, Edge, Node, Scene } from '../types'

/**
 * No. 62 (handoff part 2 §3.2): how integration styles evolved, drawn on the same five applications: point-to-point,
 * hub-and-spoke, enterprise service bus, API-led (layers as described by MuleSoft) and an event mesh. ArchiMate:
 * applications are Application Components, the integration platform is System Software, flows are Flow
 * relationships. Names are fictional.
 */
const APPS: [string, string][] = [['shop', 'Web shop'], ['crm', 'CRM'], ['erp', 'ERP'], ['wms', 'Warehouse'], ['bill', 'Billing']]
const CX = 600, CY = 360, RX = 420, RY = 260, W = 180, H = 64
const pos = APPS.map((_, i) => {
  const a = ((-90 + i * 72) * Math.PI) / 180
  return { x: Math.round(CX + RX * Math.cos(a) - W / 2), y: Math.round(CY + RY * Math.sin(a) - H / 2) }
})
const nodes: Node[] = [
  ...APPS.map(([id, label], i): Node => ({ id, kind: 'archimate:application-component', label, x: pos[i]!.x, y: pos[i]!.y, w: W, h: H })),
  { id: 'mid', kind: 'archimate:system-software', label: 'Integration hub', x: CX - 130, y: CY - 40, w: 260, h: 80, hidden: true },
  { id: 'exp', kind: 'archimate:application-interface', label: 'Experience API: mobile app', x: CX - 130, y: CY - 170, w: 260, h: 60, hidden: true },
]
const pairs: [string, string][] = []
APPS.forEach(([a], i) => APPS.slice(i + 1).forEach(([b]) => pairs.push([a, b])))
const p2p = pairs.map(([a, b]): Edge => ({ id: `p-${a}-${b}`, from: a, to: b, kind: 'archimate:flow', route: 'straight', hidden: true }))
const spokes = APPS.map(([id]): Edge => ({ id: `s-${id}`, from: id, to: 'mid', kind: 'archimate:flow', route: 'straight', hidden: true }))
const all = (ids: string[], at = 0, step = 120): Action[] => ids.map((edge, i) => ({ do: 'draw', edge, at: at + i * step }))

export const integrationStylesEvolution: Scene = {
  slug: 'integration-styles-evolution',
  title: 'How integration styles evolved',
  summary: 'The same five applications connected five ways, in the order the industry adopted them: point-to-point, hub-and-spoke, enterprise service bus, API-led layers and an event mesh, with what each fixed and what it cost.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 720 },
  nodes,
  edges: [...p2p, ...spokes, { id: 'e-exp', from: 'exp', to: 'mid', kind: 'archimate:serving', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true }],
  steps: [
    {
      id: 'apps', title: 'Five applications that need to talk',
      caption: 'A web shop, CRM, ERP, warehouse and billing system all need each other’s data: orders, customers, stock and invoices. How they are connected has changed a lot over the decades.',
      actions: [{ do: 'highlight', target: APPS.map(([id]) => id) }],
    },
    {
      id: 'p2p', title: 'Point-to-point',
      caption: 'The first approach: connect each pair directly, with its own interface and data format. Simple for two systems, but five systems need up to ten connections, and every change ripples through several of them.',
      actions: [...all(p2p.map((e) => e.id)), { do: 'badge', target: 'erp', text: '10 connections', tone: 'warn', at: 1400 }],
    },
    {
      id: 'hub', title: 'Hub-and-spoke',
      caption: 'Integration brokers in the 1990s put a hub in the middle. Each system connects once, to the hub, which routes and translates messages. Five connections instead of ten, but the hub becomes a bottleneck and a single point of failure.',
      actions: [{ do: 'hide', target: p2p.map((e) => e.id) }, { do: 'show', target: 'mid', at: 400 }, ...all(spokes.map((e) => e.id), 700)],
    },
    {
      id: 'esb', title: 'Enterprise service bus',
      caption: 'The ESB of the 2000s spread the hub’s work along a bus, adding service interfaces, transformation, routing and orchestration. It worked, but logic piled up in the bus, and one central team owned every change.',
      actions: [{ do: 'morph', target: 'mid', to: { label: 'Enterprise service bus' } }, { do: 'badge', target: 'mid', text: 'Logic piles up here', tone: 'warn', at: 600 }],
    },
    {
      id: 'api', title: 'API-led connectivity',
      caption: 'API-led designs, as MuleSoft describes them, use three layers: system APIs that expose each application, process APIs that combine them, and experience APIs shaped for each channel, such as a mobile app. Teams own their own APIs.',
      actions: [
        { do: 'morph', target: 'mid', to: { label: 'Process APIs' } },
        ...APPS.map(([id], i): Action => ({ do: 'badge', target: id, text: 'System API', tone: 'ok', at: 300 + i * 150 })),
        { do: 'show', target: 'exp', at: 1200 }, { do: 'draw', edge: 'e-exp', at: 1400 },
      ],
    },
    {
      id: 'events', title: 'Events and an event mesh',
      caption: 'With events, systems publish what happened, such as OrderPlaced, and any system that cares subscribes. Publishers don’t know their consumers. An event mesh links event brokers across clouds and sites so events reach subscribers anywhere.',
      actions: [
        { do: 'hide', target: ['exp', 'e-exp'] }, { do: 'morph', target: 'mid', to: { label: 'Event mesh (brokers)' } },
        { do: 'packet', edge: 's-shop', label: 'OrderPlaced', colour: 'violet', at: 500 },
        ...['erp', 'wms', 'bill'].map((id, i): Action => ({ do: 'packet', edge: `s-${id}`, label: 'OrderPlaced', colour: 'violet', reverse: true, at: 1800 + i * 200 })),
      ],
    },
    {
      id: 'mix', title: 'Most estates use a mix',
      caption: 'Newer styles didn’t erase the old ones. A typical estate has some point-to-point links, an old ESB, APIs for request and response, and events for things that happened. Choose per integration, not per decade.',
      actions: [{ do: 'highlight', target: [...APPS.map(([id]) => id), 'mid'], colour: 'cyan' }],
    },
  ],
  transcript: 'A summary in our own words of the main enterprise integration styles: point-to-point, hub-and-spoke brokers, the enterprise service bus, API-led connectivity (a term used by MuleSoft) and event meshes. The applications and events are fictional.',
  related: { tools: ['integration-pattern-advisor', 'integration-retry-builder'], walkthroughs: ['api-gateway-lifecycle', 'event-driven-pub-sub', 'change-data-capture'] },
}
