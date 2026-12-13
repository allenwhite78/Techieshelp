import type { Scene } from '../../walkthroughs/types'

/** Linux wave batch 4: a k3s server and two agents on a private node network, cluster ports open only there, managed with kubectl from a workstation. Network notation. */
export const k3sClusterScene: Scene = {
  slug: 'guide-k3s-cluster',
  title: 'A small k3s cluster',
  summary: 'A k3s server runs the control plane and two agents run workloads, all on one private node network. Agents join the server on 6443 with the node token; Flannel’s VXLAN on 8472 carries pod traffic between nodes and is never exposed to the internet. You manage it with kubectl from your workstation.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  groups: [{ id: 'net', kind: 'trust-boundary', label: 'Node network {{nodeSubnet}}', x: 300, y: 30, w: 820, h: 420 }],
  nodes: [
    { id: 'admin', kind: 'net:client', label: 'Your workstation', sublabel: 'kubectl · ~/.kube/config', x: 30, y: 180, w: 220, h: 104 },
    { id: 'server', kind: 'net:server', label: 'k3s server', sublabel: '{{serverIp}}:6443', x: 360, y: 180, w: 220, h: 104 },
    { id: 'agent1', kind: 'net:server', label: 'Agent 1', sublabel: 'workloads', x: 860, y: 70, w: 220, h: 104 },
    { id: 'agent2', kind: 'net:server', label: 'Agent 2', sublabel: 'workloads', x: 860, y: 300, w: 220, h: 104 },
  ],
  edges: [
    { id: 'admin-server', from: 'admin', to: 'server', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: '6443' },
    { id: 'a1-server', from: 'agent1', to: 'server', kind: 'net:flow', fromSide: 'left', toSide: 'top', route: [[470, 122]], text: 'join 6443' },
    { id: 'a2-server', from: 'agent2', to: 'server', kind: 'net:flow', fromSide: 'left', toSide: 'bottom', route: [[470, 352]], text: 'join 6443' },
    { id: 'a1-a2', from: 'agent1', to: 'agent2', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'VXLAN 8472' },
  ],
  steps: [
    { id: 'join', title: 'Agents join the server', caption: 'Each agent connects to the server on 6443 with the node token, typed at a hidden prompt.', actions: [{ do: 'packet', edge: 'a1-server', label: 'token', at: 200 }, { do: 'packet', edge: 'a2-server', label: 'token', at: 700 }, { do: 'badge', target: 'server', text: '3 nodes Ready', tone: 'ok', at: 1500 }] },
    { id: 'pods', title: 'Pods talk across nodes', caption: 'Flannel carries pod traffic between nodes over VXLAN on 8472/udp, which is open to the node network only.', actions: [{ do: 'packet', edge: 'a1-a2', label: 'pod traffic', at: 300 }] },
    { id: 'manage', title: 'Managed from your workstation', caption: 'kubectl uses the copied kubeconfig, which is a cluster-admin credential, so keep it at mode 600.', actions: [{ do: 'packet', edge: 'admin-server', label: 'kubectl', at: 300 }] },
  ],
  related: { walkthroughs: ['kubernetes-service-request'] },
}
