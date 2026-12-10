import type { Scene } from '../../walkthroughs/types'

/** G2 Azure Backup for VMs: a daily policy copies the VM to a Recovery Services vault; a test restore creates a new VM. Azure icons. */
export const azureBackupVmsScene: Scene = {
  slug: 'guide-azure-backup-vms',
  title: 'Azure Backup for VMs',
  summary: 'DefaultPolicy backs the VM up every day into a Recovery Services vault in the same Region, with the storage redundancy chosen first. A test restore creates a new VM from a recovery point, and soft delete keeps deleted backups for 14 days.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'vm', kind: 'azure:virtual-machine', label: '{{vmName}}', sublabel: '{{vmRg}}', x: 60, y: 200, w: 220, h: 104 },
    { id: 'policy', kind: 'azure:policy', label: 'DefaultPolicy', sublabel: 'daily · keep 30 days', x: 60, y: 30, w: 220, h: 104, hidden: true },
    { id: 'vault', kind: 'net:database', label: '{{vaultName}}', sublabel: 'Recovery Services vault · {{redundancy}}', x: 460, y: 200, w: 260, h: 104 },
    { id: 'restored', kind: 'azure:virtual-machine', label: 'Test restore', sublabel: 'new VM, isolated VNet', x: 880, y: 200, w: 220, h: 104, hidden: true },
  ],
  edges: [
    { id: 'backup', from: 'vm', to: 'vault', kind: 'net:flow', route: 'straight', text: 'daily backup' },
    { id: 'schedule', from: 'policy', to: 'vm', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'restore', from: 'vault', to: 'restored', kind: 'net:flow', route: 'straight', text: 'restore', hidden: true },
  ],
  steps: [
    { id: 'vault', title: 'A vault in the same Region', caption: '{{vaultName}} sits in {{location}}, with {{redundancy}} storage chosen before the first backup.', actions: [{ do: 'badge', target: 'vault', text: '{{redundancy}}', tone: 'ok', sticky: true }] },
    { id: 'protect', title: 'Daily backups', caption: 'DefaultPolicy backs up {{vmName}} every day and keeps each recovery point for 30 days.', actions: [{ do: 'show', target: ['policy', 'schedule'] }, { do: 'packet', edge: 'backup', label: 'recovery point' }] },
    { id: 'restore', title: 'Prove it with a restore', caption: 'A test restore creates a new VM from a recovery point, in an isolated network.', actions: [{ do: 'show', target: ['restored', 'restore'] }, { do: 'packet', edge: 'restore', label: 'restore', colour: 'lime' }, { do: 'badge', target: 'restored', text: 'boots ✓', tone: 'ok', at: 1000 }] },
    { id: 'soft-delete', title: 'Soft delete as a safety net', caption: 'Deleted backup data is kept for 14 days (up to 180), so a mistake or an attacker can be undone.', actions: [{ do: 'badge', target: 'vault', text: 'soft delete on', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['azure-landing-zone'] },
}
