import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: Debian 12 bookworm to Debian 13 trixie in place with APT, backup first. Generic notation. */
export const debianUpgradeScene: Scene = {
  slug: 'guide-debian-upgrade',
  title: 'Debian 12 to Debian 13 in place',
  summary: 'Back up the bookworm server, point APT at the trixie archive and security sources, run the minimal and then the full upgrade, and reboot into Debian 13.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'mirror', kind: 'net:cloud', label: 'Debian archive', sublabel: 'trixie · trixie-security', x: 445, y: 330, w: 270, h: 104 },
    { id: 'bookworm', kind: 'net:server', label: '{{host}}', sublabel: 'Debian 12 bookworm', x: 445, y: 90, w: 270, h: 104 },
    { id: 'backup', kind: 'net:database', label: 'Backup or snapshot', sublabel: 'before you start', x: 40, y: 90, w: 260, h: 104 },
    { id: 'trixie', kind: 'net:server', label: '{{host}}', sublabel: 'Debian 13 trixie', x: 860, y: 90, w: 260, h: 104 },
  ],
  edges: [
    { id: 'b', from: 'bookworm', to: 'backup', kind: 'net:flow', route: 'straight', text: 'back up first' },
    { id: 'm', from: 'mirror', to: 'bookworm', kind: 'net:flow', route: 'straight', text: 'debian.sources' },
    { id: 'u', from: 'bookworm', to: 'trixie', kind: 'net:flow', route: 'straight', text: 'apt full-upgrade' },
  ],
  steps: [
    { id: 'backup', title: 'Back up first', caption: 'The release notes describe no way back to bookworm, so the backup is your rollback.', actions: [{ do: 'packet', edge: 'b', label: 'backup' }] },
    { id: 'sources', title: 'Point APT at trixie', caption: 'One deb822 file lists trixie, trixie-updates and trixie-security; the old bookworm files go.', actions: [{ do: 'packet', edge: 'm', label: 'trixie' }] },
    { id: 'upgrade', title: 'Minimal, then full upgrade', caption: 'apt upgrade --without-new-pkgs, then apt full-upgrade, then a reboot into the new kernel.', actions: [{ do: 'packet', edge: 'u', label: 'Debian 13' }, { do: 'badge', target: 'trixie', text: 'rebooted', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
