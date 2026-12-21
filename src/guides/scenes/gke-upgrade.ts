import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: a GKE Standard cluster up one minor version, by hand. Generic notation. */
export const gkeUpgradeScene: Scene = {
  slug: 'guide-gke-upgrade',
  title: 'GKE cluster upgrade',
  summary: 'Pick a version valid for the release channel, upgrade the control plane, set surge, then upgrade each node pool.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 460 },
  nodes: [
    { id: 'channel', kind: 'net:cloud', label: 'Release channel', sublabel: 'valid versions', x: 40, y: 60, w: 250, h: 104 },
    { id: 'cp', kind: 'net:server', label: '{{clusterName}}', sublabel: 'control plane', x: 445, y: 60, w: 270, h: 104 },
    { id: 'pool', kind: 'net:server', label: '{{nodePool}}', sublabel: 'surge 1 · unavailable 0', x: 860, y: 230, w: 260, h: 104 },
  ],
  edges: [
    { id: 'c', from: 'channel', to: 'cp', kind: 'net:flow', route: 'straight', text: 'one minor' },
    { id: 'p', from: 'cp', to: 'pool', kind: 'net:flow', route: 'straight', text: 'then node pools' },
  ],
  steps: [
    { id: 'channel', title: 'Choose a version', caption: 'get-server-config lists the versions each release channel offers.', actions: [{ do: 'packet', edge: 'c', label: 'version' }] },
    { id: 'cp', title: 'Control plane', caption: 'One minor version at a time, and no way back to the previous minor.', actions: [{ do: 'badge', target: 'cp', text: 'upgraded', tone: 'ok', sticky: true }] },
    { id: 'pool', title: 'Node pools', caption: 'One surge node at a time; each drain respects disruption budgets for up to an hour.', actions: [{ do: 'packet', edge: 'p', label: 'surge' }, { do: 'badge', target: 'pool', text: 'Ready', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
