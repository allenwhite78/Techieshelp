import type { Scene } from '../../walkthroughs/types'

/** Firewalls wave: FortiGate administrative access only from the management network, by named admins with MFA, on non-standard ports; nothing on the WAN. Network notation. */
export const fortigateHardeningScene: Scene = {
  slug: 'guide-fortigate-hardening',
  title: 'FortiGate administrative access, hardened',
  summary: 'Named administrators with MFA manage the FortiGate from the management network on non-standard HTTPS and SSH ports. Every admin account has trusted hosts, and the internet-facing interface allows no administrative access at all.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  groups: [{ id: 'mgmt', kind: 'trust-boundary', label: 'Management network', x: 30, y: 30, w: 360, h: 420 }],
  nodes: [
    { id: 'admin', kind: 'net:client', label: '{{adminName}}', sublabel: 'MFA · trusted host', x: 90, y: 180, w: 240, h: 104 },
    { id: 'fgt', kind: 'net:firewall', label: '{{hostname}}', sublabel: 'HTTPS :{{httpsPort}} · SSH :{{sshPort}}', x: 470, y: 180, w: 240, h: 104 },
    { id: 'internet', kind: 'net:cloud', label: 'Internet ({{wanPort}})', sublabel: 'no admin access', x: 860, y: 180, w: 250, h: 104 },
  ],
  edges: [
    { id: 'admin-fgt', from: 'admin', to: 'fgt', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'HTTPS + MFA' },
    { id: 'net-fgt', from: 'internet', to: 'fgt', kind: 'net:flow', fromSide: 'left', toSide: 'right', route: 'straight' },
  ],
  steps: [
    { id: 'manage', title: 'Managed from one network', caption: 'Named admins with MFA log in from trusted hosts on the management network, on non-standard ports.', actions: [{ do: 'packet', edge: 'admin-fgt', label: 'login', at: 300 }] },
    { id: 'wan', title: 'Nothing on the WAN', caption: 'The internet-facing interface allows no administrative access, so login attempts from the internet get no answer.', actions: [{ do: 'packet', edge: 'net-fgt', label: ':443?', colour: 'rose', at: 300 }, { do: 'badge', target: 'internet', text: 'no answer', tone: 'fail', at: 1300 }] },
  ],
  related: { walkthroughs: ['zero-trust-request-path'] },
}
