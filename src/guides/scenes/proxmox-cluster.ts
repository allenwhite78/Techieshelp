import type { Scene } from '../../walkthroughs/types'

/** VMware exit guide V2: three Proxmox VE nodes on a dedicated corosync network, each with one vote; a QDevice gives two-node clusters a third vote. Network notation. */
export const proxmoxClusterScene: Scene = {
  slug: 'guide-proxmox-cluster',
  title: 'A three-node Proxmox VE cluster',
  summary: 'Three Proxmox VE nodes share one configuration over a dedicated, low-latency corosync network. Each node has one vote and the cluster needs a majority to stay writable, so it carries on when one node fails. A two-node cluster uses an external QDevice as the third vote.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'node1', kind: 'net:server', label: 'Node 1', sublabel: 'created the cluster', x: 40, y: 60, w: 260, h: 104 },
    { id: 'node2', kind: 'net:server', label: 'Node 2', sublabel: 'joined empty', x: 445, y: 60, w: 260, h: 104 },
    { id: 'node3', kind: 'net:server', label: 'Node 3', sublabel: 'joined empty', x: 850, y: 60, w: 260, h: 104 },
    { id: 'qdevice', kind: 'net:server', label: 'QDevice', sublabel: 'two-node clusters only · TCP 5403', x: 430, y: 360, w: 290, h: 104 },
  ],
  edges: [
    { id: 'c12', from: 'node1', to: 'node2', kind: 'net:link', route: 'straight', text: 'corosync' },
    { id: 'c23', from: 'node2', to: 'node3', kind: 'net:link', route: 'straight', text: 'corosync' },
    { id: 'q', from: 'qdevice', to: 'node2', kind: 'net:link', route: 'straight', text: 'vote' },
  ],
  steps: [
    { id: 'join', title: 'One cluster', caption: 'Nodes join over the cluster network and share one configuration.', actions: [{ do: 'packet', edge: 'c12', label: 'join' }, { do: 'packet', edge: 'c23', label: 'join', at: 400 }] },
    { id: 'quorum', title: 'Quorum', caption: 'A majority of votes keeps the cluster writable when a node fails.', actions: [{ do: 'badge', target: 'node2', text: 'quorate', tone: 'ok', sticky: true }] },
    { id: 'qdevice', title: 'Two nodes?', caption: 'A QDevice on a small external server adds the tie-breaking vote.', actions: [{ do: 'packet', edge: 'q', label: 'vote', colour: 'lime' }] },
  ],
  related: { walkthroughs: ['dr-failover-failback'] },
}
