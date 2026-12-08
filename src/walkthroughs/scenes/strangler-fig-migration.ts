import type { Scene } from '../types'

/**
 * No. 63 (handoff part 2 §3.2): the strangler fig pattern (named by Martin Fowler): put a routing facade in front of
 * a legacy system, move one capability at a time to new services, route its traffic over, and retire the legacy
 * system when nothing is left. ArchiMate Application Components; the system is fictional.
 */
const M = { w: 230, h: 56 }
const N = { w: 230, h: 64 }
export const stranglerFigMigration: Scene = {
  slug: 'strangler-fig-migration',
  title: 'Strangler fig migration of a legacy system',
  summary: 'Replace a legacy system without a big-bang cut-over: put a routing facade in front, move one capability at a time to a new service, keep data in step, and retire the old system once nothing routes to it.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 640 },
  nodes: [
    { id: 'users', kind: 'archimate:business-actor', label: 'Users and other systems', x: 20, y: 290, w: 220, h: 70 },
    { id: 'facade', kind: 'archimate:application-component', label: 'Routing facade (API gateway)', x: 320, y: 285, w: 230, h: 80, hidden: true },
    { id: 'legacy', kind: 'archimate:application-component', label: 'Legacy order system', x: 640, y: 30, w: 540, h: 310, container: true },
    { id: 'lm1', kind: 'archimate:application-component', label: 'Catalogue', x: 680, y: 75, ...M },
    { id: 'lm2', kind: 'archimate:application-component', label: 'Orders', x: 680, y: 150, ...M },
    { id: 'lm3', kind: 'archimate:application-component', label: 'Invoicing', x: 680, y: 225, ...M },
    { id: 'n1', kind: 'archimate:application-component', label: 'Catalogue service', x: 640, y: 420, ...N, hidden: true },
    { id: 'n2', kind: 'archimate:application-component', label: 'Orders service', x: 950, y: 420, ...N, hidden: true },
    { id: 'n3', kind: 'archimate:application-component', label: 'Invoicing service', x: 640, y: 540, ...N, hidden: true },
  ],
  edges: [
    { id: 'e-direct', from: 'users', to: 'legacy', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [0, 140], route: 'straight' },
    { id: 'e-in', from: 'users', to: 'facade', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'f1', from: 'facade', to: 'lm1', kind: 'archimate:flow', fromSide: 'top', toSide: 'left', offset: [-60, 0], hidden: true },
    { id: 'f2', from: 'facade', to: 'lm2', kind: 'archimate:flow', fromSide: 'top', toSide: 'left', offset: [0, 0], hidden: true },
    { id: 'f3', from: 'facade', to: 'lm3', kind: 'archimate:flow', fromSide: 'top', toSide: 'left', offset: [60, 0], hidden: true },
    { id: 'g1', from: 'facade', to: 'n1', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', offset: [-60, 0], hidden: true },
    { id: 'g2', from: 'facade', to: 'n2', kind: 'archimate:flow', fromSide: 'right', toSide: 'top', route: [[600, 325], [600, 395], [1065, 395]], hidden: true },
    { id: 'g3', from: 'facade', to: 'n3', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', offset: [60, 0], hidden: true },
    { id: 'sync', from: 'n2', to: 'lm2', kind: 'archimate:flow', fromSide: 'right', toSide: 'right', route: [[1190, 452], [1190, 178]], hidden: true },
  ],
  steps: [
    {
      id: 'legacy', title: 'A system too big to replace at once',
      caption: 'The legacy order system does everything: catalogue, orders and invoicing. Rewriting it and switching over in one go is risky: years of work with nothing to show, then one big cut-over that can fail.',
      actions: [{ do: 'packet', edge: 'e-direct', label: 'all requests' }, { do: 'highlight', target: 'legacy', at: 800 }],
    },
    {
      id: 'facade', title: 'Put a facade in front',
      caption: 'First, put a routing layer such as an API gateway or reverse proxy between the users and the legacy system. At first it passes everything straight through, so nothing changes for users.',
      actions: [
        { do: 'hide', target: 'e-direct' }, { do: 'show', target: 'facade', at: 300 }, { do: 'draw', edge: 'e-in', at: 500 },
        { do: 'draw', edge: 'f1', at: 800 }, { do: 'draw', edge: 'f2', at: 800 }, { do: 'draw', edge: 'f3', at: 800 },
        { do: 'packet', edge: 'e-in', label: 'request', at: 1500 }, { do: 'packet', edge: 'f2', at: 2400 },
      ],
    },
    {
      id: 'first', title: 'Move one capability',
      caption: 'Pick a capability with clear edges and real value, such as the catalogue. Build it as a new service, then change the facade to route catalogue requests to it. If it misbehaves, route them back.',
      actions: [{ do: 'show', target: 'n1' }, { do: 'draw', edge: 'g1', at: 400 }, { do: 'hide', target: 'f1', at: 900 }, { do: 'packet', edge: 'g1', label: 'catalogue', colour: 'lime', at: 1300 }, { do: 'badge', target: 'lm1', text: 'No longer used', tone: 'warn', sticky: true, at: 1600 }],
    },
    {
      id: 'data', title: 'Keep the data in step',
      caption: 'The hard part is usually data. While both old and new code use orders, their data must stay consistent, for example by syncing changes between them, until the old module is gone.',
      actions: [{ do: 'show', target: 'n2' }, { do: 'draw', edge: 'g2', at: 400 }, { do: 'draw', edge: 'sync', at: 900 }, { do: 'packet', edge: 'sync', label: 'changes', colour: 'amber', at: 1400 }, { do: 'highlight', target: ['n2', 'lm2'], colour: 'amber', at: 1400 }],
    },
    {
      id: 'switch', title: 'Switch the traffic over',
      caption: 'When the new orders service is proven, perhaps after routing a small share of users to it first, the facade sends all order traffic to it and the sync can stop.',
      actions: [{ do: 'hide', target: ['f2', 'sync'] }, { do: 'packet', edge: 'g2', label: 'orders', colour: 'lime', at: 400 }, { do: 'badge', target: 'lm2', text: 'No longer used', tone: 'warn', sticky: true, at: 900 }],
    },
    {
      id: 'last', title: 'The last piece',
      caption: 'Invoicing follows the same way. Each move is small enough to test, release and undo on its own, and the business gets value after each one rather than at the end.',
      actions: [{ do: 'show', target: 'n3' }, { do: 'draw', edge: 'g3', at: 400 }, { do: 'hide', target: 'f3', at: 900 }, { do: 'packet', edge: 'g3', label: 'invoices', colour: 'lime', at: 1300 }, { do: 'badge', target: 'lm3', text: 'No longer used', tone: 'warn', sticky: true, at: 1600 }],
    },
    {
      id: 'retire', title: 'Retire the legacy system',
      caption: 'Once nothing routes to it, the legacy system is switched off and its data archived. Like the strangler fig that grows around a host tree, the new system has gradually taken its place.',
      actions: [{ do: 'hide', target: ['legacy', 'lm1', 'lm2', 'lm3'] }, { do: 'highlight', target: ['n1', 'n2', 'n3'], colour: 'lime', at: 600 }],
    },
  ],
  transcript: 'The strangler fig pattern was named by Martin Fowler, after the fig trees that grow around a host tree. This walkthrough explains it in our own words; the system is fictional.',
  related: { tools: ['migration-wave-planner'], walkthroughs: ['monolith-to-microservices', 'application-portfolio-time', 'api-gateway-lifecycle'] },
}
