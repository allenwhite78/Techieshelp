import type { Scene } from '../types'

/**
 * ArchiMate 3.2 Value Stream stages linked by triggering, a stakeholder who receives the value, and
 * Capabilities serving each stage. Lead times are illustrative.
 */
const X = [40, 270, 500, 730, 960]
export const valueStream: Scene = {
  slug: 'value-stream',
  title: 'Value stream walkthrough',
  summary: 'How to model an end-to-end value stream in ArchiMate, connect the capabilities behind each stage, and use it to find where value gets stuck.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 580 },
  groups: [
    { id: 'vs', kind: 'archimate:grouping', label: 'Value stream', x: 20, y: 180, w: 1160, h: 150 },
    { id: 'caps', kind: 'archimate:grouping', label: 'Capabilities', x: 20, y: 400, w: 1160, h: 160 },
  ],
  nodes: [
    { id: 'customer', kind: 'archimate:business-actor', label: 'Customer', x: 500, y: 40, w: 200, h: 70 },
    ...([['s1', 'Place order'], ['s2', 'Take payment'], ['s3', 'Pick and pack'], ['s4', 'Ship'], ['s5', 'Deliver and support']] as const)
      .map(([id, label], i) => ({ id, kind: 'archimate:value-stream' as const, label, x: X[i], y: 225, w: 200, h: 80 })),
    ...([['c1', 'Order capture'], ['c2', 'Payment processing'], ['c3', 'Warehouse management'], ['c4', 'Logistics'], ['c5', 'Customer service']] as const)
      .map(([id, label], i) => ({ id, kind: 'archimate:capability' as const, label, x: X[i], y: 450, w: 200, h: 80, hidden: true })),
  ],
  edges: [
    { id: 'wants', from: 'customer', to: 's1', kind: 'archimate:association', fromSide: 'left', toSide: 'top', offset: [0, 40], route: [[180, 75]], hidden: true },
    ...[1, 2, 3, 4].map((i) => ({ id: `t${i}`, from: `s${i}`, to: `s${i + 1}`, kind: 'archimate:triggering' as const, fromSide: 'right' as const, toSide: 'left' as const, route: 'straight' as const, hidden: true })),
    { id: 'value', from: 's5', to: 'customer', kind: 'archimate:serving', fromSide: 'top', toSide: 'right', route: [[1060, 75]], hidden: true },
    ...[1, 2, 3, 4, 5].map((i) => ({ id: `e${i}`, from: `c${i}`, to: `s${i}`, kind: 'archimate:serving' as const, fromSide: 'top' as const, toSide: 'bottom' as const, offset: 40, route: 'straight' as const, hidden: true })),
  ],
  steps: [
    {
      id: 'what', title: 'Follow the value, not the org chart',
      caption: 'A value stream shows the stages an organisation goes through to deliver something a stakeholder values, end to end. Here: a customer’s order, from clicking Buy to having the goods and any help they need.',
      actions: [{ do: 'highlight', target: 'customer' }],
    },
    {
      id: 'trigger', title: 'It starts with the stakeholder',
      caption: 'A value stream begins with a stakeholder wanting something. The customer wants their order; that request kicks off the first stage.',
      actions: [{ do: 'draw', edge: 'wants' }, { do: 'packet', edge: 'wants', label: 'order', at: 500 }, { do: 'highlight', target: 's1', at: 1600 }],
    },
    {
      id: 'stages', title: 'Stages in order',
      caption: 'Each stage adds value and hands over to the next: Place order, Take payment, Pick and pack, Ship, Deliver and support. Stages are named by what they achieve, not by which department does them.',
      actions: [1, 2, 3, 4].flatMap((i) => [{ do: 'draw' as const, edge: `t${i}`, at: (i - 1) * 500 }, { do: 'packet' as const, edge: `t${i}`, at: (i - 1) * 500 + 300 }]),
    },
    {
      id: 'value', title: 'Value comes back to the customer',
      caption: 'The last stage serves the customer: the goods arrived and any problem was sorted. That is the value the whole stream exists to deliver.',
      actions: [{ do: 'draw', edge: 'value' }, { do: 'packet', edge: 'value', label: 'value', colour: 'lime', at: 500 }],
    },
    {
      id: 'capabilities', title: 'Capabilities make each stage possible',
      caption: 'Under each stage sits the capability that enables it, linked by Serving. Warehouse management serves Pick and pack, Logistics serves Ship. This joins the value stream to the capability map.',
      actions: [{ do: 'show', target: ['c1', 'c2', 'c3', 'c4', 'c5'] }, ...[1, 2, 3, 4, 5].map((i) => ({ do: 'draw' as const, edge: `e${i}`, at: 300 + i * 200 }))],
    },
    {
      id: 'measure', title: 'Measure each stage',
      caption: 'Add the time each stage takes. Ordering takes minutes and payment an hour, but picking and packing takes two days. The customer only feels the total, so the slowest stage sets the experience.',
      actions: [
        { do: 'badge', target: 's1', text: '2 min', tone: 'ok', sticky: true }, { do: 'badge', target: 's2', text: '1 h', tone: 'ok', sticky: true },
        { do: 'badge', target: 's3', text: '2 days', tone: 'fail', sticky: true }, { do: 'badge', target: 's4', text: '1 day', tone: 'ok', sticky: true },
        { do: 'badge', target: 's5', text: 'Same day', tone: 'ok', sticky: true },
      ],
    },
    {
      id: 'bottleneck', title: 'Trace the bottleneck to a capability',
      caption: 'Follow the slow stage down to the capability that serves it. Warehouse management is weak: stock is tracked on paper and picking is manual. That’s where improvement will pay off.',
      actions: [{ do: 'highlight', target: ['s3', 'c3'], colour: 'rose', pulse: true }, { do: 'badge', target: 'c3', text: 'Weak', tone: 'fail', sticky: true, at: 500 }],
    },
    {
      id: 'invest', title: 'Invest where the customer feels it',
      caption: 'The value stream turns a long list of possible projects into a clear priority: fix warehouse management first. Measure the stage again afterwards to show the customer-facing gain.',
      actions: [{ do: 'highlight', target: ['c3', 'customer'], colour: 'lime' }],
    },
  ],
  related: { tools: ['architecture-diagram-generator'], articles: [], walkthroughs: ['capability-to-application-map', 'baseline-to-target-architecture'] },
}
