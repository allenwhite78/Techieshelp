import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: an Amazon EKS cluster up one minor version. Generic notation. */
export const eksUpgradeScene: Scene = {
  slug: 'guide-eks-upgrade',
  title: 'Amazon EKS version upgrade',
  summary: 'Read the upgrade insights, upgrade the control plane, then the managed node groups and the core add-ons, with a 7-day rollback window.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 460 },
  nodes: [
    { id: 'insights', kind: 'net:cloud', label: 'Upgrade insights', sublabel: 'deprecated APIs', x: 40, y: 60, w: 250, h: 104 },
    { id: 'cp', kind: 'net:server', label: '{{clusterName}}', sublabel: 'control plane → {{toVersion}}', x: 445, y: 60, w: 270, h: 104 },
    { id: 'nodes', kind: 'net:server', label: '{{nodegroup}}', sublabel: 'managed node group', x: 445, y: 290, w: 270, h: 104 },
    { id: 'addons', kind: 'net:database', label: 'Core add-ons', sublabel: 'VPC CNI · CoreDNS · kube-proxy', x: 860, y: 175, w: 260, h: 104 },
  ],
  edges: [
    { id: 'i', from: 'insights', to: 'cp', kind: 'net:flow', route: 'straight', text: 'fix first' },
    { id: 'n', from: 'cp', to: 'nodes', kind: 'net:flow', route: 'straight', text: 'then nodes' },
    { id: 'a', from: 'cp', to: 'addons', kind: 'net:flow', route: 'straight', text: 'then add-ons' },
  ],
  steps: [
    { id: 'insights', title: 'Insights', caption: 'Upgrade insights flag deprecated built-in APIs; check your CRDs yourself.', actions: [{ do: 'packet', edge: 'i', label: 'check' }] },
    { id: 'cp', title: 'Control plane', caption: 'One minor version at a time; it can’t be paused once started. Rollback is possible for 7 days.', actions: [{ do: 'badge', target: 'cp', text: '{{toVersion}}', tone: 'ok', sticky: true }] },
    { id: 'nodes', title: 'Node groups', caption: 'A rolling update replaces nodes and respects pod disruption budgets.', actions: [{ do: 'packet', edge: 'n', label: 'rolling' }] },
    { id: 'addons', title: 'Add-ons', caption: 'Update the VPC CNI, CoreDNS and kube-proxy to versions for the new release.', actions: [{ do: 'packet', edge: 'a', label: 'update' }, { do: 'badge', target: 'addons', text: 'ACTIVE', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
