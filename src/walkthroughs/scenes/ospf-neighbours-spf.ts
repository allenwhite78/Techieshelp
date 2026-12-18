import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * OSPFv2 (RFC 2328). Hellos to 224.0.0.5 every 10 seconds on broadcast networks, dead interval 40 seconds
 * (4 × hello); area ID, subnet mask, hello/dead timers, authentication and stub flags must match. Neighbour
 * states (section 10.1): Down → Init → 2-Way → ExStart (master/slave by router ID) → Exchange (Database
 * Description packets) → Loading (Link State Requests and Updates) → Full. On broadcast segments a DR and BDR
 * are elected and other routers stay 2-Way with each other. Each router then runs Dijkstra's shortest path first
 * over the link-state database; interface cost defaults to reference bandwidth (100 Mb/s) ÷ interface bandwidth.
 * Addresses from RFC 1918.
 */
export const ospfNeighboursSpf: Scene = {
  slug: 'ospf-neighbours-spf',
  title: 'OSPF neighbours and route calculation',
  summary: 'How two OSPF routers become neighbours, step through ExStart, Exchange and Loading to a full adjacency, synchronise their link-state databases and calculate routes with shortest path first.',
  category: 'networking',
  notation: 'sequence',
  canvas: { w: 1200, h: 620 },
  nodes: lifelines([{ id: 'r1', label: 'R1 (router ID 1.1.1.1)' }, { id: 'r2', label: 'R2 (router ID 2.2.2.2)' }], 1200, { w: 260 }),
  edges: messages([
    ['hello1', 'r1', 'r2', 'Hello: area 0, hello 10, dead 40'],
    ['hello2', 'r2', 'r1', 'Hello: …neighbours seen: 1.1.1.1', true],
    ['dbd-ex', 'r2', 'r1', 'DBD (ExStart): I’m master, 2.2.2.2', true],
    ['dbd1', 'r1', 'r2', 'DBD: my LSA headers'],
    ['dbd2', 'r2', 'r1', 'DBD: my LSA headers', true],
    ['lsr', 'r1', 'r2', 'LSR: send me LSAs I lack'],
    ['lsu', 'r2', 'r1', 'LSU: the full LSAs', true],
    ['ack', 'r1', 'r2', 'LSAck'],
  ], { y0: 130, step: 54 }),
  steps: [
    {
      id: 'hello', title: 'Hellos: is anyone there?',
      caption: 'R1 sends a Hello every 10 seconds to 224.0.0.5 on its 10.0.12.0/30 link. It carries the area, subnet mask, timers and the neighbours R1 has heard. R2 records R1 and moves it to Init.',
      actions: [{ do: 'draw', edge: 'hello1' }, { do: 'packet', edge: 'hello1', label: 'Hello' }, { do: 'badge', target: 'r2', text: 'R1: Init', tone: 'warn' }],
    },
    {
      id: 'two-way', title: '2-Way: each sees itself in the other’s Hello',
      caption: 'R2’s Hello lists R1 as a neighbour it has seen. When each router finds itself in the other’s Hello, they’re 2-Way. The area, mask, timers and authentication must match, or they never get this far.',
      actions: [{ do: 'draw', edge: 'hello2' }, { do: 'packet', edge: 'hello2', label: 'Hello', colour: 'lime' }, { do: 'badge', target: 'r1', text: 'R2: 2-Way', tone: 'ok' }],
    },
    {
      id: 'exstart', title: 'ExStart: who leads the exchange',
      caption: 'Neighbours that will become adjacent pick a master for the database exchange: the higher router ID, here R2. The master sets the sequence numbers for the Database Description packets that follow.',
      actions: [{ do: 'draw', edge: 'dbd-ex' }, { do: 'packet', edge: 'dbd-ex', label: 'DBD', colour: 'violet' }, { do: 'badge', target: 'r2', text: 'master', tone: 'ok' }],
    },
    {
      id: 'exchange', title: 'Exchange: comparing contents pages',
      caption: 'Each router sends Database Description packets listing the headers of every LSA in its link-state database, like a table of contents. Each compares the list with what it holds and notes anything newer or missing.',
      actions: [{ do: 'draw', edge: 'dbd1' }, { do: 'packet', edge: 'dbd1', label: 'headers' }, { do: 'draw', edge: 'dbd2', at: 1000 }, { do: 'packet', edge: 'dbd2', label: 'headers', colour: 'violet', at: 1000 }],
    },
    {
      id: 'loading', title: 'Loading: fetch what’s missing',
      caption: 'R1 sends a Link State Request for the LSAs it lacks, and R2 answers with Link State Updates carrying them in full. Every update is acknowledged, so nothing is silently lost.',
      actions: [{ do: 'draw', edge: 'lsr' }, { do: 'packet', edge: 'lsr', label: 'LSR' }, { do: 'draw', edge: 'lsu', at: 1000 }, { do: 'packet', edge: 'lsu', label: 'LSU', colour: 'lime', at: 1000 }, { do: 'draw', edge: 'ack', at: 2000 }, { do: 'packet', edge: 'ack', label: 'LSAck', at: 2000 }],
    },
    {
      id: 'full', title: 'Full: identical maps',
      caption: 'Once both databases match, the neighbours are Full. Every router in the area now holds the same map of routers, links and costs. On a shared Ethernet segment, routers go Full only with the DR and BDR and stay 2-Way with each other.',
      actions: [{ do: 'badge', target: 'r1', text: 'Full', tone: 'ok', sticky: true }, { do: 'badge', target: 'r2', text: 'Full', tone: 'ok', sticky: true }],
    },
    {
      id: 'spf', title: 'SPF: each router works out its own routes',
      caption: 'Each router runs Dijkstra’s shortest path first over the shared map, with itself as the root, and installs the lowest-cost path to every network. By default cost is 100 Mb/s divided by the link speed, so raise the reference bandwidth on fast networks.',
      actions: [{ do: 'highlight', target: ['r1', 'r2'], colour: 'lime' }],
    },
    {
      id: 'troubleshoot', title: 'When neighbours won’t come up',
      caption: 'Stuck in Init: Hellos only arrive one way (an ACL or multicast problem). Stuck in ExStart or Exchange: usually an MTU mismatch. Never seen: wrong area, mask, timers or authentication. Use show ip ospf neighbor to see the state.',
      actions: [{ do: 'highlight', target: ['dbd-ex', 'hello1'], colour: 'amber' }],
    },
  ],
  related: { tools: ['route-summarisation-calculator', 'cidr-subnet-planner'], walkthroughs: ['bgp-route-propagation', 'arp-mac-learning'] },
}
