import type { Scene } from '../../walkthroughs/types'

/** Linux wave batch 2: admins reach tagged servers over Tailscale under grants and Tailscale SSH; others are denied; public SSH is closed. Network notation, no vendor logos. */
export const tailscaleAdminScene: Scene = {
  slug: 'guide-tailscale-admin',
  title: 'Remote admin over Tailscale',
  summary: 'Servers join the tailnet tagged tag:server. The policy file grants the admins group SSH and HTTPS to tag:server and nothing else, Tailscale SSH asks admins to sign in again with the identity provider, and the server’s firewall no longer accepts SSH from the internet.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  nodes: [
    { id: 'admin', kind: 'net:user', label: 'Admin laptop', sublabel: 'group:admins', x: 40, y: 60, w: 200, h: 104 },
    { id: 'member', kind: 'net:client', label: 'Other staff laptop', sublabel: 'autogroup:member', x: 40, y: 300, w: 200, h: 104 },
    { id: 'policy', kind: 'net:server', label: 'Tailnet policy', sublabel: 'grants · tagOwners · ssh', x: 470, y: 30, w: 220, h: 90 },
    { id: 'server', kind: 'net:server', label: '{{serverName}}', sublabel: 'tag:server · Tailscale SSH', x: 880, y: 180, w: 220, h: 104 },
    { id: 'firewall', kind: 'net:firewall', label: 'ufw', sublabel: '22 only on tailscale0', x: 640, y: 180, w: 170, h: 104 },
    { id: 'internet', kind: 'net:cloud', label: 'Internet scanners', sublabel: 'port 22', x: 470, y: 360, w: 200, h: 90, hidden: true },
  ],
  edges: [
    { id: 'admin-fw', from: 'admin', to: 'firewall', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: [[420, 112], [420, 232]], text: 'WireGuard' },
    { id: 'fw-srv', from: 'firewall', to: 'server', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'member-fw', from: 'member', to: 'firewall', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: [[420, 352], [420, 252]], hidden: true },
    { id: 'net-fw', from: 'internet', to: 'firewall', kind: 'net:flow', fromSide: 'right', toSide: 'bottom', route: [[725, 405]], hidden: true },
  ],
  steps: [
    { id: 'grant', title: 'Admins are granted SSH and HTTPS', caption: 'The policy grants group:admins tcp:22 and tcp:443 on tag:server. Tailscale SSH asks the admin to sign in again before the session starts.', actions: [{ do: 'packet', edge: 'admin-fw', label: 'ssh', at: 200 }, { do: 'packet', edge: 'fw-srv', label: 'ssh', at: 1000 }, { do: 'badge', target: 'server', text: 'signed in', tone: 'ok', at: 1800 }] },
    { id: 'deny', title: 'Everyone else is denied', caption: 'Other staff are only granted their own devices, so their traffic to the server is dropped.', actions: [{ do: 'show', target: ['member', 'member-fw'] }, { do: 'packet', edge: 'member-fw', label: 'ssh', colour: 'rose', at: 400 }, { do: 'badge', target: 'member', text: 'no grant', tone: 'fail', at: 1500 }] },
    { id: 'closed', title: 'Port 22 closed to the internet', caption: 'ufw only allows SSH on the tailscale0 interface, so internet-wide scans find nothing.', actions: [{ do: 'show', target: ['internet', 'net-fw'] }, { do: 'packet', edge: 'net-fw', label: 'SYN :22', colour: 'rose', at: 400 }, { do: 'badge', target: 'internet', text: 'timed out', tone: 'fail', at: 1500 }] },
  ],
  related: { walkthroughs: ['vpn-vs-ztna'] },
}
