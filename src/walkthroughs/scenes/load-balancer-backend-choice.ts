import type { Scene } from '../types'

/**
 * A load balancer in front of a backend pool: health probes, round robin and least connections, cookie
 * affinity, L4 (connection, 5-tuple hash) vs L7 (terminates TLS, routes by host/path/header), and
 * connection draining (deregistration delay). Private addressing from RFC 1918; VIP from RFC 5737.
 */
export const loadBalancerBackendChoice: Scene = {
  slug: 'load-balancer-backend-choice',
  title: 'How a load balancer chooses a backend',
  summary: 'How a load balancer spreads requests across servers: health probes, balancing algorithms, sticky sessions, layer 4 vs layer 7, and draining a server for maintenance.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1200, h: 640 },
  groups: [{ id: 'pool', kind: 'zone', label: 'Backend pool', x: 840, y: 20, w: 340, h: 600 }],
  nodes: [
    { id: 'c1', kind: 'net:client', label: 'Client 1', x: 40, y: 90, w: 140, h: 104 },
    { id: 'c2', kind: 'net:client', label: 'Client 2', x: 40, y: 268, w: 140, h: 104 },
    { id: 'c3', kind: 'net:client', label: 'Client 3', x: 40, y: 446, w: 140, h: 104 },
    { id: 'lb', kind: 'net:load-balancer', label: 'Load balancer', sublabel: 'VIP 203.0.113.20', x: 430, y: 268, w: 190, h: 104 },
    { id: 'b1', kind: 'net:server', label: 'web01', sublabel: '10.0.1.11', x: 920, y: 70, w: 170, h: 104 },
    { id: 'b2', kind: 'net:server', label: 'web02', sublabel: '10.0.1.12', x: 920, y: 268, w: 170, h: 104 },
    { id: 'b3', kind: 'net:server', label: 'web03', sublabel: '10.0.1.13', x: 920, y: 466, w: 170, h: 104 },
  ],
  edges: [
    { id: 'c1-lb', from: 'c1', to: 'lb', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [0, -24], route: [[300, 142], [300, 296]] },
    { id: 'c2-lb', from: 'c2', to: 'lb', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'c3-lb', from: 'c3', to: 'lb', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [0, 24], route: [[300, 498], [300, 344]] },
    { id: 'lb-b1', from: 'lb', to: 'b1', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [-24, 0], route: [[740, 296], [740, 122]] },
    { id: 'lb-b2', from: 'lb', to: 'b2', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'lb-b3', from: 'lb', to: 'b3', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [24, 0], route: [[740, 344], [740, 518]] },
  ],
  steps: [
    {
      id: 'vip', title: 'One address, many servers',
      caption: 'Clients connect to one virtual IP on the load balancer. Behind it, three identical web servers form a pool. The load balancer decides which one handles each connection or request, and clients never know.',
      actions: [{ do: 'highlight', target: ['lb', 'b1', 'b2', 'b3'] }],
    },
    {
      id: 'probes', title: 'Health probes',
      caption: 'Every few seconds the load balancer probes each server, for example with GET /health expecting a 200. web03 fails several probes in a row, so it’s marked unhealthy and taken out of rotation.',
      actions: [
        { do: 'packet', edge: 'lb-b1', label: 'probe' }, { do: 'packet', edge: 'lb-b2', label: 'probe', at: 100 }, { do: 'packet', edge: 'lb-b3', label: 'probe', at: 200 },
        { do: 'badge', target: 'b1', text: '200 OK', tone: 'ok', at: 1500 }, { do: 'badge', target: 'b2', text: '200 OK', tone: 'ok', at: 1500 },
        { do: 'badge', target: 'b3', text: 'Unhealthy', tone: 'fail', sticky: true, at: 1600 }, { do: 'dim', except: ['c1', 'c2', 'c3', 'lb', 'b1', 'b2'], at: 1800 },
      ],
    },
    {
      id: 'round-robin', title: 'Round robin',
      caption: 'With round robin, new connections take turns among the healthy servers: Client 1 goes to web01, Client 2 to web02. Simple and fair when every request costs about the same.',
      actions: [
        { do: 'packet', edge: 'c1-lb', label: 'request' }, { do: 'packet', edge: 'lb-b1', label: 'request', colour: 'lime', at: 1100 },
        { do: 'packet', edge: 'c2-lb', label: 'request', at: 1200 }, { do: 'packet', edge: 'lb-b2', label: 'request', colour: 'lime', at: 2300 },
      ],
    },
    {
      id: 'least-conn', title: 'Least connections',
      caption: 'When requests vary, such as a slow report next to a quick page, least connections works better: the next request goes to whichever healthy server is busy with the fewest. web01 is free, so Client 3 goes there.',
      actions: [
        { do: 'badge', target: 'b1', text: '2 active', tone: 'ok' }, { do: 'badge', target: 'b2', text: '9 active', tone: 'warn' },
        { do: 'packet', edge: 'c3-lb', label: 'request', at: 600 }, { do: 'packet', edge: 'lb-b1', label: 'request', colour: 'lime', at: 1700 },
      ],
    },
    {
      id: 'sticky', title: 'Sticky sessions',
      caption: 'If an app keeps session state in one server’s memory, the load balancer can set an affinity cookie so Client 2 always returns to web02. It works, but it unbalances the pool. Storing sessions in a shared cache is better.',
      actions: [{ do: 'packet', edge: 'c2-lb', label: 'cookie: web02', colour: 'amber' }, { do: 'packet', edge: 'lb-b2', label: 'request', colour: 'amber', at: 1100 }],
    },
    {
      id: 'layers', title: 'Layer 4 vs layer 7',
      caption: 'A layer 4 balancer picks a server per TCP or UDP connection from addresses and ports and never reads the data. A layer 7 balancer ends TLS, reads the HTTP request and can route by host name, path or header, such as /api to a separate pool.',
      actions: [{ do: 'highlight', target: 'lb', pulse: true }, { do: 'badge', target: 'lb', text: 'L4: connection · L7: request', tone: 'ok' }],
    },
    {
      id: 'recover', title: 'A server recovers',
      caption: 'Once web03 passes enough probes in a row it goes back into rotation automatically. Thresholds for marking a server down and up stop one slow response from flapping it in and out.',
      actions: [{ do: 'packet', edge: 'lb-b3', label: 'probe' }, { do: 'badge', target: 'b3', text: 'Healthy', tone: 'ok', sticky: true, at: 1500 }],
    },
    {
      id: 'drain', title: 'Draining for maintenance',
      caption: 'To patch web01, take it out of the pool with draining. The load balancer sends it no new connections but lets existing ones finish, up to a timeout, so nobody’s request is cut off mid-flight.',
      actions: [
        { do: 'badge', target: 'b1', text: 'Draining', tone: 'warn', sticky: true },
        { do: 'packet', edge: 'c1-lb', label: 'new request', at: 400 }, { do: 'packet', edge: 'lb-b2', label: 'new request', colour: 'lime', at: 1500 },
      ],
    },
  ],
  related: { tools: ['cidr-subnet-planner'], articles: ['latency-and-tcp-throughput'], walkthroughs: ['autoscaling-under-load', 'blue-green-vs-canary', 'cdn-cache-hit-miss'] },
}
