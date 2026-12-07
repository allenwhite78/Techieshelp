import type { Scene } from '../types'

/**
 * Publish/subscribe through a broker (for example a Kafka topic with consumer groups, or a Service Bus topic
 * with subscriptions): fan-out, durable buffering, independent consumers, at-least-once delivery with idempotent
 * handlers, per-key ordering and a dead-letter queue for poison messages.
 */
export const eventDrivenPubSub: Scene = {
  slug: 'event-driven-pub-sub',
  title: 'Event-driven architecture: publish/subscribe fan-out',
  summary: 'How one published event reaches many independent services through a broker, why that decouples them, and the delivery rules every consumer has to handle.',
  category: 'data-integration',
  notation: 'c4',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'orders', kind: 'c4:container', label: 'Order service', sublabel: 'producer', x: 40, y: 260, w: 220, h: 110 },
    { id: 'broker', kind: 'c4:container', label: 'Event broker', sublabel: 'topic: orders', x: 360, y: 240, w: 230, h: 150 },
    { id: 'billing', kind: 'c4:container', label: 'Billing', sublabel: 'subscriber', x: 820, y: 30, w: 220, h: 100 },
    { id: 'warehouse', kind: 'c4:container', label: 'Warehouse', sublabel: 'subscriber', x: 820, y: 170, w: 220, h: 100 },
    { id: 'email', kind: 'c4:container', label: 'Email notifications', sublabel: 'subscriber', x: 820, y: 310, w: 220, h: 100 },
    { id: 'analytics', kind: 'c4:container', label: 'Analytics', sublabel: 'new subscriber', x: 820, y: 450, w: 220, h: 100, hidden: true },
    { id: 'dlq', kind: 'c4:database', label: 'Dead-letter queue', x: 375, y: 470, w: 200, h: 120, hidden: true },
  ],
  edges: [
    { id: 'pub', from: 'orders', to: 'broker', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', text: 'publish' },
    { id: 's1', from: 'broker', to: 'billing', kind: 'c4:rel', fromSide: 'right', toSide: 'left', offset: [-45, 0], route: [[690, 270], [690, 80]] },
    { id: 's2', from: 'broker', to: 'warehouse', kind: 'c4:rel', fromSide: 'right', toSide: 'left', offset: [-15, 0], route: [[720, 300], [720, 220]] },
    { id: 's3', from: 'broker', to: 'email', kind: 'c4:rel', fromSide: 'right', toSide: 'left', offset: [15, 0], route: [[720, 330], [720, 360]] },
    { id: 's4', from: 'broker', to: 'analytics', kind: 'c4:rel', fromSide: 'right', toSide: 'left', offset: [45, 0], route: [[690, 360], [690, 500]], hidden: true },
    { id: 'dead', from: 'broker', to: 'dlq', kind: 'c4:rel', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'coupling', title: 'The problem with direct calls',
      caption: 'When an order is placed, billing, the warehouse and email all need to know. If the order service called each one directly, it would wait on all of them, fail when any is down, and change every time a new one is added.',
      actions: [{ do: 'highlight', target: ['orders', 'billing', 'warehouse', 'email'] }],
    },
    {
      id: 'publish', title: 'Publish an event, once',
      caption: 'Instead, the order service publishes one event, OrderPlaced, to a topic on a broker and carries on. It doesn’t know or care who is listening. The event is a fact: this order was placed.',
      actions: [{ do: 'packet', edge: 'pub', label: 'OrderPlaced #1042', colour: 'violet' }, { do: 'badge', target: 'broker', text: 'Stored durably', tone: 'ok', at: 1300 }],
    },
    {
      id: 'fan-out', title: 'The broker fans it out',
      caption: 'Each subscriber has its own subscription, so each gets its own copy of the event. Billing raises an invoice, the warehouse reserves stock and email sends a confirmation, all independently.',
      actions: [
        { do: 'packet', edge: 's1', label: '#1042', colour: 'violet' }, { do: 'packet', edge: 's2', label: '#1042', colour: 'violet', at: 100 }, { do: 'packet', edge: 's3', label: '#1042', colour: 'violet', at: 200 },
      ],
    },
    {
      id: 'buffer', title: 'A slow or offline consumer doesn’t block anyone',
      caption: 'The email service is down for maintenance. Its messages simply wait in its subscription. Orders and the other consumers carry on, and email catches up when it returns.',
      actions: [
        { do: 'badge', target: 'email', text: 'Offline', tone: 'fail' }, { do: 'packet', edge: 'pub', label: '#1043', colour: 'violet', at: 300 },
        { do: 'packet', edge: 's1', label: '#1043', colour: 'violet', at: 1500 }, { do: 'packet', edge: 's2', label: '#1043', colour: 'violet', at: 1600 },
        { do: 'badge', target: 'broker', text: '2 waiting for email', tone: 'warn', at: 1600 },
      ],
    },
    {
      id: 'new-subscriber', title: 'Add a consumer without touching the producer',
      caption: 'The data team adds an analytics service by creating a new subscription. The order service needs no change and no redeploy. That decoupling is the main reason teams choose events.',
      actions: [{ do: 'show', target: 'analytics' }, { do: 'draw', edge: 's4', at: 400 }, { do: 'packet', edge: 's4', label: '#1044', colour: 'violet', at: 900 }],
    },
    {
      id: 'at-least-once', title: 'Expect duplicates',
      caption: 'Most brokers guarantee at-least-once delivery: after a timeout or crash, an event can arrive twice. Consumers must be idempotent, for example by recording event IDs they’ve handled, so billing never charges twice.',
      actions: [{ do: 'packet', edge: 's1', label: '#1042 again', colour: 'amber' }, { do: 'badge', target: 'billing', text: 'Seen #1042: skip', tone: 'ok', at: 1300 }],
    },
    {
      id: 'dead-letter', title: 'Poison messages go to a dead-letter queue',
      caption: 'If an event can never be processed, such as one with a malformed field, retrying forever would block the queue. After a set number of attempts the broker moves it to a dead-letter queue for someone to inspect.',
      actions: [{ do: 'show', target: 'dlq' }, { do: 'draw', edge: 'dead', at: 300 }, { do: 'packet', edge: 'dead', label: '#1051 (bad data)', colour: 'rose', at: 600 }],
    },
    {
      id: 'trade-offs', title: 'The trade-offs',
      caption: 'Services become eventually consistent: for a moment the order exists but the invoice doesn’t. Ordering is only guaranteed per key, and following one order across services needs good tracing. In return you get resilience and independent teams.',
      actions: [{ do: 'highlight', target: ['broker', 'billing', 'warehouse', 'email', 'analytics'], colour: 'lime' }],
    },
  ],
  related: { tools: [], articles: ['rest-graphql-grpc-events-integration-patterns'], walkthroughs: ['change-data-capture', 'api-gateway-lifecycle'] },
}
