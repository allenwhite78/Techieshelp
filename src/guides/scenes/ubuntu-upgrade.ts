import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: Ubuntu Server 22.04 LTS to 24.04 LTS in place with do-release-upgrade, backup first. Generic notation. */
export const ubuntuUpgradeScene: Scene = {
  slug: 'guide-ubuntu-upgrade',
  title: 'Ubuntu 22.04 LTS to 24.04 LTS in place',
  summary: 'Update 22.04 fully, back it up, run do-release-upgrade against the 24.04 archive, and reboot into 24.04 LTS.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'archive', kind: 'net:cloud', label: 'Ubuntu archive', sublabel: 'noble · noble-security', x: 445, y: 330, w: 270, h: 104 },
    { id: 'jammy', kind: 'net:server', label: '{{host}}', sublabel: 'Ubuntu 22.04 LTS', x: 445, y: 90, w: 270, h: 104 },
    { id: 'backup', kind: 'net:database', label: 'Backup or snapshot', sublabel: 'before you start', x: 40, y: 90, w: 260, h: 104 },
    { id: 'noble', kind: 'net:server', label: '{{host}}', sublabel: 'Ubuntu 24.04 LTS', x: 860, y: 90, w: 260, h: 104 },
  ],
  edges: [
    { id: 'b', from: 'jammy', to: 'backup', kind: 'net:flow', route: 'straight', text: 'back up first' },
    { id: 'a', from: 'archive', to: 'jammy', kind: 'net:flow', route: 'straight', text: 'do-release-upgrade' },
    { id: 'u', from: 'jammy', to: 'noble', kind: 'net:flow', route: 'straight', text: 'reboot' },
  ],
  steps: [
    { id: 'backup', title: 'Update and back up', caption: 'Bring 22.04 fully up to date, note the third-party sources, and take a backup: it is your way back.', actions: [{ do: 'packet', edge: 'b', label: 'backup' }] },
    { id: 'upgrade', title: 'Run do-release-upgrade', caption: 'It checks first, comments out third-party sources, upgrades the packages and asks about changed config files.', actions: [{ do: 'packet', edge: 'a', label: 'noble' }] },
    { id: 'reboot', title: 'Reboot into 24.04', caption: 'The upgrade isn’t finished until the reboot; then re-enable the sources you still need.', actions: [{ do: 'packet', edge: 'u', label: '24.04 LTS' }, { do: 'badge', target: 'noble', text: 'rebooted', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
