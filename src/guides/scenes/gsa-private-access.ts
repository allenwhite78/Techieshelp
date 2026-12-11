import type { Scene } from '../../walkthroughs/types'

/** G2 Private Access: the client sends app traffic to Global Secure Access, which reaches internal apps through outbound-only connectors. */
export const gsaPrivateAccessScene: Scene = {
  slug: 'guide-gsa-private-access',
  title: 'Private Access without a VPN',
  summary: 'The Global Secure Access client on a pilot user’s device sends traffic for published internal names to Microsoft’s edge. Private network connectors inside the network, which only connect outbound, carry it to the internal app.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 460 },
  nodes: [
    { id: 'users', kind: 'azure:devices', label: '{{pilotGroup}}', sublabel: 'Global Secure Access client', x: 40, y: 170, w: 250, h: 104 },
    { id: 'gsa', kind: 'net:cloud', label: 'Global Secure Access', sublabel: 'Quick Access', x: 330, y: 170, w: 240, h: 104 },
    { id: 'connector', kind: 'net:server', label: 'Connectors', sublabel: '{{connectorGroup}}', x: 610, y: 170, w: 230, h: 104 },
    { id: 'app', kind: 'net:server', label: '{{appFqdn}}', sublabel: 'ports {{appPorts}}', x: 880, y: 170, w: 230, h: 104 },
  ],
  edges: [
    { id: 'tunnel', from: 'users', to: 'gsa', kind: 'net:flow', route: 'straight', text: 'tunnel' },
    { id: 'outbound', from: 'connector', to: 'gsa', kind: 'net:flow', route: 'straight', text: 'outbound 443' },
    { id: 'deliver', from: 'connector', to: 'app', kind: 'net:flow', route: 'straight', text: 'internal' },
  ],
  steps: [
    { id: 'connectors', title: 'Connectors dial out', caption: 'Connectors make outbound connections to Microsoft, so no inbound ports open.', actions: [{ do: 'packet', edge: 'outbound', label: 'register' }] },
    { id: 'client', title: 'The client captures app traffic', caption: 'Traffic for the published names and ports goes to Global Secure Access, not the internet.', actions: [{ do: 'packet', edge: 'tunnel', label: 'request', colour: 'lime' }] },
    { id: 'app', title: 'Delivered inside', caption: 'A connector forwards the request to the internal app.', actions: [{ do: 'packet', edge: 'deliver', label: 'request', colour: 'lime' }, { do: 'badge', target: 'app', text: 'no VPN', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['vpn-vs-ztna'] },
}
