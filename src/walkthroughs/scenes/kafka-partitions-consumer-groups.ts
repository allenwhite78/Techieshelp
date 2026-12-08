import type { Action, Scene } from '../types'

/**
 * No. 133 (handoff part 2 §3.9): Apache Kafka topics, partitions, keys, consumer groups and offsets: how messages
 * are spread, how ordering is kept per key, how a group shares the work, and what a rebalance does. ArchiMate:
 * applications are Application Components, partitions Data Objects. Names are fictional.
 */
const P = { x: 370, w: 360, h: 90 }
const C = { x: 860, w: 290, h: 64 }
export const kafkaPartitionsConsumerGroups: Scene = {
  slug: 'kafka-partitions-consumer-groups',
  title: 'Kafka partitions, consumer groups and offsets',
  summary: 'How Apache Kafka spreads a topic across partitions, keeps order per key, shares partitions between the consumers in a group, tracks progress with offsets, lets other groups read independently and rebalances when a consumer fails.',
  category: 'data-integration',
  notation: 'archimate',
  canvas: { w: 1200, h: 640 },
  groups: [
    { id: 'g-topic', kind: 'zone', label: 'Topic: orders', x: 340, y: 40, w: 420, h: 450 },
    { id: 'g-a', kind: 'zone', label: 'Consumer group: billing', x: 830, y: 40, w: 350, h: 260, hidden: true },
    { id: 'g-b', kind: 'zone', label: 'Consumer group: analytics', x: 830, y: 330, w: 350, h: 160, hidden: true },
  ],
  nodes: [
    { id: 'prod', kind: 'archimate:application-component', label: 'Order service (producer)', x: 20, y: 230, w: 260, h: 80 },
    { id: 'p0', kind: 'archimate:data-object', label: 'Partition 0', sublabel: 'offsets 0 … 1,204', x: P.x, y: 90, w: P.w, h: P.h },
    { id: 'p1', kind: 'archimate:data-object', label: 'Partition 1', sublabel: 'offsets 0 … 1,187', x: P.x, y: 230, w: P.w, h: P.h },
    { id: 'p2', kind: 'archimate:data-object', label: 'Partition 2', sublabel: 'offsets 0 … 1,213', x: P.x, y: 370, w: P.w, h: P.h },
    { id: 'c1', kind: 'archimate:application-component', label: 'Billing consumer 1', x: C.x, y: 100, w: C.w, h: C.h, hidden: true },
    { id: 'c2', kind: 'archimate:application-component', label: 'Billing consumer 2', x: C.x, y: 210, w: C.w, h: C.h, hidden: true },
    { id: 'c3', kind: 'archimate:application-component', label: 'Analytics consumer', x: C.x, y: 380, w: C.w, h: C.h, hidden: true },
  ],
  edges: [
    { id: 'w0', from: 'prod', to: 'p0', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [-20, 0] },
    { id: 'w1', from: 'prod', to: 'p1', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'w2', from: 'prod', to: 'p2', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [20, 0] },
    { id: 'r0a', from: 'p0', to: 'c1', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [0, -12], hidden: true },
    { id: 'r1a', from: 'p1', to: 'c1', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [-20, 12], hidden: true },
    { id: 'r2a', from: 'p2', to: 'c2', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [-20, 0], hidden: true },
    { id: 'r1b', from: 'p1', to: 'c2', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [20, 0], hidden: true },
    { id: 'r0b', from: 'p0', to: 'c3', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [-30, -16], hidden: true },
    { id: 'r1b2', from: 'p1', to: 'c3', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [30, 0], hidden: true },
    { id: 'r2b', from: 'p2', to: 'c3', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [0, 16], hidden: true },
  ],
  steps: [
    {
      id: 'topic', title: 'A topic is split into partitions',
      caption: 'Kafka stores messages in topics. Each topic is split into partitions: ordered, append-only logs. Every message gets the next offset number in its partition and stays there for the retention period, whether read or not.',
      actions: [{ do: 'highlight', target: ['p0', 'p1', 'p2'] }],
    },
    {
      id: 'keys', title: 'The key decides the partition',
      caption: 'The producer sends each order with a key, here the customer ID. By default Kafka hashes the key to choose a partition, so every message for one customer lands in the same partition, in the order sent.',
      actions: [
        { do: 'packet', edge: 'w1', label: 'cust-17 #1' }, { do: 'packet', edge: 'w1', label: 'cust-17 #2', at: 700 },
        { do: 'packet', edge: 'w0', label: 'cust-42', colour: 'violet', at: 300 }, { do: 'packet', edge: 'w2', label: 'cust-08', colour: 'amber', at: 1000 },
      ],
    },
    {
      id: 'order', title: 'Order is per partition',
      caption: 'Kafka only guarantees order within a partition, not across the whole topic. That is why the key matters: choose one that groups messages which must stay in order, such as all events for one order or customer.',
      actions: [{ do: 'highlight', target: 'p1', colour: 'lime', pulse: true }, { do: 'badge', target: 'p1', text: 'cust-17 in order', tone: 'ok' }],
    },
    {
      id: 'group', title: 'A consumer group shares the work',
      caption: 'Consumers that work together join a consumer group. Kafka assigns each partition to exactly one consumer in the group: here billing consumer 1 reads partitions 0 and 1, and consumer 2 reads partition 2.',
      actions: [{ do: 'show', target: ['g-a', 'c1', 'c2'] }, { do: 'draw', edge: 'r0a', at: 400 }, { do: 'draw', edge: 'r1a', at: 500 }, { do: 'draw', edge: 'r2a', at: 600 }],
    },
    {
      id: 'offsets', title: 'Offsets record progress',
      caption: 'As it processes messages, each consumer commits the offset it has reached for each partition. If it restarts, it carries on from the committed offset. Commit after processing, or a crash can skip messages.',
      actions: [{ do: 'packet', edge: 'r1a', label: 'offset 1,187' }, { do: 'badge', target: 'c1', text: 'Committed: P1 @ 1,187', tone: 'ok', at: 1300 }],
    },
    {
      id: 'second', title: 'Another group reads independently',
      caption: 'A second group, analytics, reads the same topic with its own offsets. Neither group affects the other, and messages aren’t removed when read. That is how one stream of events feeds many systems.',
      actions: [
        { do: 'show', target: ['g-b', 'c3'] },
        ...(['r0b', 'r1b2', 'r2b'] as const).map((edge, i): Action => ({ do: 'draw', edge, at: 400 + i * 150 })),
        { do: 'packet', edge: 'r2b', label: 'replay from 0', colour: 'violet', at: 1200 },
      ],
    },
    {
      id: 'rebalance', title: 'A consumer fails: rebalance',
      caption: 'If billing consumer 1 stops sending heartbeats, the group rebalances and its partitions move to consumer 2, which resumes from the committed offsets. Processing pauses briefly while that happens.',
      actions: [
        { do: 'highlight', target: 'c1', colour: 'rose', pulse: true }, { do: 'badge', target: 'c1', text: 'Stopped', tone: 'fail' },
        { do: 'hide', target: ['r0a', 'r1a'], at: 600 }, { do: 'draw', edge: 'r1b', at: 900 }, { do: 'packet', edge: 'r1b', label: 'from 1,187', at: 1400 },
      ],
    },
    {
      id: 'scale', title: 'Partitions set the parallelism',
      caption: 'A group can have at most one active consumer per partition, so three partitions allow three consumers in a group; a fourth would sit idle. Choose the partition count for the parallelism you will need.',
      actions: [{ do: 'highlight', target: ['p0', 'p1', 'p2'], colour: 'amber' }],
    },
  ],
  transcript: 'Topics, partitions, keys, consumer groups, offsets and rebalancing as described in the Apache Kafka documentation, explained in our own words. Apache Kafka is a trademark of the Apache Software Foundation. The services, keys and offsets are fictional.',
  related: { tools: ['integration-pattern-advisor'], walkthroughs: ['event-driven-pub-sub', 'change-data-capture', 'saga-pattern'] },
}
