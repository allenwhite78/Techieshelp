import type { Action, Edge, Node, Scene } from '../types'

/**
 * No. 147 (handoff part 2 §3.9): sharding with hash mod N (adding a server moves most keys) against consistent
 * hashing (servers and keys on a ring; a key belongs to the next server clockwise, so adding a server moves only the
 * keys in its arc), then virtual nodes. Positions on the ring stand for hash values. ArchiMate elements; fictional.
 */
const CX = 600, CY = 320
/** A point on the ring; servers sit on the outer ellipse, keys on the inner one. */
const at = (deg: number, w: number, h: number, inner = false) => {
  const a = (deg * Math.PI) / 180
  const [rx, ry] = inner ? [300, 160] : [470, 250]
  return { x: Math.round(CX + rx * Math.sin(a) - w / 2), y: Math.round(CY - ry * Math.cos(a) - h / 2) }
}
const SERVERS: [string, number, boolean][] = [['A', 30, false], ['B', 150, false], ['C', 260, false], ['D', 315, true]]
const KEYS: [string, number, string, string, string][] = [
  // id, angle (hash), owner on the ring, mod 3 owner, mod 4 owner
  ['k1', 10, 'A', 'B', 'C'], ['k2', 80, 'B', 'C', 'A'], ['k3', 120, 'B', 'A', 'A'],
  ['k4', 200, 'C', 'C', 'A'], ['k5', 290, 'A', 'C', 'C'], ['k6', 345, 'A', 'A', 'B'],
]
const VIRT: [string, number][] = [['A', 100], ['B', 210], ['C', 285]]
const nodes: Node[] = [
  ...SERVERS.map(([s, deg, hidden]): Node => ({ id: s, kind: 'archimate:node', label: `Server ${s}`, ...at(deg, 150, 60), w: 150, h: 60, hidden })),
  ...KEYS.map(([k, deg]): Node => ({ id: k, kind: 'archimate:data-object', label: `key ${k.slice(1)}`, ...at(deg, 96, 40, true), w: 96, h: 40 })),
  ...VIRT.map(([s, deg], i): Node => ({ id: `v${i}`, kind: 'archimate:node', label: `${s} (virtual)`, ...at(deg, 120, 44), w: 120, h: 44, hidden: true })),
  { id: 'note', kind: 'archimate:assessment', label: 'Each key belongs to the next server clockwise', x: 460, y: 296, w: 280, h: 50, hidden: true },
]
const edges: Edge[] = [
  ...KEYS.map(([k, , owner]): Edge => ({ id: `${k}-${owner}`, from: k, to: owner, kind: 'archimate:association', route: 'straight', hidden: true })),
  { id: 'k5-D', from: 'k5', to: 'D', kind: 'archimate:association', route: 'straight', hidden: true },
]
const badges = (col: 3 | 4, sticky: boolean): Action[] => KEYS.map(([k, , , m3, m4], i): Action => ({
  do: 'badge', target: k, text: col === 3 ? `mod 3 → ${m3}` : m3 === m4 ? `stays ${m4}` : `moves → ${m4}`, tone: col === 3 || m3 === m4 ? 'ok' : 'warn', sticky, at: i * 200,
}))

export const shardingConsistentHashing: Scene = {
  slug: 'sharding-consistent-hashing',
  title: 'Sharding and consistent hashing',
  summary: 'How data is spread across servers by hashing keys, why simple hash mod N reshuffles most keys when a server is added, and how consistent hashing with a ring and virtual nodes moves only a small share.',
  category: 'data-integration',
  notation: 'archimate',
  canvas: { w: 1200, h: 640 },
  nodes,
  edges,
  steps: [
    {
      id: 'shard', title: 'Too much for one server',
      caption: 'When one database server can’t hold the data or handle the traffic, split the data into shards across several servers. Each record goes to one shard, chosen from its key, such as a customer ID.',
      actions: [{ do: 'highlight', target: ['A', 'B', 'C'] }],
    },
    {
      id: 'mod', title: 'The simple way: hash mod N',
      caption: 'Hash the key to a number and take the remainder when dividing by the number of servers. With three servers, each key lands on A, B or C. It spreads keys evenly and is easy to compute.',
      actions: badges(3, false),
    },
    {
      id: 'add-mod', title: 'Add a server, move almost everything',
      caption: 'Add a fourth server and the divisor changes from 3 to 4, so most keys get a different remainder. Here four of the six keys move. On a real system that means copying most of the data at once.',
      actions: badges(4, false),
    },
    {
      id: 'ring', title: 'Consistent hashing: a ring',
      caption: 'Consistent hashing puts both servers and keys on a ring of hash values. Each key belongs to the first server found going clockwise from its position. Servers own the arc of the ring before them.',
      actions: [{ do: 'show', target: 'note' }, ...KEYS.map(([k, , owner], i): Action => ({ do: 'draw', edge: `${k}-${owner}`, at: 300 + i * 200 }))],
    },
    {
      id: 'add-ring', title: 'Add a server, move only its arc',
      caption: 'Add server D and it takes over only the keys between C and itself: here just key 5. Every other key keeps its server. On average, adding one of N servers moves about 1/N of the keys.',
      actions: [
        { do: 'show', target: 'D' }, { do: 'highlight', target: 'D', colour: 'lime', pulse: true, at: 300 },
        { do: 'hide', target: 'k5-A', at: 900 }, { do: 'draw', edge: 'k5-D', at: 1000 }, { do: 'badge', target: 'k5', text: 'moves → D', tone: 'warn', at: 1200 },
      ],
    },
    {
      id: 'remove', title: 'Lose a server, share its load',
      caption: 'If a server leaves, only its keys move, to the next server clockwise. Systems usually also keep replicas on the next few servers round the ring, so nothing is lost when one fails.',
      actions: [{ do: 'highlight', target: 'B', colour: 'rose', pulse: true }, { do: 'highlight', target: ['k2', 'k3'], colour: 'amber', at: 600 }],
    },
    {
      id: 'virtual', title: 'Virtual nodes even it out',
      caption: 'With few servers the arcs are uneven, so one server gets more keys. Placing each server at many points on the ring, as virtual nodes, evens the load and spreads a failed server’s keys across all the others.',
      actions: [{ do: 'show', target: ['v0', 'v1', 'v2'] }, { do: 'highlight', target: ['v0', 'v1', 'v2'], colour: 'violet', at: 300 }],
    },
  ],
  transcript: 'Hash-based sharding, consistent hashing (introduced by Karger and colleagues in 1997), rings and virtual nodes, as used in systems such as Apache Cassandra and Amazon’s Dynamo design, explained in our own words. Positions stand for hash values; the keys and servers are illustrative.',
  related: { tools: ['database-storage-selector'], walkthroughs: ['cap-theorem-partition', 'database-replication-failover', 'kafka-partitions-consumer-groups'] },
}
