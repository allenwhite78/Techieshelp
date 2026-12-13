import type { Scene } from '../../walkthroughs/types'

/** Backup wave: Veeam writes backups to a hardened Linux repository through its Data Mover; the files are immutable for the period and the repository has no sudo or SSH left for an attacker to use. Network notation. */
export const veeamHardenedRepoScene: Scene = {
  slug: 'guide-veeam-hardened-repo',
  title: 'A Veeam hardened repository',
  summary: 'The backup server writes restore points to an XFS volume on a dedicated Ubuntu server through Veeam’s Data Mover. Each file is immutable for the period you set, the repository account has no sudo, and SSH is off, so even an attacker who controls the backup server can’t delete the backups.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  groups: [{ id: 'repo-host', kind: 'trust-boundary', label: '{{repoServer}} · no SSH, no sudo', x: 560, y: 30, w: 560, h: 420 }],
  nodes: [
    { id: 'vbr', kind: 'net:server', label: 'Veeam backup server', sublabel: 'jobs · no stored repo password', x: 60, y: 180, w: 240, h: 104 },
    { id: 'attacker', kind: 'net:user', label: 'Attacker on the backup server', sublabel: 'delete the backups', x: 60, y: 340, w: 240, h: 104, hidden: true },
    { id: 'repo', kind: 'net:server', label: 'Data Mover', sublabel: '{{repoUser}}', x: 620, y: 180, w: 200, h: 104 },
    { id: 'disk', kind: 'net:database', label: 'XFS volume', sublabel: 'reflink · immutable {{immutDays}} days', x: 880, y: 180, w: 220, h: 104 },
  ],
  edges: [
    { id: 'vbr-repo', from: 'vbr', to: 'repo', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'backup' },
    { id: 'repo-disk', from: 'repo', to: 'disk', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'att-repo', from: 'attacker', to: 'repo', kind: 'net:flow', fromSide: 'right', toSide: 'bottom', route: [[720, 392]], hidden: true },
  ],
  steps: [
    { id: 'write', title: 'Backups land on the hardened repository', caption: 'The backup server sends restore points to Veeam’s Data Mover, which writes them to the XFS volume with Fast Clone.', actions: [{ do: 'packet', edge: 'vbr-repo', label: 'backup', at: 200 }, { do: 'packet', edge: 'repo-disk', label: '.vbk', at: 900 }] },
    { id: 'lock', title: 'Each file is immutable', caption: 'Every new backup file is locked against change and deletion for {{immutDays}} days.', actions: [{ do: 'badge', target: 'disk', text: 'immutable', tone: 'ok', sticky: true }] },
    { id: 'attack', title: 'A delete is refused', caption: 'Even with control of the backup server, a delete is refused: no stored credential, no SSH and no sudo can lift the lock.', actions: [{ do: 'show', target: ['attacker', 'att-repo'] }, { do: 'packet', edge: 'att-repo', label: 'delete', colour: 'rose', at: 400 }, { do: 'badge', target: 'attacker', text: 'refused', tone: 'fail', at: 1500 }] },
  ],
  related: { walkthroughs: ['backup-3-2-1-restore'] },
}
