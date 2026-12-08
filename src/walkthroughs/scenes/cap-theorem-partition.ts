import type { Scene } from '../types'

/**
 * No. 149 (handoff part 2 §3.9): the CAP theorem shown when it actually applies, during a network partition: a
 * replicated database in two sites loses the link, and must either refuse some requests to stay consistent (CP) or
 * keep answering and reconcile later (AP). Then PACELC for normal running. ArchiMate Nodes and Flows; fictional.
 */
export const capTheoremPartition: Scene = {
  slug: 'cap-theorem-partition',
  title: 'The CAP theorem during a network partition',
  summary: 'What the CAP theorem really says, shown on a database replicated across two sites: when the network between them breaks, it must choose between staying consistent and staying available, and what each choice looks like.',
  category: 'data-integration',
  notation: 'archimate',
  canvas: { w: 1200, h: 560 },
  groups: [
    { id: 'g-l', kind: 'zone', label: 'London', x: 20, y: 30, w: 480, h: 500 },
    { id: 'g-d', kind: 'zone', label: 'Dublin', x: 700, y: 30, w: 480, h: 500 },
  ],
  nodes: [
    { id: 'ul', kind: 'archimate:business-actor', label: 'Users in London', x: 140, y: 90, w: 240, h: 70 },
    { id: 'ud', kind: 'archimate:business-actor', label: 'Users in Dublin', x: 820, y: 90, w: 240, h: 70 },
    { id: 'nl', kind: 'archimate:node', label: 'Replica London', sublabel: 'seats left: 1', x: 140, y: 300, w: 240, h: 90 },
    { id: 'nd', kind: 'archimate:node', label: 'Replica Dublin', sublabel: 'seats left: 1', x: 820, y: 300, w: 240, h: 90 },
  ],
  edges: [
    { id: 'link', from: 'nl', to: 'nd', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'replication' },
    { id: 'ql', from: 'ul', to: 'nl', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'qd', from: 'ud', to: 'nd', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight' },
  ],
  steps: [
    {
      id: 'normal', title: 'Two copies, kept in step',
      caption: 'A booking system keeps a copy of its data in London and in Dublin, so each city’s users get fast answers and the system survives losing a site. Changes replicate between them. One seat is left on a flight.',
      actions: [{ do: 'packet', edge: 'link', label: 'changes' }, { do: 'packet', edge: 'link', label: 'changes', reverse: true, at: 900 }],
    },
    {
      id: 'cap', title: 'What CAP says',
      caption: 'The CAP theorem says a distributed system can’t guarantee all three of consistency (every read sees the latest write), availability (every request gets an answer) and partition tolerance at once. In practice, partitions happen.',
      actions: [{ do: 'highlight', target: ['nl', 'nd'], colour: 'violet' }],
    },
    {
      id: 'partition', title: 'The link breaks',
      caption: 'The network between the sites fails. Both replicas are running and their users can reach them, but they can’t reach each other. Now a user in each city tries to book the last seat.',
      actions: [
        { do: 'hide', target: 'link' }, { do: 'badge', target: 'nl', text: 'Can’t reach Dublin', tone: 'fail', at: 300 },
        { do: 'packet', edge: 'ql', label: 'book last seat', at: 900 }, { do: 'packet', edge: 'qd', label: 'book last seat', at: 900 },
      ],
    },
    {
      id: 'cp', title: 'Choice 1: stay consistent (CP)',
      caption: 'A consistent system refuses writes it can’t coordinate. Only the side holding the majority or the leader, say London, takes bookings; Dublin returns an error until the link is back. No seat is sold twice, but Dublin users are turned away.',
      actions: [{ do: 'badge', target: 'nl', text: 'Booked', tone: 'ok' }, { do: 'badge', target: 'nd', text: 'Error: try later', tone: 'fail', at: 400 }, { do: 'highlight', target: 'nd', colour: 'rose', at: 400 }],
    },
    {
      id: 'ap', title: 'Choice 2: stay available (AP)',
      caption: 'An available system lets both sides keep answering. Both users are told they have the seat. When the link returns, the replicas find the conflict and must reconcile it, for example by rebooking one passenger.',
      actions: [{ do: 'badge', target: 'nl', text: 'Booked', tone: 'ok' }, { do: 'badge', target: 'nd', text: 'Booked', tone: 'ok', at: 300 }, { do: 'highlight', target: ['nl', 'nd'], colour: 'amber', at: 600 }],
    },
    {
      id: 'heal', title: 'After the partition',
      caption: 'When the network heals, replication catches up. A CP system just resumes. An AP system merges the divergent changes with rules such as last writer wins, version vectors or application logic, and may need to tell someone.',
      actions: [{ do: 'show', target: 'link' }, { do: 'packet', edge: 'link', label: 'catch up' }, { do: 'packet', edge: 'link', label: 'conflict!', colour: 'rose', reverse: true, at: 900 }],
    },
    {
      id: 'pacelc', title: 'And when nothing is broken',
      caption: 'CAP only describes partitions. PACELC adds the everyday trade-off: else, when the network is fine, choose between latency and consistency, because waiting for the other site to confirm every write makes each one slower.',
      actions: [{ do: 'packet', edge: 'link', label: 'wait for confirm?', colour: 'violet' }],
    },
    {
      id: 'choose', title: 'Choose per operation',
      caption: 'Many systems choose differently for different data: seat bookings and payments favour consistency, while likes, carts and recommendations favour availability. Ask what is worse for each: an error, or a conflict to fix later.',
      actions: [{ do: 'highlight', target: ['g-l', 'g-d'], colour: 'cyan' }],
    },
  ],
  transcript: 'The CAP theorem (Eric Brewer’s conjecture, proved by Gilbert and Lynch in 2002) and Daniel Abadi’s PACELC extension, explained in our own words. The booking system is fictional.',
  related: { tools: ['database-storage-selector'], walkthroughs: ['database-replication-failover', 'sharding-consistent-hashing', 'dr-failover-failback'] },
}
