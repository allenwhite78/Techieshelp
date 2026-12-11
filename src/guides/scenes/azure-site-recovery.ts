import type { Scene } from '../../walkthroughs/types'

/** G2 Site Recovery: VMs in the source region replicate to the recovery region through the vault there; a drill fails over into an isolated network. */
export const azureSiteRecoveryScene: Scene = {
  slug: 'guide-azure-site-recovery',
  title: 'Azure Site Recovery',
  summary: 'VMs in the source region replicate continuously to the recovery region, managed by a Recovery Services vault there. A drill fails a VM over into an isolated network, away from production, and is cleaned up afterwards.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'source', kind: 'azure:virtual-machine', label: 'Production VMs', sublabel: '{{sourceRegion}}', x: 40, y: 200, w: 240, h: 104 },
    { id: 'vault', kind: 'net:server', label: '{{vaultName}}', sublabel: 'Recovery Services vault · {{targetRegion}}', x: 450, y: 60, w: 260, h: 104 },
    { id: 'target', kind: 'azure:virtual-network', label: '{{drillVnet}}', sublabel: 'test failover · {{targetRegion}}', x: 860, y: 200, w: 250, h: 104, hidden: true },
  ],
  edges: [
    { id: 'replicate', from: 'source', to: 'vault', kind: 'net:flow', route: 'straight', text: 'replication' },
    { id: 'failover', from: 'vault', to: 'target', kind: 'net:flow', route: 'straight', text: 'test failover', hidden: true },
  ],
  steps: [
    { id: 'replicate', title: 'Continuous replication', caption: 'Disks replicate from {{sourceRegion}} to {{targetRegion}}, with recovery points kept by the vault.', actions: [{ do: 'packet', edge: 'replicate', label: 'disk changes' }, { do: 'badge', target: 'vault', text: 'protected', tone: 'ok', at: 800 }] },
    { id: 'drill', title: 'Drill into an isolated network', caption: 'A test failover starts the VM in {{drillVnet}}, so it can’t clash with production.', actions: [{ do: 'show', target: ['target', 'failover'] }, { do: 'packet', edge: 'failover', label: 'test VM' }] },
    { id: 'clean', title: 'Clean up', caption: 'Cleanup test failover deletes the test VM, and you record what you learnt.', actions: [{ do: 'badge', target: 'target', text: 'cleaned up', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['dr-failover-failback'] },
}
