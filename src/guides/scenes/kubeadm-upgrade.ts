import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: a kubeadm cluster up one Kubernetes minor version. Repository first, control plane one node at a time, then workers. Generic notation. */
export const kubeadmUpgradeScene: Scene = {
  slug: 'guide-kubeadm-upgrade',
  title: 'kubeadm minor version upgrade',
  summary: 'Switch each node’s package repository to the new minor, upgrade the first control plane node with kubeadm upgrade apply, the other control plane nodes with kubeadm upgrade node, then drain and upgrade each worker in turn.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  nodes: [
    { id: 'repo', kind: 'net:cloud', label: 'pkgs.k8s.io', sublabel: 'v{{toMinor}} repository', x: 40, y: 90, w: 250, h: 104 },
    { id: 'cp1', kind: 'net:server', label: '{{cp1}}', sublabel: 'kubeadm upgrade apply', x: 445, y: 40, w: 270, h: 104 },
    { id: 'cpN', kind: 'net:server', label: 'Other control plane nodes', sublabel: 'kubeadm upgrade node', x: 445, y: 300, w: 270, h: 104 },
    { id: 'worker1', kind: 'net:server', label: '{{worker1}}', sublabel: 'drain · kubelet · uncordon', x: 860, y: 170, w: 260, h: 104 },
  ],
  edges: [
    { id: 'r', from: 'repo', to: 'cp1', kind: 'net:flow', route: 'straight', text: 'kubeadm {{toPatch}}' },
    { id: 'c', from: 'cp1', to: 'cpN', kind: 'net:flow', route: 'straight', text: 'one at a time' },
    { id: 'w', from: 'cp1', to: 'worker1', kind: 'net:flow', route: 'straight', text: 'then workers' },
  ],
  steps: [
    { id: 'repo', title: 'New repository', caption: 'pkgs.k8s.io has one repository per minor, so change the apt source before upgrading packages.', actions: [{ do: 'packet', edge: 'r', label: 'apt' }] },
    { id: 'apply', title: 'First control plane node', caption: 'kubeadm upgrade plan, then kubeadm upgrade apply. Then drain, upgrade the kubelet and uncordon.', actions: [{ do: 'badge', target: 'cp1', text: 'v{{toPatch}}', tone: 'ok', sticky: true }] },
    { id: 'node', title: 'Other control plane nodes', caption: 'kubeadm upgrade node on each, one at a time, so the API servers stay within one minor of each other.', actions: [{ do: 'packet', edge: 'c', label: 'node' }, { do: 'badge', target: 'cpN', text: 'v{{toPatch}}', tone: 'ok', sticky: true }] },
    { id: 'workers', title: 'Workers', caption: 'Drain from the control plane, upgrade kubeadm, kubelet and kubectl on the worker, then uncordon. One or a few at a time.', actions: [{ do: 'packet', edge: 'w', label: 'drain' }, { do: 'badge', target: 'worker1', text: 'Ready', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
