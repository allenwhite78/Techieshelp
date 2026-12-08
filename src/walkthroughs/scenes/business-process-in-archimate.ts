import type { Scene } from '../types'

/**
 * No. 59 (handoff part 2 §3.2): modelling one business process in ArchiMate, from the event that starts it to the
 * technology that supports it: Business Event, Business Process with sub-processes, Business Role, Business Object,
 * Business Service, Application Services and Component, Node. ArchiMate 3.2 relationships; the shop is fictional.
 */
const S = { w: 200, h: 64 }
export const businessProcessInArchimate: Scene = {
  slug: 'business-process-in-archimate',
  title: 'A business process in ArchiMate',
  summary: 'Model one business process in ArchiMate step by step: the event that starts it, its steps, who performs it, the information it uses, the service it offers the customer, and the applications and technology underneath.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 660 },
  nodes: [
    { id: 'customer', kind: 'archimate:business-actor', label: 'Customer', x: 20, y: 30, w: 190, h: 60 },
    { id: 'bsvc', kind: 'archimate:business-service', label: 'Online ordering', x: 480, y: 30, ...S, hidden: true },
    { id: 'event', kind: 'archimate:business-event', label: 'Order received', x: 20, y: 200, w: 190, h: 64 },
    { id: 'proc', kind: 'archimate:business-process', label: 'Handle order', x: 240, y: 150, w: 700, h: 150, container: true, hidden: true },
    { id: 's1', kind: 'archimate:business-process', label: 'Check stock', x: 260, y: 210, ...S, hidden: true },
    { id: 's2', kind: 'archimate:business-process', label: 'Take payment', x: 480, y: 210, ...S, hidden: true },
    { id: 's3', kind: 'archimate:business-process', label: 'Arrange delivery', x: 700, y: 210, ...S, hidden: true },
    { id: 'done', kind: 'archimate:business-event', label: 'Order confirmed', x: 980, y: 200, w: 200, h: 64, hidden: true },
    { id: 'role', kind: 'archimate:business-role', label: 'Order desk', x: 20, y: 340, w: 190, h: 60, hidden: true },
    { id: 'order', kind: 'archimate:business-object', label: 'Order', x: 980, y: 340, w: 200, h: 60, hidden: true },
    { id: 'as1', kind: 'archimate:application-service', label: 'Stock lookup', x: 260, y: 430, ...S, hidden: true },
    { id: 'as2', kind: 'archimate:application-service', label: 'Card payment', x: 480, y: 430, ...S, hidden: true },
    { id: 'app', kind: 'archimate:application-component', label: 'Shop platform', x: 370, y: 560, w: 200, h: 64, hidden: true },
    { id: 'node', kind: 'archimate:node', label: 'Kubernetes cluster', x: 760, y: 560, w: 220, h: 64, hidden: true },
  ],
  edges: [
    { id: 'e-start', from: 'event', to: 's1', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', offset: [0, 10], route: 'straight', hidden: true },
    { id: 'e-12', from: 's1', to: 's2', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-23', from: 's2', to: 's3', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-end', from: 's3', to: 'done', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', offset: [0, -10], route: 'straight', hidden: true },
    { id: 'e-role', from: 'role', to: 'proc', kind: 'archimate:assignment', fromSide: 'right', toSide: 'bottom', offset: [0, -250], hidden: true },
    { id: 'e-obj', from: 's3', to: 'order', kind: 'archimate:access', fromSide: 'bottom', toSide: 'left', hidden: true },
    { id: 'e-real', from: 'proc', to: 'bsvc', kind: 'archimate:realization', fromSide: 'top', toSide: 'bottom', offset: [-10, 0], hidden: true },
    { id: 'e-serve', from: 'bsvc', to: 'customer', kind: 'archimate:serving', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'e-as1', from: 'as1', to: 's1', kind: 'archimate:serving', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'e-as2', from: 'as2', to: 's2', kind: 'archimate:serving', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'e-r1', from: 'app', to: 'as1', kind: 'archimate:realization', fromSide: 'top', toSide: 'bottom', offset: [-50, 0], hidden: true },
    { id: 'e-r2', from: 'app', to: 'as2', kind: 'archimate:realization', fromSide: 'top', toSide: 'bottom', offset: [50, 0], hidden: true },
    { id: 'e-node', from: 'node', to: 'app', kind: 'archimate:serving', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'event', title: 'Something happens',
      caption: 'Every process starts with a trigger. In ArchiMate that is a Business Event: here, an order arriving from the web shop. Events have no duration; they just happen.',
      actions: [{ do: 'highlight', target: 'event', pulse: true }],
    },
    {
      id: 'process', title: 'The process and its steps',
      caption: 'The Business Process is the behaviour that follows: handle the order. It can be broken into sub-processes, linked by Triggering arrows in the order they happen.',
      actions: [{ do: 'show', target: 'proc' }, { do: 'show', target: ['s1', 's2', 's3'], at: 300 }, { do: 'draw', edge: 'e-start', at: 600 }, { do: 'draw', edge: 'e-12', at: 900 }, { do: 'draw', edge: 'e-23', at: 1200 }],
    },
    {
      id: 'end', title: 'An outcome event',
      caption: 'The process ends with another event, Order confirmed, which can trigger other processes such as warehouse picking. Chaining events and processes this way shows end-to-end flow across teams.',
      actions: [{ do: 'show', target: 'done' }, { do: 'draw', edge: 'e-end', at: 300 }, { do: 'packet', edge: 'e-start', label: 'order', at: 700 }, { do: 'packet', edge: 'e-12', at: 1400 }, { do: 'packet', edge: 'e-23', at: 2100 }, { do: 'packet', edge: 'e-end', at: 2800 }],
    },
    {
      id: 'who-what', title: 'Who does it, and with what information',
      caption: 'A Business Role is assigned to the process: the order desk, whoever fills it. The process accesses a Business Object, the order, which shows the information it creates or changes.',
      actions: [{ do: 'show', target: ['role', 'order'] }, { do: 'draw', edge: 'e-role', at: 300 }, { do: 'draw', edge: 'e-obj', at: 600 }],
    },
    {
      id: 'service', title: 'The service the customer sees',
      caption: 'The customer doesn’t see the steps, only the result. The process realises a Business Service, online ordering, which serves the customer. Services are how layers and parties connect in ArchiMate.',
      actions: [{ do: 'show', target: 'bsvc' }, { do: 'draw', edge: 'e-real', at: 300 }, { do: 'draw', edge: 'e-serve', at: 700 }, { do: 'highlight', target: ['bsvc', 'customer'], colour: 'lime', at: 1000 }],
    },
    {
      id: 'apps', title: 'Applications support the steps',
      caption: 'Below the business layer, Application Services serve individual steps: stock lookup for checking stock, card payment for taking payment. Each is realised by an Application Component, the shop platform.',
      actions: [{ do: 'show', target: ['as1', 'as2'] }, { do: 'draw', edge: 'e-as1', at: 300 }, { do: 'draw', edge: 'e-as2', at: 300 }, { do: 'show', target: 'app', at: 700 }, { do: 'draw', edge: 'e-r1', at: 900 }, { do: 'draw', edge: 'e-r2', at: 900 }],
    },
    {
      id: 'tech', title: 'Technology underneath',
      caption: 'The application runs on a Node, here a Kubernetes cluster, which serves it. Now one diagram connects a customer’s order to the infrastructure behind it.',
      actions: [{ do: 'show', target: 'node' }, { do: 'draw', edge: 'e-node', at: 300 }, { do: 'highlight', target: 'node', colour: 'lime', at: 700 }],
    },
    {
      id: 'impact', title: 'Why model it this way',
      caption: 'If the payment service fails, follow the arrows: the Take payment step stops, orders can’t be confirmed, and the customer can’t order online. Impact analysis is the everyday payoff.',
      actions: [{ do: 'highlight', target: 'as2', colour: 'rose', pulse: true }, { do: 'highlight', target: ['s2', 'done', 'bsvc'], colour: 'amber', at: 700 }],
    },
  ],
  transcript: 'Uses business, application and technology elements of the ArchiMate® 3.2 Specification and their relationships, explained in our own words. ArchiMate is a registered trademark of The Open Group. The shop is fictional.',
  related: { tools: [], cheatSheets: ['archimate-notation'], walkthroughs: ['archimate-in-5-minutes', 'request-through-all-layers', 'value-stream'] },
}
