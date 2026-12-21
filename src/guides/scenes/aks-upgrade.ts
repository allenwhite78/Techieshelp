import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: an AKS cluster up one minor version, control plane first. Generic notation. */
export const aksUpgradeScene: Scene = {
  slug: 'guide-aks-upgrade',
  title: 'AKS cluster upgrade',
  summary: 'Clear deprecated APIs, upgrade the control plane alone, set max surge, then upgrade each node pool.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 460 },
  nodes: [
    { id: 'apis', kind: 'net:cloud', label: 'Deprecated APIs', sublabel: 'checked over 12 hours', x: 40, y: 60, w: 250, h: 104 },
    { id: 'cp', kind: 'net:server', label: '{{clusterName}}', sublabel: 'control plane only', x: 445, y: 60, w: 270, h: 104 },
    { id: 'pool', kind: 'net:server', label: '{{nodePool}}', sublabel: 'max surge 33%', x: 860, y: 230, w: 260, h: 104 },
  ],
  edges: [
    { id: 'a', from: 'apis', to: 'cp', kind: 'net:flow', route: 'straight', text: 'fix first' },
    { id: 'p', from: 'cp', to: 'pool', kind: 'net:flow', route: 'straight', text: 'then each pool' },
  ],
  steps: [
    { id: 'apis', title: 'Deprecated APIs', caption: 'AKS stops a minor upgrade if a removed API was used in the last 12 hours.', actions: [{ do: 'packet', edge: 'a', label: 'kubent' }] },
    { id: 'cp', title: 'Control plane', caption: 'az aks upgrade --control-plane-only. There’s no downgrade.', actions: [{ do: 'badge', target: 'cp', text: '{{toVersion}}', tone: 'ok', sticky: true }] },
    { id: 'pool', title: 'Node pools', caption: 'One pool at a time, within two minor versions of the control plane.', actions: [{ do: 'packet', edge: 'p', label: 'surge' }, { do: 'badge', target: 'pool', text: 'Succeeded', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
