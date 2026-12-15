import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: RHEL 8.10 to RHEL 9 in place with Leapp, with a backup taken first. Generic notation. */
export const rhelLeappScene: Scene = {
  slug: 'guide-rhel-leapp',
  title: 'RHEL 8 to RHEL 9 in place with Leapp',
  summary: 'Back up the RHEL 8.10 server, run the Leapp pre-upgrade report and clear its inhibitors, then upgrade in place to RHEL 9. The backup is the only way back.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'backup', kind: 'net:database', label: 'Backup or snapshot', sublabel: 'ReaR · VM snapshot', x: 445, y: 330, w: 260, h: 104 },
    { id: 'rhel8', kind: 'net:server', label: '{{host}}', sublabel: 'RHEL 8.10', x: 440, y: 90, w: 270, h: 104 },
    { id: 'report', kind: 'net:client', label: 'Pre-upgrade report', sublabel: 'leapp-report.txt', x: 40, y: 90, w: 260, h: 104 },
    { id: 'rhel9', kind: 'net:server', label: '{{host}}', sublabel: 'RHEL {{target}}', x: 860, y: 90, w: 260, h: 104 },
  ],
  edges: [
    { id: 'b', from: 'rhel8', to: 'backup', kind: 'net:flow', route: 'straight', text: 'back up first' },
    { id: 'r', from: 'rhel8', to: 'report', kind: 'net:flow', route: 'straight', text: 'leapp preupgrade' },
    { id: 'u', from: 'rhel8', to: 'rhel9', kind: 'net:flow', route: 'straight', text: 'leapp upgrade' },
  ],
  steps: [
    { id: 'backup', title: 'Back up first', caption: 'Leapp has no undo, so the backup or snapshot is your way back to RHEL 8.', actions: [{ do: 'packet', edge: 'b', label: 'backup' }] },
    { id: 'report', title: 'Clear the inhibitors', caption: 'leapp preupgrade changes nothing. Fix every inhibitor in the report and run it again.', actions: [{ do: 'packet', edge: 'r', label: 'report' }, { do: 'badge', target: 'report', text: 'no inhibitors', tone: 'ok', sticky: true }] },
    { id: 'upgrade', title: 'Upgrade in place', caption: 'leapp upgrade, then reboot: the server boots a RHEL 9 initramfs, upgrades its packages and reboots into RHEL 9.', actions: [{ do: 'packet', edge: 'u', label: 'RHEL 9' }, { do: 'badge', target: 'rhel9', text: '.el9 kernel', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
