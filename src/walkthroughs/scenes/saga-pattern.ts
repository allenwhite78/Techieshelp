import type { Action, Edge, Node, Scene } from '../types'

/**
 * No. 67 (handoff part 2 §3.2): the saga pattern for a business transaction across services: a sequence of local
 * transactions with compensating actions, coordinated by an orchestrator (top) or by events (choreography, bottom).
 * ArchiMate Application Components, System Software for the broker, Flow relationships. The shop is fictional.
 */
const SV: [string, string][] = [['ord', 'Orders'], ['pay', 'Payments'], ['inv', 'Inventory'], ['ship', 'Shipping']]
const X = [40, 340, 640, 940]
const nodes: Node[] = [
  { id: 'orch', kind: 'archimate:application-component', label: 'Order saga orchestrator', x: 470, y: 50, w: 260, h: 70 },
  ...SV.map(([id, label], i): Node => ({ id, kind: 'archimate:application-component', label: `${label} service`, x: X[i]!, y: 220, w: 220, h: 64 })),
  ...SV.map(([id, label], i): Node => ({ id: `${id}2`, kind: 'archimate:application-component', label: `${label} service`, x: X[i]!, y: 420, w: 220, h: 64, hidden: true })),
  { id: 'broker', kind: 'archimate:system-software', label: 'Event broker', x: 40, y: 590, w: 1120, h: 60, hidden: true },
]
const edges: Edge[] = [
  ...SV.map(([id], i): Edge => ({ id: `o-${id}`, from: 'orch', to: id, kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: [(i - 1.5) * 60, 0] })),
  ...SV.map(([id], i): Edge => ({ id: `b-${id}`, from: `${id}2`, to: 'broker', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: [0, X[i]! + 110 - 600], route: 'straight', hidden: true })),
]
const pk = (edge: string, label: string, at: number, colour: 'cyan' | 'rose' | 'violet' | 'lime' = 'cyan', reverse = false): Action => ({ do: 'packet', edge, label, at, colour, reverse })

export const sagaPattern: Scene = {
  slug: 'saga-pattern',
  title: 'Saga pattern: orchestration vs choreography',
  summary: 'How to keep a business transaction consistent across microservices without a distributed transaction: a saga of local steps with compensating actions, coordinated by an orchestrator or by events, and how to choose.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 680 },
  groups: [
    { id: 'g-orch', kind: 'zone', label: 'Orchestration', x: 20, y: 10, w: 1160, h: 310 },
    { id: 'g-chor', kind: 'zone', label: 'Choreography', x: 20, y: 370, w: 1160, h: 300, hidden: true },
  ],
  nodes,
  edges,
  steps: [
    {
      id: 'problem', title: 'One order, four services',
      caption: 'Placing an order touches four services, each with its own database: create the order, take payment, reserve stock, book shipping. There is no single database transaction to wrap around all four.',
      actions: [{ do: 'highlight', target: SV.map(([id]) => id) }],
    },
    {
      id: 'saga', title: 'A saga of local steps',
      caption: 'A saga breaks the work into local transactions, one per service, run in order. Each step that can be undone has a compensating action, such as refunding a payment, to run if a later step fails.',
      actions: [{ do: 'badge', target: 'pay', text: 'Undo: refund', tone: 'warn', sticky: true }, { do: 'badge', target: 'ord', text: 'Undo: cancel', tone: 'warn', sticky: true, at: 400 }],
    },
    {
      id: 'orchestrate', title: 'Orchestration: a conductor',
      caption: 'With orchestration, one component runs the saga. It tells each service what to do, waits for the reply and decides the next step. The whole flow is in one place, easy to read and monitor.',
      actions: [pk('o-ord', 'CreateOrder', 0), pk('o-pay', 'TakePayment', 1300), pk('o-inv', 'ReserveStock', 2600)],
    },
    {
      id: 'fail', title: 'A step fails',
      caption: 'Inventory replies that the item is out of stock. A saga can’t roll back what already happened elsewhere, so it moves backwards, running compensating actions for each completed step.',
      actions: [pk('o-inv', 'Out of stock', 0, 'rose', true), { do: 'badge', target: 'inv', text: 'Out of stock', tone: 'fail', at: 900 }],
    },
    {
      id: 'compensate', title: 'Compensate in reverse',
      caption: 'The orchestrator tells Payments to refund, then Orders to cancel. The result isn’t as if nothing happened: the customer may see a charge and a refund. Compensations are business actions, not rollbacks.',
      actions: [pk('o-pay', 'Refund', 0, 'rose'), pk('o-ord', 'CancelOrder', 1300, 'rose')],
    },
    {
      id: 'choreograph', title: 'Choreography: services react to events',
      caption: 'With choreography there is no conductor. Each service does its step and publishes an event; the next service reacts to it. OrderCreated leads Payments to charge, and PaymentTaken leads Inventory to reserve.',
      actions: [
        { do: 'show', target: ['g-chor', 'broker', ...SV.map(([id]) => `${id}2`)] },
        ...SV.map(([id], i): Action => ({ do: 'draw', edge: `b-${id}`, at: 300 + i * 100 })),
        pk('b-ord', 'OrderCreated', 1000, 'violet'), pk('b-pay', 'OrderCreated', 2300, 'violet', true),
        pk('b-pay', 'PaymentTaken', 3400, 'violet'), pk('b-inv', 'PaymentTaken', 4700, 'violet', true),
      ],
    },
    {
      id: 'chor-fail', title: 'Failure by events too',
      caption: 'Inventory publishes OutOfStock. Payments reacts by refunding and Orders by cancelling. Nobody coordinates, so the flow only exists in the sum of the services’ reactions, which is harder to see and test.',
      actions: [pk('b-inv', 'OutOfStock', 0, 'rose'), pk('b-pay', 'OutOfStock', 1300, 'rose', true), pk('b-ord', 'OutOfStock', 1300, 'rose', true)],
    },
    {
      id: 'choose', title: 'Choosing, and making it safe',
      caption: 'Orchestration suits longer flows that need visibility; choreography suits a few loosely coupled steps. Either way, make every step and compensation idempotent, set timeouts, and log the saga’s progress.',
      actions: [{ do: 'highlight', target: 'orch', colour: 'cyan' }, { do: 'highlight', target: 'broker', colour: 'violet', at: 500 }],
    },
  ],
  transcript: 'Sagas were described by Hector Garcia-Molina and Kenneth Salem in 1987 and are widely documented for microservices, for example by Chris Richardson. This walkthrough explains orchestration and choreography in our own words; the shop is fictional.',
  related: { tools: ['integration-retry-builder'], walkthroughs: ['cqrs-event-sourcing', 'event-driven-pub-sub', 'monolith-to-microservices'] },
}
