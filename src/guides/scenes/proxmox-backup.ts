import type { Scene } from '../../walkthroughs/types'

/** VMware exit guide V4: Proxmox VE backs VMs up nightly to a separate Proxmox Backup Server with a backup-only account; prune and garbage collection run on the server; a test restore proves it. Network notation. */
export const proxmoxBackupScene: Scene = {
  slug: 'guide-proxmox-backup',
  title: 'Proxmox VE backups to Proxmox Backup Server',
  summary: 'Proxmox VE backs every VM up each night in snapshot mode to a separate Proxmox Backup Server, using an account that can write and restore backups but not delete them. The backup server prunes old snapshots and frees space on its own schedule, and a regular test restore proves the backups work.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  nodes: [
    { id: 'pve', kind: 'net:server', label: 'Proxmox VE', sublabel: 'nightly job · snapshot mode', x: 40, y: 180, w: 300, h: 104 },
    { id: 'pbs', kind: 'net:database', label: 'Proxmox Backup Server', sublabel: 'datastore · prune · GC · :8007', x: 790, y: 180, w: 320, h: 104 },
  ],
  edges: [
    { id: 'backup', from: 'pve', to: 'pbs', kind: 'net:flow', route: 'straight', text: 'backup (DatastoreBackup)' },
  ],
  steps: [
    { id: 'backup', title: 'Nightly backups', caption: 'Snapshot-mode backups go to the datastore with a backup-only account.', actions: [{ do: 'packet', edge: 'backup', label: 'VM backups' }] },
    { id: 'restore', title: 'Prove it', caption: 'Restore a VM to a new ID and check it boots.', actions: [{ do: 'packet', edge: 'backup', label: 'restore', colour: 'lime' }, { do: 'badge', target: 'pve', text: 'restore tested', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['backup-3-2-1-restore'] },
}
