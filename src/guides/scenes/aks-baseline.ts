import type { Scene } from '../../walkthroughs/types'

/** G2 AKS baseline: zone-redundant Standard-tier cluster with system and user pools; people sign in through Entra ID with Azure RBAC; no local accounts. */
export const aksBaselineScene: Scene = {
  slug: 'guide-aks-baseline',
  title: 'AKS baseline cluster',
  summary: 'A Standard-tier AKS cluster spreads a system node pool and a user node pool for apps across three availability zones. People sign in with Microsoft Entra ID, their access comes from Azure role assignments, the static admin credential is disabled, and the cluster upgrades itself on the stable channel.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 1150, h: 500 },
  nodes: [
    { id: 'entra', kind: 'azure:entra-id', label: 'Microsoft Entra ID', sublabel: 'sign-in + Azure RBAC', x: 40, y: 190, w: 260, h: 104 },
    { id: 'cluster', kind: 'net:cloud', label: '{{clusterName}}', sublabel: 'Standard tier · auto-upgrade stable', x: 440, y: 190, w: 280, h: 104 },
    { id: 'system', kind: 'net:server', label: 'System pool', sublabel: '3 nodes · zones 1-3', x: 860, y: 60, w: 250, h: 104 },
    { id: 'user', kind: 'net:server', label: 'apps (user pool)', sublabel: '3 nodes · zones 1-3', x: 860, y: 330, w: 250, h: 104 },
  ],
  edges: [
    { id: 'signin', from: 'entra', to: 'cluster', kind: 'net:flow', route: 'straight', text: 'kubectl sign-in' },
    { id: 's', from: 'cluster', to: 'system', kind: 'net:link', route: 'straight' },
    { id: 'u', from: 'cluster', to: 'user', kind: 'net:link', route: 'straight' },
  ],
  steps: [
    { id: 'zones', title: 'Spread across zones', caption: 'Both node pools have a node in each of three availability zones.', actions: [{ do: 'badge', target: 'system', text: 'zones', tone: 'ok', sticky: true }, { do: 'badge', target: 'user', text: 'zones', tone: 'ok', sticky: true }] },
    { id: 'signin', title: 'Entra ID only', caption: 'People sign in with their Entra identity; Azure roles decide what they can do, and local accounts are off.', actions: [{ do: 'packet', edge: 'signin', label: 'token', colour: 'lime' }] },
    { id: 'upgrade', title: 'Stays supported', caption: 'The stable auto-upgrade channel keeps Kubernetes on a supported version.', actions: [{ do: 'badge', target: 'cluster', text: 'auto-upgrade', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['azure-rbac-evaluation'] },
}
