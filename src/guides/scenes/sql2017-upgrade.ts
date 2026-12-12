import type { Scene } from '../../walkthroughs/types'

/** 2027 guide YG2: SSMS assesses the SQL Server 2017 instance, then backs up to a share and restores on SQL Server 2025; the old instance stays as the fallback. Network notation. */
export const sql2017UpgradeScene: Scene = {
  slug: 'guide-sql2017-upgrade',
  title: 'SQL Server 2017 to 2025, side by side',
  summary: 'An admin workstation runs SQL Server Management Studio, which assesses the SQL Server 2017 database, backs it up to a shared folder and restores it on a new SQL Server 2025 instance. The 2017 instance stays untouched as the fallback until the application owner signs off.',
  category: 'windows',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'ssms', kind: 'net:client', label: 'SSMS 21', sublabel: 'Upgrade Assessment · Upgrade SQL Server', x: 425, y: 30, w: 300, h: 104 },
    { id: 'old', kind: 'net:database', label: 'SQL Server 2017', sublabel: 'Windows Server 2016 · level 140', x: 40, y: 300, w: 290, h: 104 },
    { id: 'share', kind: 'net:server', label: 'Backup share', sublabel: 'checksummed backups', x: 455, y: 300, w: 240, h: 104 },
    { id: 'new', kind: 'net:database', label: 'SQL Server 2025', sublabel: 'Windows Server 2025 · Query Store', x: 820, y: 300, w: 290, h: 104 },
  ],
  edges: [
    { id: 'assess', from: 'ssms', to: 'old', kind: 'net:link', route: 'straight', text: 'assess' },
    { id: 'bak', from: 'old', to: 'share', kind: 'net:flow', route: 'straight', text: 'backup' },
    { id: 'restore', from: 'share', to: 'new', kind: 'net:flow', route: 'straight', text: 'restore' },
    { id: 'drive', from: 'ssms', to: 'new', kind: 'net:link', route: 'straight', text: 'logins' },
  ],
  steps: [
    { id: 'assess', title: 'Assess first', caption: 'SSMS lists breaking changes, behaviour changes and deprecated features.', actions: [{ do: 'packet', edge: 'assess', label: 'assessment' }] },
    { id: 'move', title: 'Back up and restore', caption: 'The database moves through the share to SQL Server 2025, with its logins.', actions: [{ do: 'packet', edge: 'bak', label: '.bak' }, { do: 'packet', edge: 'restore', label: '.bak', at: 500 }, { do: 'packet', edge: 'drive', label: 'logins', at: 900 }] },
    { id: 'fallback', title: 'Old instance kept', caption: 'Level 140 with Query Store first; the 2017 instance stays until sign-off.', actions: [{ do: 'badge', target: 'new', text: 'online', tone: 'ok', sticky: true }, { do: 'badge', target: 'old', text: 'fallback', tone: 'warn', sticky: true }] },
  ],
  related: { walkthroughs: ['database-replication-failover'] },
}
