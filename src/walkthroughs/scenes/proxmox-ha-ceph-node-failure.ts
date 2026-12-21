import type { Scene } from '../types'

/**
 * Proxmox VE HA with hyper-converged Ceph (Proxmox VE Administration Guide: High Availability; Deploy Hyper-Converged
 * Ceph Cluster; Ceph docs: monitor/OSD interaction). At least three nodes for quorum and three monitors. A node
 * without quorum can't reset its watchdog and reboots after 60 seconds; once it is fenced its services are recovered
 * and started on another node; typical detection and failover about 2 minutes. Ceph: an OSD with no heartbeat for 20
 * seconds is reported down, and marked out 10 minutes later (mon_osd_down_out_interval 600). Pools default to
 * size 3, min_size 2 with the host as the failure domain; below min_size, I/O is blocked.
 */
export const proxmoxHaCephNodeFailure: Scene = {
  slug: 'proxmox-ha-ceph-node-failure',
  title: 'Proxmox HA and Ceph: what happens when a node fails',
  summary: 'A three-node Proxmox VE cluster loses a node: how quorum and the watchdog fence it, how HA restarts the VM elsewhere in about two minutes, how Ceph keeps serving the disk, and why a second failure is different.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1200, h: 580 },
  nodes: [
    { id: 'n1', kind: 'net:server', label: 'Node 1', sublabel: 'VM 100 starts out here', x: 60, y: 60, w: 230, h: 110 },
    { id: 'n2', kind: 'net:server', label: 'Node 2', sublabel: 'spare capacity', x: 485, y: 60, w: 230, h: 110 },
    { id: 'n3', kind: 'net:server', label: 'Node 3', sublabel: 'spare capacity', x: 910, y: 60, w: 230, h: 110 },
    { id: 'd1', kind: 'net:database', label: 'Ceph disks 1', sublabel: 'copy 1 of 3', x: 60, y: 390, w: 230, h: 110 },
    { id: 'd2', kind: 'net:database', label: 'Ceph disks 2', sublabel: 'copy 2 of 3', x: 485, y: 390, w: 230, h: 110 },
    { id: 'd3', kind: 'net:database', label: 'Ceph disks 3', sublabel: 'copy 3 of 3', x: 910, y: 390, w: 230, h: 110 },
  ],
  edges: [
    { id: 'c12', from: 'n1', to: 'n2', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'c23', from: 'n2', to: 'n3', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 's1', from: 'n1', to: 'd1', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 's2', from: 'n2', to: 'd2', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 's3', from: 'n3', to: 'd3', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'r12', from: 'd1', to: 'd2', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'r23', from: 'd2', to: 'd3', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
  ],
  steps: [
    {
      id: 'normal', title: 'Three nodes, three copies',
      caption: 'Each node runs VMs and also holds disks for Ceph, which pools them into shared storage. By default every piece of data has three copies, each on a different node. Every node has one vote, and the cluster needs a majority to act.',
      actions: [{ do: 'packet', edge: 's1', label: 'write' }, { do: 'packet', edge: 'r12', label: 'copy', colour: 'lime', at: 700 }, { do: 'packet', edge: 'r23', label: 'copy', colour: 'lime', at: 1300 }],
    },
    {
      id: 'fail', title: 'Node 1 goes silent',
      caption: 'Node 1 loses power, or just its network. The others can’t tell which. That matters: if it’s still running VM 100 and another node starts the same VM, two copies would write to one disk and corrupt it.',
      actions: [{ do: 'badge', target: 'n1', text: 'no reply', tone: 'fail', sticky: true }, { do: 'packet', edge: 'c12', label: 'still there?', reverse: true, colour: 'rose' }],
    },
    {
      id: 'quorum', title: 'Two votes of three is a majority',
      caption: 'Nodes 2 and 3 still have quorum, so they carry on. Node 1, alone, doesn’t. This is why high availability needs at least three nodes: with two, neither side of a split could have a majority.',
      actions: [{ do: 'packet', edge: 'c23', label: '2 of 3 votes', colour: 'lime' }, { do: 'badge', target: 'n2', text: 'has quorum', tone: 'ok', at: 700 }, { do: 'badge', target: 'n3', text: 'has quorum', tone: 'ok', at: 700 }],
    },
    {
      id: 'fence', title: 'Fencing: node 1 must be off',
      caption: 'A node without quorum can’t reset its watchdog timer, so after 60 seconds it reboots itself, even if it was only cut off. Once the others can take over node 1’s lock, they know it has stopped, and treat it as fenced.',
      actions: [{ do: 'badge', target: 'n1', text: 'watchdog: reboot', tone: 'fail', sticky: true }, { do: 'highlight', target: 'n1', colour: 'rose' }],
    },
    {
      id: 'restart', title: 'VM 100 starts on node 2',
      caption: 'The HA manager picks a node, using your affinity rules and the load on each, and starts VM 100 there. It’s a fresh boot, not a live migration, so anything only in memory is lost. Detection and failover typically take about two minutes.',
      actions: [{ do: 'badge', target: 'n2', text: 'VM 100 starting', tone: 'ok' }, { do: 'packet', edge: 's2', label: 'boot from disk', colour: 'lime', at: 500 }],
    },
    {
      id: 'ceph', title: 'The disk is still there',
      caption: 'Ceph noticed too: disks that miss heartbeats for about 20 seconds are marked down. Two copies are left, and a pool needs at least two to keep working by default, so reads and writes carry on. Ceph reports itself as degraded.',
      actions: [{ do: 'badge', target: 'd1', text: 'down', tone: 'fail', sticky: true }, { do: 'packet', edge: 'r23', label: '2 copies: still writing', colour: 'amber', at: 500 }],
    },
    {
      id: 'recover', title: 'After ten minutes, Ceph tries to heal',
      caption: 'If the disks stay down for 10 minutes, Ceph marks them out and rebuilds the missing copies on other nodes. With only three nodes there’s no fourth place for a third copy, so it stays degraded until node 1 returns. A fourth node lets it heal itself.',
      actions: [{ do: 'badge', target: 'd1', text: 'out after 10 min', tone: 'fail', sticky: true }, { do: 'badge', target: 'd3', text: '2 of 3 copies', tone: 'warn', at: 500 }],
    },
    {
      id: 'second', title: 'A second failure is different',
      caption: 'Lose another node now and one vote of three is no majority, and one copy is below the minimum of two. Ceph blocks reads and writes to protect the data. Don’t set the minimum to one to get round it: that risks losing data.',
      actions: [{ do: 'badge', target: 'n3', text: 'also down', tone: 'fail' }, { do: 'badge', target: 'n2', text: 'no quorum', tone: 'fail', at: 500 }, { do: 'packet', edge: 's2', label: 'I/O blocked', colour: 'rose', at: 900 }],
    },
  ],
  related: { tools: ['vmware-exit-calculator'], walkthroughs: ['vm-live-migration', 'vmware-to-proxmox', 'backup-3-2-1-restore'] },
}
