import type { Scene } from '../../walkthroughs/types'

/** Firewalls wave: a MikroTik RouterOS baseline. WinBox and SSH answer only the management network, admin is gone, MAC access and discovery are off, and the default firewall drops internet connection attempts. Network notation. */
export const mikrotikBaselineScene: Scene = {
  slug: 'guide-mikrotik-baseline',
  title: 'A MikroTik RouterOS baseline',
  summary: 'Your own admin account manages the router with WinBox or SSH from the management network only. Telnet, FTP, HTTP, the API, MAC access and neighbour discovery are off, and MikroTik’s default firewall drops connection attempts from the internet.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  groups: [{ id: 'mgmt', kind: 'trust-boundary', label: 'Management network {{mgmtSubnet}}', x: 30, y: 30, w: 400, h: 420 }],
  nodes: [
    { id: 'admin', kind: 'net:client', label: '{{adminName}}', sublabel: 'WinBox · SSH', x: 110, y: 180, w: 220, h: 104 },
    { id: 'router', kind: 'net:router', label: '{{routerName}}', sublabel: 'RouterOS 7 · default firewall', x: 520, y: 180, w: 240, h: 104 },
    { id: 'internet', kind: 'net:cloud', label: 'Internet', sublabel: 'no management access', x: 880, y: 180, w: 230, h: 104 },
  ],
  edges: [
    { id: 'admin-router', from: 'admin', to: 'router', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'WinBox / SSH' },
    { id: 'internet-router', from: 'internet', to: 'router', kind: 'net:flow', fromSide: 'left', toSide: 'right', route: 'straight' },
  ],
  steps: [
    { id: 'manage', title: 'Management from one network', caption: 'Your own account, limited to {{mgmtSubnet}}, manages the router; admin is removed and unused services are off.', actions: [{ do: 'packet', edge: 'admin-router', label: 'WinBox', at: 300 }, { do: 'badge', target: 'router', text: 'admin removed', tone: 'ok', at: 1200, sticky: true, place: 'top-left' }] },
    { id: 'internet', title: 'Nothing from the internet', caption: 'The default firewall drops new connections from the internet, so WinBox and SSH aren’t reachable from there.', actions: [{ do: 'packet', edge: 'internet-router', label: 'WinBox?', colour: 'rose', at: 300 }, { do: 'badge', target: 'internet', text: 'dropped', tone: 'fail', at: 1300 }] },
  ],
  related: { walkthroughs: ['nat-port-forwarding'] },
}
