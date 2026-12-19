import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: a standalone FortiGate from FortiOS 7.2 to 7.6 along Fortinet's upgrade path, backup first. Generic notation. */
export const fortiosUpgradeScene: Scene = {
  slug: 'guide-fortios-upgrade',
  title: 'FortiOS 7.2 to 7.6 along the upgrade path',
  summary: 'Back up the configuration and image, move SSL VPN tunnel-mode users to IPsec, then let the FortiGate step through each version in the path to 7.6.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  nodes: [
    { id: 'fgt72', kind: 'net:firewall', label: '{{hostname}}', sublabel: 'FortiOS 7.2 · out of support', x: 40, y: 90, w: 280, h: 104 },
    { id: 'path', kind: 'net:server', label: 'Upgrade path', sublabel: 'each step from the Upgrade Path Tool', x: 445, y: 90, w: 270, h: 104 },
    { id: 'fgt76', kind: 'net:firewall', label: '{{hostname}}', sublabel: 'FortiOS 7.6', x: 860, y: 90, w: 260, h: 104 },
    { id: 'backup', kind: 'net:database', label: 'Backup and 7.2 image', sublabel: 'encrypted · off the FortiGate', x: 40, y: 320, w: 280, h: 104 },
    { id: 'users', kind: 'net:cloud', label: 'Remote users', sublabel: 'IPsec VPN, not SSL VPN tunnel mode', x: 860, y: 320, w: 260, h: 104 },
  ],
  edges: [
    { id: 'b', from: 'fgt72', to: 'backup', kind: 'net:flow', route: 'straight', text: 'back up first' },
    { id: 'p', from: 'fgt72', to: 'path', kind: 'net:flow', route: 'straight', text: 'step by step' },
    { id: 't', from: 'path', to: 'fgt76', kind: 'net:flow', route: 'straight', text: 'target' },
    { id: 'u', from: 'users', to: 'fgt76', kind: 'net:flow', route: 'straight', text: 'IPsec' },
  ],
  steps: [
    { id: 'backup', title: 'Back up and prepare', caption: 'Encrypted configuration backup and the current image off the box; remote users moved from SSL VPN tunnel mode to IPsec.', actions: [{ do: 'packet', edge: 'b', label: '.conf' }] },
    { id: 'path', title: 'Follow the upgrade path', caption: 'The FortiGate installs each version in the path, rebooting each time. Never bypass it.', actions: [{ do: 'packet', edge: 'p', label: 'step' }, { do: 'packet', edge: 't', label: '7.6' }] },
    { id: 'check', title: 'Check on 7.6', caption: 'Version, partitions and definitions checked; VPNs and traffic tested.', actions: [{ do: 'packet', edge: 'u', label: 'VPN' }, { do: 'badge', target: 'fgt76', text: '7.6', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
