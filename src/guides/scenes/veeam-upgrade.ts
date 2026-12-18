import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: Veeam Backup & Replication 12.3 to 13 on Windows, configuration backup first, then remote components. Generic notation. */
export const veeamUpgradeScene: Scene = {
  slug: 'guide-veeam-upgrade',
  title: 'Veeam Backup & Replication 12.3 to 13',
  summary: 'Take an encrypted configuration backup, run the upgrade wizard on the backup server, then bring the proxies and repositories up to the same version before the jobs run again.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  nodes: [
    { id: 'vbr12', kind: 'net:server', label: '{{vbrServer}}', sublabel: 'Backup & Replication 12.3', x: 445, y: 90, w: 270, h: 104 },
    { id: 'config', kind: 'net:database', label: 'Configuration backup', sublabel: 'encrypted · off the server', x: 40, y: 90, w: 260, h: 104 },
    { id: 'vbr13', kind: 'net:server', label: '{{vbrServer}}', sublabel: 'Backup & Replication 13', x: 860, y: 90, w: 260, h: 104 },
    { id: 'proxies', kind: 'net:server', label: 'Proxies and repositories', sublabel: 'remote components', x: 860, y: 320, w: 260, h: 104 },
  ],
  edges: [
    { id: 'b', from: 'vbr12', to: 'config', kind: 'net:flow', route: 'straight', text: 'back up first' },
    { id: 'u', from: 'vbr12', to: 'vbr13', kind: 'net:flow', route: 'straight', text: 'upgrade wizard' },
    { id: 'c', from: 'vbr13', to: 'proxies', kind: 'net:flow', route: 'straight', text: 'components update' },
  ],
  steps: [
    { id: 'backup', title: 'Configuration backup', caption: 'With encryption on, so stored credentials are included. Then stop and disable the jobs.', actions: [{ do: 'packet', edge: 'b', label: '.bco' }] },
    { id: 'upgrade', title: 'Upgrade the backup server', caption: 'Setup.exe from the version 13 image, Upgrade, and fix anything the configuration check flags.', actions: [{ do: 'packet', edge: 'u', label: 'v13' }] },
    { id: 'components', title: 'Update remote components', caption: 'Jobs can’t use proxies and repositories until they match the server, so update them before re-enabling jobs.', actions: [{ do: 'packet', edge: 'c', label: 'update' }, { do: 'badge', target: 'proxies', text: 'up to date', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
