import type { Scene } from '../../walkthroughs/types'

/** G3 core: an internal app published through Cloudflare Tunnel with Access in front. Outbound-only connector; no inbound ports. Network notation, no vendor logos. */
const N = { w: 180, h: 104 }
export const cloudflareTunnelScene: Scene = {
  slug: 'guide-cloudflare-tunnel',
  title: 'An internal app behind Cloudflare Tunnel and Access',
  summary: 'cloudflared on an internal server opens outbound-only connections to Cloudflare. A visitor to the app’s hostname signs in through Cloudflare Access first; only then does Cloudflare send the request down the tunnel to the app. The firewall allows no inbound traffic.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 460 },
  groups: [{ id: 'site', kind: 'trust-boundary', label: 'Your network', x: 720, y: 30, w: 410, h: 400 }],
  nodes: [
    { id: 'user', kind: 'net:user', label: 'Staff member', sublabel: '{{subdomain}}.{{domain}}', x: 30, y: 180, ...N },
    { id: 'cloudflare', kind: 'net:cloud', label: 'Cloudflare', sublabel: 'tunnel {{tunnelName}}', x: 330, y: 60, ...N },
    { id: 'access', kind: 'net:certificate', label: 'Access policy', sublabel: 'allow: {{group}}', x: 330, y: 300, ...N, hidden: true },
    { id: 'firewall', kind: 'net:firewall', label: 'Firewall', sublabel: 'no inbound', x: 600, y: 180, w: 100, h: 104 },
    { id: 'connector', kind: 'net:server', label: 'cloudflared', sublabel: 'service', x: 760, y: 60, ...N, hidden: true },
    { id: 'app', kind: 'net:server', label: 'Internal app', sublabel: '{{serviceUrl}}', x: 760, y: 300, ...N },
    { id: 'server', kind: 'net:server', label: 'Server', sublabel: 'no public IP', x: 960, y: 180, w: 150, h: 104 },
  ],
  edges: [
    { id: 'c-cf', from: 'connector', to: 'cloudflare', kind: 'net:flow', fromSide: 'left', toSide: 'right', route: 'straight', text: 'outbound only', hidden: true },
    { id: 'u-cf', from: 'user', to: 'cloudflare', kind: 'net:flow', fromSide: 'right', toSide: 'left', text: 'HTTPS', hidden: true },
    { id: 'cf-access', from: 'cloudflare', to: 'access', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'c-app', from: 'connector', to: 'app', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    { id: 'tunnel', title: 'Outbound only', caption: 'cloudflared runs as a service on the server and connects out to Cloudflare. The firewall allows no inbound traffic at all.', actions: [{ do: 'show', target: ['connector', 'c-cf'] }, { do: 'packet', edge: 'c-cf', label: 'connect', at: 400 }, { do: 'badge', target: 'cloudflare', text: 'Healthy', tone: 'ok', sticky: true, at: 1200 }] },
    { id: 'access', title: 'Access first', caption: 'An Access application for the hostname denies everyone by default and allows only {{group}}. It exists before anything is published.', actions: [{ do: 'show', target: ['access', 'cf-access'] }] },
    { id: 'visit', title: 'Sign in, then the app', caption: 'A visitor signs in through Access; only then does Cloudflare send the request down the existing tunnel to {{serviceUrl}}.', actions: [{ do: 'show', target: ['u-cf', 'c-app'] }, { do: 'packet', edge: 'u-cf', label: 'GET', at: 300 }, { do: 'packet', edge: 'cf-access', label: 'sign in', colour: 'amber', at: 900 }, { do: 'packet', edge: 'c-cf', label: 'request', reverse: true, colour: 'lime', at: 1600 }, { do: 'packet', edge: 'c-app', label: 'request', colour: 'lime', at: 2200 }] },
  ],
  related: {},
}
