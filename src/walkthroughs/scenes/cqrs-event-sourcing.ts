import type { Scene } from '../types'

/**
 * No. 66 (handoff part 2 §3.2): CQRS (separate models for commands and queries) and event sourcing (store the events,
 * derive state by replaying them), shown together on one order: command, aggregate, event store, projector, read
 * model, query. ArchiMate Application Components, Interfaces and System Software; the shop is fictional.
 */
const B = { w: 220, h: 70 }
export const cqrsEventSourcing: Scene = {
  slug: 'cqrs-event-sourcing',
  title: 'CQRS and event sourcing',
  summary: 'Separate writes from reads with CQRS, store every change as an event with event sourcing, and build fast read models from those events, with eventual consistency, replay and the costs that come with them.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [
    { id: 'g-cmd', kind: 'zone', label: 'Command side (writes)', x: 270, y: 30, w: 910, h: 170, hidden: true },
    { id: 'g-qry', kind: 'zone', label: 'Query side (reads)', x: 270, y: 400, w: 650, h: 190, hidden: true },
  ],
  nodes: [
    { id: 'client', kind: 'archimate:application-component', label: 'Shop app', x: 20, y: 270, w: 200, h: 80 },
    { id: 'db', kind: 'archimate:system-software', label: 'One database for everything', x: 560, y: 270, w: 300, h: 80 },
    { id: 'cmd', kind: 'archimate:application-interface', label: 'Command API', x: 300, y: 80, ...B, hidden: true },
    { id: 'agg', kind: 'archimate:application-component', label: 'Order (aggregate)', x: 590, y: 80, ...B, hidden: true },
    { id: 'store', kind: 'archimate:system-software', label: 'Event store (append-only)', x: 920, y: 80, w: 240, h: 70, hidden: true },
    { id: 'proj', kind: 'archimate:application-component', label: 'Projector', x: 940, y: 300, w: 220, h: 70, hidden: true },
    { id: 'read', kind: 'archimate:system-software', label: 'Read model: order summaries', x: 620, y: 470, w: 260, h: 70, hidden: true },
    { id: 'qry', kind: 'archimate:application-interface', label: 'Query API', x: 300, y: 470, ...B, hidden: true },
  ],
  edges: [
    { id: 'e-crud', from: 'client', to: 'db', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'read and write' },
    { id: 'e-cmd', from: 'client', to: 'cmd', kind: 'archimate:flow', fromSide: 'top', toSide: 'left', hidden: true },
    { id: 'e-agg', from: 'cmd', to: 'agg', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-app', from: 'agg', to: 'store', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'append', hidden: true },
    { id: 'e-proj', from: 'store', to: 'proj', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: [10, 0], route: 'straight', hidden: true },
    { id: 'e-read', from: 'proj', to: 'read', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'right', hidden: true },
    { id: 'e-qry', from: 'read', to: 'qry', kind: 'archimate:flow', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'e-back', from: 'qry', to: 'client', kind: 'archimate:flow', fromSide: 'left', toSide: 'bottom', hidden: true },
  ],
  steps: [
    {
      id: 'crud', title: 'One model for reading and writing',
      caption: 'Most applications read and write through the same model and tables. That is fine until reads and writes need very different things: complex rules on the way in, fast, wide summaries on the way out.',
      actions: [{ do: 'packet', edge: 'e-crud', label: 'save order' }, { do: 'packet', edge: 'e-crud', label: 'list orders', reverse: true, at: 1500 }],
    },
    {
      id: 'split', title: 'CQRS: two sides',
      caption: 'Command Query Responsibility Segregation splits them. Commands, such as PlaceOrder, change state through a model built for rules. Queries read from a separate model built for answering questions quickly.',
      actions: [{ do: 'hide', target: ['db', 'e-crud'] }, { do: 'show', target: ['g-cmd', 'g-qry'], at: 300 }, { do: 'show', target: ['cmd', 'agg', 'qry'], at: 600 }],
    },
    {
      id: 'command', title: 'A command is checked, then recorded',
      caption: 'The app sends PlaceOrder. The order aggregate checks its rules, such as stock and credit, and if they pass, records what happened: OrderPlaced. Commands can be refused; events are facts.',
      actions: [{ do: 'draw', edge: 'e-cmd' }, { do: 'draw', edge: 'e-agg', at: 200 }, { do: 'packet', edge: 'e-cmd', label: 'PlaceOrder', at: 600 }, { do: 'packet', edge: 'e-agg', label: 'PlaceOrder', at: 1700 }, { do: 'badge', target: 'agg', text: 'Rules pass', tone: 'ok', at: 2600 }],
    },
    {
      id: 'events', title: 'Event sourcing: store the events',
      caption: 'With event sourcing, the database keeps the events themselves, in order, and never updates them. The current state of an order is whatever you get by replaying its events from the start.',
      actions: [{ do: 'show', target: 'store' }, { do: 'draw', edge: 'e-app', at: 300 }, { do: 'packet', edge: 'e-app', label: 'OrderPlaced', colour: 'violet', at: 700 }, { do: 'badge', target: 'store', text: '3 events stored', tone: 'ok', sticky: true, at: 1800 }],
    },
    {
      id: 'project', title: 'Projections build the read model',
      caption: 'A projector subscribes to the events and keeps a read model up to date: here, one row per order with its total and status, exactly what the order list screen needs.',
      actions: [{ do: 'show', target: ['proj', 'read'] }, { do: 'draw', edge: 'e-proj', at: 300 }, { do: 'draw', edge: 'e-read', at: 600 }, { do: 'packet', edge: 'e-proj', label: 'events', colour: 'violet', at: 1000 }, { do: 'packet', edge: 'e-read', label: 'update row', at: 2100 }],
    },
    {
      id: 'query', title: 'Queries read the projection',
      caption: 'Queries go to the read model, which is fast and already shaped. The catch: it is updated just after the event, so it can be a moment behind. Design the screens to cope with that eventual consistency.',
      actions: [{ do: 'draw', edge: 'e-qry' }, { do: 'draw', edge: 'e-back', at: 200 }, { do: 'packet', edge: 'e-qry', label: 'orders list', at: 600 }, { do: 'packet', edge: 'e-back', label: 'orders list', at: 1700 }, { do: 'badge', target: 'read', text: 'A moment behind', tone: 'warn', at: 600 }],
    },
    {
      id: 'replay', title: 'History for free',
      caption: 'Because every event is kept, you get a full audit trail, can rebuild any read model from scratch, and can add a new projection later, such as sales by region, by replaying history into it.',
      actions: [{ do: 'packet', edge: 'e-proj', label: 'replay all', colour: 'amber', count: 3 }, { do: 'highlight', target: 'store', colour: 'lime', pulse: true }],
    },
    {
      id: 'cost', title: 'Use it where it pays',
      caption: 'Both patterns add moving parts, and event schemas are hard to change once stored. Use them for complex, high-value domains. CQRS also works without event sourcing, with a read model fed from ordinary tables.',
      actions: [{ do: 'highlight', target: ['g-cmd', 'g-qry'], colour: 'amber' }],
    },
  ],
  transcript: 'CQRS (Command Query Responsibility Segregation) was described by Greg Young, building on Bertrand Meyer’s command–query separation, and event sourcing is widely described by Martin Fowler and others. This walkthrough explains both in our own words; the shop is fictional.',
  related: { tools: ['data-pattern-advisor'], walkthroughs: ['ddd-bounded-contexts', 'saga-pattern', 'event-driven-pub-sub'] },
}
