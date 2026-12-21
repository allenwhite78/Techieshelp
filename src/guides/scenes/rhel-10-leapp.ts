import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: RHEL 9 to RHEL 10 in place with Leapp, with a backup taken first. Generic notation. */
export const rhel10LeappScene: Scene = {
  slug: 'guide-rhel-10-leapp',
  title: 'RHEL 9 to RHEL 10 in place with Leapp',
  summary: 'Check the processor, back up the RHEL 9 server, clear the inhibitors in the Leapp pre-upgrade report, then upgrade in place to RHEL 10 and set SELinux back to enforcing. The backup is the only way back.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'backup', kind: 'net:database', label: 'Full backup', sublabel: 'ReaR · VM snapshot', x: 445, y: 330, w: 260, h: 104 },
    { id: 'rhel9', kind: 'net:server', label: '{{host}}', sublabel: 'RHEL {{source}}', x: 440, y: 90, w: 270, h: 104 },
    { id: 'report', kind: 'net:client', label: 'Pre-upgrade report', sublabel: 'leapp-report.txt', x: 40, y: 90, w: 260, h: 104 },
    { id: 'rhel10', kind: 'net:server', label: '{{host}}', sublabel: 'RHEL {{target}}', x: 860, y: 90, w: 260, h: 104 },
  ],
  edges: [
    { id: 'b', from: 'rhel9', to: 'backup', kind: 'net:flow', route: 'straight', text: 'back up first' },
    { id: 'r', from: 'rhel9', to: 'report', kind: 'net:flow', route: 'straight', text: 'leapp preupgrade' },
    { id: 'u', from: 'rhel9', to: 'rhel10', kind: 'net:flow', route: 'straight', text: 'leapp upgrade' },
  ],
  steps: [
    { id: 'plan', title: 'Check the processor', caption: 'RHEL 10 needs x86-64-v3 on Intel and AMD. Without it the server stays on RHEL 9.', actions: [{ do: 'badge', target: 'rhel9', text: 'x86-64-v3', tone: 'ok', sticky: true }] },
    { id: 'backup', title: 'Back up first', caption: 'Leapp has no undo, so a full backup is your way back to RHEL 9.', actions: [{ do: 'packet', edge: 'b', label: 'backup' }] },
    { id: 'report', title: 'Clear the inhibitors', caption: 'leapp preupgrade changes nothing. Fix every inhibitor in the report and run it again.', actions: [{ do: 'packet', edge: 'r', label: 'report' }, { do: 'badge', target: 'report', text: 'no inhibitors', tone: 'ok', sticky: true }] },
    { id: 'upgrade', title: 'Upgrade in place', caption: 'leapp upgrade, then reboot: the server starts a RHEL 10 initramfs, upgrades its packages and restarts into RHEL 10.', actions: [{ do: 'packet', edge: 'u', label: 'RHEL 10' }] },
    { id: 'selinux', title: 'Enforce SELinux again', caption: 'Leapp leaves SELinux permissive. Check for denials, then set it back to enforcing.', actions: [{ do: 'badge', target: 'rhel10', text: 'enforcing', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
