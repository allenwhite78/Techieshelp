import type { Scene } from '../types'

/**
 * No. 180 (handoff part 2 §3.11, no. 171): one request traced across services with OpenTelemetry: a root span,
 * W3C traceparent propagation, child spans, export over OTLP to a Collector, sampling and the waterfall view.
 * Service names and timings are fictional.
 */
const B = { w: 170, h: 80 }
export const opentelemetryTrace: Scene = {
  slug: 'opentelemetry-trace',
  title: 'A trace with OpenTelemetry',
  summary: 'Follow one slow checkout through four services with OpenTelemetry: a trace ID created at the edge, carried in the traceparent header, child spans in each service, export to a Collector, and the waterfall that shows where the time went.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'web', kind: 'archimate:application-component', label: 'Web front end', sublabel: 'span: POST /checkout', x: 20, y: 60, ...B },
    { id: 'ord', kind: 'archimate:application-component', label: 'Orders service', sublabel: 'span: create order', x: 270, y: 60, ...B },
    { id: 'pay', kind: 'archimate:application-component', label: 'Payments service', sublabel: 'span: authorise card', x: 520, y: 60, ...B },
    { id: 'psp', kind: 'archimate:application-interface', label: 'Card provider API', sublabel: 'external', x: 770, y: 60, ...B },
    { id: 'db', kind: 'archimate:system-software', label: 'Orders database', sublabel: 'span: INSERT', x: 270, y: 230, ...B },
    { id: 'col', kind: 'archimate:system-software', label: 'OTel Collector', sublabel: 'batch · sample · export', x: 400, y: 420, w: 190, h: 80, hidden: true },
    { id: 'be', kind: 'archimate:application-service', label: 'Tracing back end', sublabel: 'waterfall view', x: 700, y: 420, w: 190, h: 80, hidden: true },
    { id: 'eng', kind: 'archimate:business-actor', label: 'On-call engineer', x: 990, y: 420, w: 170, h: 80, hidden: true },
  ],
  edges: [
    { id: 'w-o', from: 'web', to: 'ord', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'traceparent' },
    { id: 'o-p', from: 'ord', to: 'pay', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'traceparent' },
    { id: 'p-x', from: 'pay', to: 'psp', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'o-d', from: 'ord', to: 'db', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'w-c', from: 'web', to: 'col', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', route: [[105, 460]], text: 'OTLP', hidden: true },
    { id: 'd-c', from: 'db', to: 'col', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: [[355, 380], [460, 380]], hidden: true },
    { id: 'p-c', from: 'pay', to: 'col', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: [[605, 380], [530, 380]], hidden: true },
    { id: 'c-b', from: 'col', to: 'be', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'b-e', from: 'be', to: 'eng', kind: 'archimate:serving', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'root', title: 'A root span',
      caption: 'A customer checks out. The OpenTelemetry SDK in the web front end starts a root span and gives the request a trace ID, 4bf92f35…, that every later span will share.',
      actions: [{ do: 'highlight', target: 'web', colour: 'violet' }, { do: 'badge', target: 'web', text: 'trace 4bf92f35…', tone: 'ok', at: 500 }],
    },
    {
      id: 'propagate', title: 'Context travels in a header',
      caption: 'When the front end calls the orders service, the SDK adds a W3C traceparent header holding the trace ID and the caller’s span ID. The next service reads it and carries on the same trace.',
      actions: [{ do: 'packet', edge: 'w-o', label: 'traceparent' }, { do: 'packet', edge: 'o-p', label: 'traceparent', at: 900 }],
    },
    {
      id: 'children', title: 'Child spans',
      caption: 'Each service records its own spans, with a start time, duration and attributes such as http.route or db.system: a database insert in orders, a card authorisation in payments.',
      actions: [{ do: 'packet', edge: 'o-d', label: 'INSERT' }, { do: 'packet', edge: 'p-x', label: 'authorise', at: 400 }, { do: 'badge', target: 'pay', text: '2.4 s', tone: 'fail', at: 1100 }, { do: 'badge', target: 'db', text: '12 ms', tone: 'ok', at: 1100 }],
    },
    {
      id: 'export', title: 'Export to a Collector',
      caption: 'Finished spans are sent over OTLP to an OpenTelemetry Collector, not straight to a vendor. The Collector batches them, can strip sensitive attributes, and decides where they go.',
      actions: [{ do: 'show', target: ['col', 'w-c', 'd-c', 'p-c'] }, { do: 'packet', edge: 'w-c' }, { do: 'packet', edge: 'd-c', at: 200 }, { do: 'packet', edge: 'p-c', at: 400 }],
    },
    {
      id: 'sample', title: 'Sampling',
      caption: 'Keeping every trace is expensive. Tail sampling in the Collector waits until a trace is complete, then keeps all the slow or failed ones and a small share of the rest. This one is slow, so it is kept.',
      actions: [{ do: 'badge', target: 'col', text: 'Kept: over 2 s', tone: 'ok' }],
    },
    {
      id: 'waterfall', title: 'The waterfall',
      caption: 'The back end joins the spans by trace ID into a waterfall. The on-call engineer sees that 2.4 of the 2.6 seconds were the card provider call, not the database or the orders code.',
      actions: [{ do: 'show', target: ['be', 'eng', 'c-b', 'b-e'] }, { do: 'packet', edge: 'c-b' }, { do: 'packet', edge: 'b-e', at: 600 }, { do: 'highlight', target: ['pay', 'psp'], colour: 'rose', pulse: true }],
    },
    {
      id: 'link', title: 'Linked to logs and metrics',
      caption: 'Because logs carry the same trace ID, the engineer jumps from the slow span to the payment service’s log lines for that request. Traces, metrics and logs share one context.',
      actions: [{ do: 'highlight', target: ['be', 'pay'], colour: 'cyan' }],
    },
  ],
  transcript: 'Traces, spans, context propagation with the W3C Trace Context traceparent header, OTLP export, the OpenTelemetry Collector and tail sampling, as described in the OpenTelemetry documentation and the W3C Trace Context recommendation, explained in our own words. Service names, IDs and timings are fictional.',
  related: { tools: ['log-query-translator', 'golden-signals-dashboard', 'observability-cost'], articles: ['observability-costs-compared', 'golden-signals-monitoring'], walkthroughs: ['api-gateway-lifecycle', 'alert-on-call-postmortem', 'chaos-engineering-experiment'] },
}
