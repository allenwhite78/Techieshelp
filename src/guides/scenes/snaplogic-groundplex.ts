import type { Scene } from '../../walkthroughs/types'

/** G8 SnapLogic Groundplex: two Linux nodes connect out to the SnapLogic control plane and reach systems inside the network. Generic notation. */
export const snaplogicGroundplexScene: Scene = {
  slug: 'guide-snaplogic-groundplex',
  title: 'SnapLogic Groundplex on two Linux nodes',
  summary: 'Two Linux nodes run as one Groundplex under the snapuser account. They connect outbound to the SnapLogic control plane on TCP 443, talk to each other on 8081 and 8090, and run pipelines against systems inside your network.',
  category: 'data-integration',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'apps', kind: 'net:database', label: 'Internal systems', sublabel: 'databases, files, APIs', x: 40, y: 200, w: 260, h: 104 },
    { id: 'node1', kind: 'net:server', label: '{{node1}}', sublabel: 'JCC node · snapuser', x: 440, y: 90, w: 270, h: 104 },
    { id: 'node2', kind: 'net:server', label: '{{node2}}', sublabel: 'JCC node · snapuser', x: 440, y: 310, w: 270, h: 104 },
    { id: 'cp', kind: 'net:cloud', label: 'SnapLogic control plane', sublabel: '{{snaplex}}', x: 860, y: 200, w: 260, h: 104 },
  ],
  edges: [
    { id: 'p1', from: 'node1', to: 'apps', kind: 'net:flow', route: 'straight', text: 'pipelines' },
    { id: 'p2', from: 'node2', to: 'apps', kind: 'net:flow', route: 'straight' },
    { id: 'o1', from: 'node1', to: 'cp', kind: 'net:flow', route: 'straight', text: 'outbound 443' },
    { id: 'o2', from: 'node2', to: 'cp', kind: 'net:flow', route: 'straight' },
    { id: 'peer', from: 'node1', to: 'node2', kind: 'net:link', route: 'straight', text: '8081 · 8090' },
  ],
  steps: [
    { id: 'out', title: 'Outbound only', caption: 'Each node connects out to the control plane on TCP 443; nothing comes in from the internet.', actions: [{ do: 'packet', edge: 'o1', label: 'HTTPS' }, { do: 'packet', edge: 'o2', label: 'HTTPS', at: 300 }] },
    { id: 'peer', title: 'Nodes talk to each other', caption: 'Nodes in one Snaplex use 8081 and 8090 between them.', actions: [{ do: 'badge', target: 'node2', text: 'same size', tone: 'ok', sticky: true }] },
    { id: 'run', title: 'Pipelines run inside your network', caption: 'Pipelines reach internal systems from the nodes, under the snapuser service account.', actions: [{ do: 'packet', edge: 'p1', label: 'pipeline' }] },
  ],
  related: { walkthroughs: ['ipaas-integration-flow'] },
}
