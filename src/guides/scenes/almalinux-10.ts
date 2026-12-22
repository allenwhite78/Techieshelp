import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: AlmaLinux 9 to 10 in place with ELevate. Generic notation. */
export const almalinux10Scene: Scene = {
  slug: 'guide-almalinux-10',
  title: 'AlmaLinux 9 to AlmaLinux 10 with ELevate',
  summary: 'Back up the AlmaLinux 9 server, install ELevate, clear what its pre-upgrade report finds, then upgrade in place to AlmaLinux 10. The backup is the only way back.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'alma9', kind: 'net:server', label: '{{host}}', sublabel: 'AlmaLinux 9', x: 40, y: 90, w: 260, h: 104 },
    { id: 'backup', kind: 'net:database', label: 'Full backup', sublabel: 'or VM snapshot', x: 40, y: 330, w: 260, h: 104 },
    { id: 'elevate', kind: 'net:cloud', label: 'ELevate', sublabel: 'Leapp with AlmaLinux data', x: 445, y: 90, w: 270, h: 104 },
    { id: 'report', kind: 'net:client', label: 'Pre-upgrade report', sublabel: 'leapp-report.txt', x: 445, y: 330, w: 270, h: 104 },
    { id: 'alma10', kind: 'net:server', label: '{{host}}', sublabel: 'AlmaLinux 10', x: 860, y: 90, w: 260, h: 104 },
  ],
  edges: [
    { id: 'b', from: 'alma9', to: 'backup', kind: 'net:flow', route: 'straight', text: 'back up first' },
    { id: 'e', from: 'alma9', to: 'elevate', kind: 'net:flow', route: 'straight', text: 'install' },
    { id: 'r', from: 'elevate', to: 'report', kind: 'net:flow', route: 'straight', text: 'preupgrade' },
    { id: 'u', from: 'elevate', to: 'alma10', kind: 'net:flow', route: 'straight', text: 'upgrade' },
  ],
  steps: [
    { id: 'backup', title: 'Back up first', caption: 'There’s no undo, so the backup is your way back to AlmaLinux 9.', actions: [{ do: 'packet', edge: 'b', label: 'backup' }] },
    { id: 'report', title: 'Clear the report', caption: 'The first check usually fails. Fix each inhibitor and run it again.', actions: [{ do: 'packet', edge: 'e', label: 'ELevate' }, { do: 'packet', edge: 'r', label: 'check', at: 300 }, { do: 'badge', target: 'report', text: 'no inhibitors', tone: 'ok', sticky: true }] },
    { id: 'upgrade', title: 'Upgrade and reboot', caption: 'Watch from the console. The server restarts into AlmaLinux 10 by itself.', actions: [{ do: 'packet', edge: 'u', label: '10' }, { do: 'badge', target: 'alma10', text: 'el10', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
