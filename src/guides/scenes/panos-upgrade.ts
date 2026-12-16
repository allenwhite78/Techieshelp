import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: a standalone Palo Alto Networks firewall moves from PAN-OS 11.1 or 11.2 to 12.1. Generic notation. */
export const panosUpgradeScene: Scene = {
  slug: 'guide-panos-upgrade',
  title: 'PAN-OS 11.1 or 11.2 to 12.1',
  summary: 'The configuration is exported off the firewall, content is updated, PAN-OS 12.1 is downloaded and installed, and traffic, User-ID and certificates are checked after the reboot.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'notes', kind: 'net:client', label: 'Release notes', sublabel: 'upgrade/downgrade considerations', x: 40, y: 60, w: 270, h: 104 },
    { id: 'fw', kind: 'net:firewall', label: '{{fw}}', sublabel: 'PAN-OS 11.1 / 11.2 · EoL May 2027', x: 445, y: 200, w: 270, h: 104 },
    { id: 'backup', kind: 'net:server', label: 'Config export', sublabel: 'running-config.xml off the firewall', x: 40, y: 340, w: 270, h: 104 },
    { id: 'new', kind: 'net:firewall', label: 'PAN-OS 12.1', sublabel: 'supported to Aug 2028', x: 860, y: 200, w: 260, h: 104 },
  ],
  edges: [
    { id: 'b', from: 'fw', to: 'backup', kind: 'net:flow', route: 'straight', text: 'export config' },
    { id: 'r', from: 'notes', to: 'fw', kind: 'net:flow', route: 'straight', text: 'review' },
    { id: 'u', from: 'fw', to: 'new', kind: 'net:flow', route: 'straight', text: 'content, then PAN-OS' },
  ],
  steps: [
    { id: 'prep', title: 'Review and back up', caption: 'Read the considerations for 12.1, then export a named configuration snapshot and keep it off the firewall.', actions: [{ do: 'packet', edge: 'r', label: 'notes' }, { do: 'packet', edge: 'b', label: 'backup' }] },
    { id: 'up', title: 'Content, then PAN-OS', caption: 'Install the latest content, then download and install 12.1 and reboot.', actions: [{ do: 'packet', edge: 'u', label: '12.1' }] },
    { id: 'check', title: 'Check it works', caption: 'New sessions in the Session Browser, User-ID mappings back, certificates at Security Level 2.', actions: [{ do: 'badge', target: 'new', text: '12.1', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
