import type { Scene } from '../types'

/**
 * S1 (handoff part 2 §3.0): ArchiMate 3.2 in five minutes. One small model built layer by layer: a Business Actor
 * served by a Business Service, realized by a Business Process, served by an Application Service, realized by an
 * Application Component, served by a Node; then a Goal associated with the service. Names are fictional.
 */
const W = { w: 220, h: 76 }
export const archimateIn5Minutes: Scene = {
  slug: 'archimate-in-5-minutes',
  title: 'ArchiMate in 5 minutes',
  summary: 'Build one small ArchiMate model layer by layer, from a customer and the business service they use down to the application and server behind it, and learn what each element means as it appears.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1100, h: 660 },
  groups: [
    { id: 'zb', kind: 'zone', label: 'Business layer', x: 20, y: 128, w: 860, h: 124 },
    { id: 'za', kind: 'zone', label: 'Application layer', x: 20, y: 318, w: 860, h: 124, hidden: true },
    { id: 'zt', kind: 'zone', label: 'Technology layer', x: 20, y: 508, w: 860, h: 124, hidden: true },
  ],
  nodes: [
    { id: 'goal', kind: 'archimate:goal', label: 'Grow online sales', x: 330, y: 22, ...W, hidden: true },
    { id: 'actor', kind: 'archimate:business-actor', label: 'Customer', x: 40, y: 160, ...W },
    { id: 'bsvc', kind: 'archimate:business-service', label: 'Online ordering', x: 330, y: 160, ...W, hidden: true },
    { id: 'proc', kind: 'archimate:business-process', label: 'Handle an order', x: 620, y: 160, ...W, hidden: true },
    { id: 'asvc', kind: 'archimate:application-service', label: 'Order API service', x: 620, y: 350, ...W, hidden: true },
    { id: 'comp', kind: 'archimate:application-component', label: 'Order system', x: 330, y: 350, ...W, hidden: true },
    { id: 'node', kind: 'archimate:node', label: 'Web server (VM)', x: 330, y: 540, ...W, hidden: true },
  ],
  edges: [
    { id: 'e1', from: 'bsvc', to: 'actor', kind: 'archimate:serving', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'e2', from: 'proc', to: 'bsvc', kind: 'archimate:realization', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'e3', from: 'asvc', to: 'proc', kind: 'archimate:serving', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'e4', from: 'comp', to: 'asvc', kind: 'archimate:realization', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e5', from: 'node', to: 'comp', kind: 'archimate:serving', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'e6', from: 'goal', to: 'bsvc', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'layers', title: 'One model, in layers',
      caption: 'ArchiMate describes an organisation in layers: business at the top, applications in the middle, technology at the bottom. We’ll build one small model an element at a time, starting with a person.',
      actions: [{ do: 'highlight', target: 'zb' }],
    },
    {
      id: 'actor', title: 'Business Actor: who',
      caption: 'A Business Actor is a person, team or organisation that does something. Ours is a customer. Actors are active structure, drawn with square corners and a stick-figure icon.',
      actions: [{ do: 'highlight', target: 'actor' }],
    },
    {
      id: 'service', title: 'Business Service: what they get',
      caption: 'A Business Service is behaviour offered to the outside world, described by what it delivers: online ordering. The serving arrow (solid line, open arrowhead) points from the service to the customer it serves.',
      actions: [{ do: 'show', target: 'bsvc' }, { do: 'draw', edge: 'e1', at: 500 }],
    },
    {
      id: 'process', title: 'Business Process: how it’s done',
      caption: 'A Business Process is a sequence of steps with a result: handle an order. It realizes the service, drawn as a dashed line with a hollow triangle. Behaviour has rounded corners.',
      actions: [{ do: 'show', target: 'proc' }, { do: 'draw', edge: 'e2', at: 500 }],
    },
    {
      id: 'app-service', title: 'Application Service',
      caption: 'Now the application layer, in light blue. An Application Service is automated behaviour that software offers: an order API service. It serves the business process from below.',
      actions: [{ do: 'show', target: 'za' }, { do: 'show', target: 'asvc', at: 300 }, { do: 'draw', edge: 'e3', at: 800 }],
    },
    {
      id: 'component', title: 'Application Component: the software',
      caption: 'An Application Component is a deployable piece of software: the order system. It realizes the application service. Note the shape: a box with two small tabs on its icon.',
      actions: [{ do: 'show', target: 'comp' }, { do: 'draw', edge: 'e4', at: 500 }],
    },
    {
      id: 'node', title: 'Node: where it runs',
      caption: 'The technology layer, in green. A Node is a computational resource such as a server or VM. It serves the order system: that is where the software runs.',
      actions: [{ do: 'show', target: 'zt' }, { do: 'show', target: 'node', at: 300 }, { do: 'draw', edge: 'e5', at: 800 }],
    },
    {
      id: 'goal', title: 'Goal: why',
      caption: 'Motivation elements record why. A Goal, drawn with cut corners in lilac, states an intention: grow online sales. An association links it to the service that supports it.',
      actions: [{ do: 'show', target: 'goal' }, { do: 'draw', edge: 'e6', at: 500 }],
    },
    {
      id: 'read', title: 'Read it bottom-up',
      caption: 'Now read upwards: the server serves the software, which realizes an application service that serves the business process, which realizes the service the customer uses. Hover any shape to learn more.',
      actions: [{ do: 'highlight', target: ['node', 'comp', 'asvc', 'proc', 'bsvc'], colour: 'lime', pulse: true }],
    },
  ],
  related: { tools: ['architecture-diagram-generator'], cheatSheets: ['archimate-notation'], walkthroughs: ['request-through-all-layers', 'motivation-chain', 'capability-to-application-map'] },
}
