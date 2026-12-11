import type { Scene } from '../../walkthroughs/types'

/** G2 Hyper-V cluster: two nodes, shared storage as a CSV, a file share witness, and a VM live-migrating between nodes. */
export const hypervClusterScene: Scene = {
  slug: 'guide-hyperv-cluster',
  title: 'Two-node Hyper-V cluster',
  summary: 'Two Hyper-V hosts form one failover cluster with a single name and address. They share a Cluster Shared Volume for VM storage, and a file share witness breaks ties. A clustered VM live-migrates from one node to the other with no downtime.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 560 },
  nodes: [
    { id: 'cluster', kind: 'net:cloud', label: '{{clusterName}}', sublabel: '{{clusterIp}}', x: 440, y: 30, w: 270, h: 104 },
    { id: 'witness', kind: 'net:database', label: 'File share witness', sublabel: 'tie-breaker', x: 860, y: 30, w: 250, h: 104 },
    { id: 'node1', kind: 'net:server', label: '{{node1}}', sublabel: 'Hyper-V node · runs {{vmName}}', x: 40, y: 230, w: 270, h: 104 },
    { id: 'node2', kind: 'net:server', label: '{{node2}}', sublabel: 'Hyper-V node', x: 840, y: 230, w: 270, h: 104 },
    { id: 'storage', kind: 'net:database', label: 'Cluster Shared Volume', sublabel: 'C:\\ClusterStorage', x: 440, y: 420, w: 270, h: 104 },
  ],
  edges: [
    { id: 'n1', from: 'cluster', to: 'node1', kind: 'net:link', route: 'straight' },
    { id: 'n2', from: 'cluster', to: 'node2', kind: 'net:link', route: 'straight' },
    { id: 'w', from: 'cluster', to: 'witness', kind: 'net:link', route: 'straight' },
    { id: 'live', from: 'node1', to: 'node2', kind: 'net:flow', route: 'straight', text: 'live migration' },
    { id: 's1', from: 'node1', to: 'storage', kind: 'net:link', route: 'straight' },
    { id: 's2', from: 'node2', to: 'storage', kind: 'net:link', route: 'straight' },
  ],
  steps: [
    { id: 'cluster', title: 'One cluster', caption: 'Both nodes pass validation and join one cluster with its own name and address.', actions: [{ do: 'badge', target: 'cluster', text: 'validated', tone: 'ok', sticky: true }] },
    { id: 'storage', title: 'Shared storage and a witness', caption: 'The shared disk becomes a Cluster Shared Volume, and the file share witness breaks ties if a node fails.', actions: [{ do: 'badge', target: 'witness', text: 'quorum', tone: 'ok', sticky: true }] },
    { id: 'live', title: 'Live migration', caption: 'The VM moves to the other node while it keeps running.', actions: [{ do: 'packet', edge: 'live', label: '{{vmName}}', colour: 'lime' }] },
  ],
  related: { walkthroughs: ['active-active-vs-passive'] },
}
