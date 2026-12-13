import type { Scene } from '../../walkthroughs/types'

/** Firewalls wave: a pfSense baseline. Admins manage it over HTTPS from the LAN; WAN drops private and bogon sources and has nothing open; an encrypted backup is kept off the firewall. Network notation. */
export const pfsenseBaselineScene: Scene = {
  slug: 'guide-pfsense-baseline',
  title: 'A pfSense firewall baseline',
  summary: 'Named admins manage the firewall over HTTPS from the LAN, with SSH off or key-only. WAN drops traffic from private and bogon addresses and has nothing open to the firewall itself. An encrypted configuration backup is stored off the firewall.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  groups: [{ id: 'lan-zone', kind: 'trust-boundary', label: 'LAN {{lanIp}}/{{lanBits}}', x: 30, y: 30, w: 520, h: 420 }],
  nodes: [
    { id: 'admin', kind: 'net:client', label: '{{adminName}}', sublabel: 'HTTPS · SSH key', x: 70, y: 80, w: 200, h: 104 },
    { id: 'lan', kind: 'net:switch', label: 'LAN clients', sublabel: 'default pass rules', x: 70, y: 300, w: 200, h: 104 },
    { id: 'backup', kind: 'net:server', label: 'Backup store', sublabel: 'encrypted XML', x: 320, y: 300, w: 200, h: 104 },
    { id: 'fw', kind: 'net:firewall', label: '{{hostname}}', sublabel: 'pfSense', x: 600, y: 180, w: 200, h: 104 },
    { id: 'wan', kind: 'net:cloud', label: 'Internet (WAN)', sublabel: 'block private + bogon', x: 880, y: 180, w: 230, h: 104 },
  ],
  edges: [
    { id: 'admin-fw', from: 'admin', to: 'fw', kind: 'net:flow', fromSide: 'right', toSide: 'top', route: [[700, 132]], text: 'HTTPS' },
    { id: 'lan-fw', from: 'lan', to: 'fw', kind: 'net:link', fromSide: 'right', toSide: 'bottom', route: [[290, 352], [290, 440], [700, 440]] },
    { id: 'fw-backup', from: 'fw', to: 'backup', kind: 'net:flow', fromSide: 'left', toSide: 'right', route: [[560, 232], [560, 352]], text: 'config' },
    { id: 'wan-fw', from: 'wan', to: 'fw', kind: 'net:flow', fromSide: 'left', toSide: 'right', route: 'straight' },
  ],
  steps: [
    { id: 'manage', title: 'Managed from the LAN only', caption: 'Named admins use HTTPS from the LAN; the default password is gone and SSH is off or key-only.', actions: [{ do: 'packet', edge: 'admin-fw', label: 'HTTPS', at: 300 }] },
    { id: 'wan', title: 'WAN filters spoofed sources', caption: 'Traffic from private and bogon addresses arriving on WAN is dropped, and nothing on WAN reaches the firewall itself.', actions: [{ do: 'packet', edge: 'wan-fw', label: '10.x source', colour: 'rose', at: 300 }, { do: 'badge', target: 'fw', text: 'blocked', tone: 'fail', at: 1300 }] },
    { id: 'backup', title: 'Encrypted backup off the box', caption: 'The whole configuration is one XML file, downloaded encrypted and stored off the firewall.', actions: [{ do: 'packet', edge: 'fw-backup', label: 'config.xml', at: 300 }, { do: 'badge', target: 'backup', text: 'encrypted', tone: 'ok', at: 1300 }] },
  ],
  related: { walkthroughs: ['nat-port-forwarding'] },
}
