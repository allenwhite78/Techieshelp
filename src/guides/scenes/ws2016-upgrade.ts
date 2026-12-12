import type { Scene } from '../../walkthroughs/types'

/** Deadline guide D1: a Windows Server 2016 server is backed up, then upgraded in place to Windows Server 2025, keeping its apps. Network notation. */
export const ws2016UpgradeScene: Scene = {
  slug: 'guide-ws2016-upgrade',
  title: 'Windows Server 2016 to 2025 in-place upgrade',
  summary: 'A Windows Server 2016 server is checked, backed up with a tested restore, then upgraded in place with Windows Server 2025 Setup, keeping its files, settings and apps. The backup is the way back.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  nodes: [
    { id: 'old', kind: 'net:server', label: '{{server}}', sublabel: 'Windows Server 2016', x: 40, y: 60, w: 290, h: 104 },
    { id: 'backup', kind: 'net:database', label: 'Backup', sublabel: 'full · restore tested', x: 40, y: 320, w: 290, h: 104 },
    { id: 'new', kind: 'net:server', label: '{{server}}', sublabel: 'Windows Server 2025', x: 820, y: 60, w: 290, h: 104 },
  ],
  edges: [
    { id: 'save', from: 'old', to: 'backup', kind: 'net:flow', route: 'straight', text: 'back up' },
    { id: 'upgrade', from: 'old', to: 'new', kind: 'net:flow', route: 'straight', text: 'Setup · keep files, settings and apps' },
    { id: 'restore', from: 'backup', to: 'new', kind: 'net:link', route: 'straight', text: 'way back' },
  ],
  steps: [
    { id: 'check', title: 'Check and record', caption: 'Confirm the edition and roles can upgrade in place, and record the build and network settings.', actions: [{ do: 'badge', target: 'old', text: 'checked', tone: 'ok', sticky: true }] },
    { id: 'backup', title: 'Back up first', caption: 'A full backup with a tested restore is the only documented way back.', actions: [{ do: 'packet', edge: 'save', label: 'backup' }] },
    { id: 'upgrade', title: 'Upgrade in place', caption: 'Windows Server 2025 Setup keeps files, settings and apps; the server restarts several times.', actions: [{ do: 'packet', edge: 'upgrade', label: '2025', colour: 'lime' }, { do: 'badge', target: 'new', text: 'apps checked', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['azure-arc-servers'] },
}
