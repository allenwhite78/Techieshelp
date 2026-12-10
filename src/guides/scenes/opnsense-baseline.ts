import type { Scene } from '../../walkthroughs/types'

/** G1 #7 OPNsense baseline: named admin with TOTP on LAN, nothing in from WAN, backups off the box. Network notation. */
export const opnsenseBaselineScene: Scene = {
  slug: 'guide-opnsense-baseline',
  title: 'A hardened OPNsense firewall',
  summary: 'Admins sign in on LAN with their own account and a TOTP token over HTTPS; nothing on WAN reaches the firewall; configuration backups are kept on and off the box.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 600 },
  groups: [{ id: 'lan', kind: 'zone', label: 'LAN', x: 20, y: 40, w: 420, h: 520 }],
  nodes: [
    { id: 'admin', kind: 'net:user', label: '{{adminUser}}', sublabel: 'own account', x: 60, y: 100, w: 170, h: 104 },
    { id: 'totp', kind: 'net:client', label: 'Authenticator app', sublabel: 'TOTP, 6 digits', x: 60, y: 300, w: 170, h: 104, hidden: true },
    { id: 'fw', kind: 'net:firewall', label: '{{hostname}}.{{domain}}', sublabel: '{{lanIp}} · HTTPS', x: 490, y: 200, w: 210, h: 110 },
    { id: 'internet', kind: 'net:cloud', label: 'Internet (WAN)', sublabel: 'inbound: blocked', x: 860, y: 100, w: 200, h: 104, hidden: true },
    { id: 'backup', kind: 'net:server', label: 'Off-box backup', sublabel: 'SFTP · Git · Nextcloud', x: 860, y: 400, w: 200, h: 104, hidden: true },
  ],
  edges: [
    { id: 'admin-fw', from: 'admin', to: 'fw', kind: 'net:flow', route: 'straight', text: 'HTTPS sign-in' },
    { id: 'totp-admin', from: 'totp', to: 'admin', kind: 'net:link', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'net-fw', from: 'internet', to: 'fw', kind: 'net:flow', route: 'straight', text: 'to web GUI / SSH', hidden: true },
    { id: 'fw-backup', from: 'fw', to: 'backup', kind: 'net:flow', route: 'straight', text: 'encrypted config', hidden: true },
  ],
  steps: [
    { id: 'current', title: 'Backed up and up to date', caption: 'An encrypted backup is taken first, then the latest firmware installed from System ‣ Firmware.', actions: [{ do: 'badge', target: 'fw', text: 'firmware ✓', tone: 'ok', sticky: true }] },
    { id: 'admin', title: 'Named admins, HTTPS only', caption: 'Each admin has their own account in the admins group and manages the firewall over HTTPS with a session timeout. Root is kept for emergencies.', actions: [{ do: 'packet', edge: 'admin-fw', label: 'HTTPS' }] },
    { id: 'totp', title: 'Two-factor sign-in', caption: 'The web GUI checks a TOTP token as well as the password, tested in the Tester before it was switched on.', actions: [{ do: 'show', target: ['totp', 'totp-admin'] }, { do: 'packet', edge: 'admin-fw', label: 'token + password', at: 600 }, { do: 'badge', target: 'admin', text: '2FA ✓', tone: 'ok', sticky: true, at: 1500 }] },
    { id: 'wan', title: 'Nothing in from WAN', caption: 'Inbound traffic is blocked unless a rule allows it, and no WAN rule reaches the firewall itself. Remote admin goes through a VPN.', actions: [{ do: 'show', target: ['internet', 'net-fw'] }, { do: 'packet', edge: 'net-fw', label: 'probe', colour: 'rose' }, { do: 'badge', target: 'fw', text: 'blocked', tone: 'fail', at: 1300 }] },
    { id: 'backup', title: 'Backups off the box', caption: 'Configuration history stays on the firewall and an encrypted copy goes to SFTP, Git or Nextcloud.', actions: [{ do: 'show', target: ['backup', 'fw-backup'] }, { do: 'packet', edge: 'fw-backup', label: 'config.xml', colour: 'lime' }] },
  ],
  related: { walkthroughs: ['nat-port-forwarding'] },
}
