import type { Scene } from '../types'

/**
 * No. 200 (handoff part 2 §3.13, no. 191): events with SAP Event Mesh or Advanced Event Mesh: a standard business
 * event raised in S/4HANA, published to a topic, delivered to subscriber queues, consumed independently, and
 * replayed after an outage. Names are fictional.
 */
const B = { w: 190, h: 80 }
export const sapEventMesh: Scene = {
  slug: 'sap-event-mesh',
  title: 'Events with SAP Event Mesh',
  summary: 'A business event fanning out from S/4HANA: a changed business partner raises a standard event, SAP Event Mesh publishes it to a topic, queues hold a copy for each subscriber, and each consumes at its own pace, even after an outage.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'user', kind: 'archimate:business-actor', label: 'Credit controller', x: 20, y: 40, ...B },
    { id: 's4', kind: 'archimate:application-component', label: 'S/4HANA', sublabel: 'BP 1000417 changed', x: 20, y: 250, ...B },
    { id: 'ev', kind: 'archimate:application-event', label: 'BusinessPartner.Changed', sublabel: 'CloudEvents · key only', x: 280, y: 250, w: 220, h: 80, hidden: true },
    { id: 'mesh', kind: 'archimate:system-software', label: 'SAP Event Mesh', sublabel: 'topic sap/s4/beh/…', x: 580, y: 250, w: 200, h: 80, hidden: true },
    { id: 'q1', kind: 'archimate:data-object', label: 'Queue: crm', x: 860, y: 90, w: 140, h: 60, hidden: true },
    { id: 'q2', kind: 'archimate:data-object', label: 'Queue: portal', x: 860, y: 260, w: 140, h: 60, hidden: true },
    { id: 'q3', kind: 'archimate:data-object', label: 'Queue: lake', x: 860, y: 430, w: 140, h: 60, hidden: true },
    { id: 'crm', kind: 'archimate:application-component', label: 'CRM', x: 1040, y: 80, w: 140, h: 80, hidden: true },
    { id: 'portal', kind: 'archimate:application-component', label: 'Customer portal', x: 1040, y: 250, w: 140, h: 80, hidden: true },
    { id: 'lake', kind: 'archimate:application-component', label: 'Data lake', x: 1040, y: 420, w: 140, h: 80, hidden: true },
  ],
  edges: [
    { id: 'u-s', from: 'user', to: 's4', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'new credit limit' },
    { id: 's-e', from: 's4', to: 'ev', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-m', from: 'ev', to: 'mesh', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'publish', hidden: true },
    { id: 'm-1', from: 'mesh', to: 'q1', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[820, 270], [820, 120]], hidden: true },
    { id: 'm-2', from: 'mesh', to: 'q2', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'm-3', from: 'mesh', to: 'q3', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[820, 310], [820, 460]], hidden: true },
    { id: '1-c', from: 'q1', to: 'crm', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: '2-p', from: 'q2', to: 'portal', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: '3-l', from: 'q3', to: 'lake', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'change', title: 'Something happens',
      caption: 'A credit controller raises Fabrikam’s credit limit in S/4HANA. Three other systems care: the CRM, the customer portal and the data lake.',
      actions: [{ do: 'packet', edge: 'u-s', label: 'change' }],
    },
    {
      id: 'event', title: 'A standard business event',
      caption: 'S/4HANA raises its standard BusinessPartner.Changed event. It is small, in CloudEvents format, and usually carries the key of what changed rather than the whole record.',
      actions: [{ do: 'show', target: ['ev', 's-e'] }, { do: 'packet', edge: 's-e' }],
    },
    {
      id: 'publish', title: 'Publish to a topic',
      caption: 'The event goes to SAP Event Mesh, or Advanced Event Mesh for high volumes and hybrid networks, on a topic named after the event. S/4HANA neither knows nor waits for its subscribers.',
      actions: [{ do: 'show', target: ['mesh', 'e-m'] }, { do: 'packet', edge: 'e-m', label: 'publish' }],
    },
    {
      id: 'fanout', title: 'Fan out to queues',
      caption: 'Each subscriber has its own queue subscribed to that topic, so the broker puts a copy of the event in each. Adding a fourth consumer later needs no change in S/4HANA.',
      actions: [{ do: 'show', target: ['q1', 'q2', 'q3', 'm-1', 'm-2', 'm-3'] }, { do: 'packet', edge: 'm-1' }, { do: 'packet', edge: 'm-2' }, { do: 'packet', edge: 'm-3' }],
    },
    {
      id: 'consume', title: 'Consume independently',
      caption: 'Each app reads its queue at its own pace. The portal updates the limit shown to Fabrikam. The CRM, needing more than the key, calls the Business Partner API for the full record.',
      actions: [{ do: 'show', target: ['crm', 'portal', 'lake', '1-c', '2-p', '3-l'] }, { do: 'packet', edge: '2-p' }, { do: 'packet', edge: '1-c', at: 300 }, { do: 'packet', edge: '3-l', at: 600 }],
    },
    {
      id: 'outage', title: 'A subscriber is down',
      caption: 'The data lake loader is down for maintenance. Its queue keeps the events. When it returns it works through the backlog in order and nothing is lost, while the others were never held up.',
      actions: [{ do: 'badge', target: 'lake', text: 'Down', tone: 'fail' }, { do: 'packet', edge: 'm-3', label: 'queued', count: 3, at: 300 }, { do: 'badge', target: 'q3', text: '3 waiting', tone: 'warn', at: 900 }],
    },
  ],
  transcript: 'Event-driven integration with SAP as documented by SAP: standard business events from SAP S/4HANA in CloudEvents format, SAP Event Mesh and SAP Integration Suite, advanced event mesh, topics and queue subscriptions, and consumers calling APIs for full data. Explained in our own words. SAP and S/4HANA are trademarks of SAP SE; names are fictional.',
  related: { tools: ['integration-pattern-advisor', 'integration-retry-builder', 'mqtt-topic-designer'], articles: ['rest-graphql-grpc-events-integration-patterns', 'retry-backoff-jitter-guide'], walkthroughs: ['event-driven-pub-sub', 'sap-integration-options', 'kafka-partitions-consumer-groups'] },
}
