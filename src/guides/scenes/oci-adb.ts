import type { Scene } from '../../walkthroughs/types'

/** G3 OCI Always Free Autonomous Database: Python app with the wallet from an allowed IP. Generic notation. */
export const ociAdbScene: Scene = {
  slug: 'guide-oci-adb',
  title: 'OCI Always Free Autonomous AI Database',
  summary: 'A Python app on an allowed IP connects with an instance wallet as an application user. The database’s access control list and mTLS requirement refuse everything else.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'you', kind: 'net:client', label: 'Python app', sublabel: '{{myIp}} · {{appUser}}', x: 40, y: 200, w: 260, h: 104 },
    { id: 'wallet', kind: 'net:certificate', label: 'Instance wallet', sublabel: 'mode 600', x: 40, y: 380, w: 260, h: 104 },
    { id: 'acl', kind: 'net:firewall', label: 'Access control list', sublabel: '{{myIp}} · mTLS only', x: 420, y: 200, w: 260, h: 104 },
    { id: 'db', kind: 'net:database', label: '{{dbName}}', sublabel: 'Always Free · 20 GB', x: 820, y: 200, w: 290, h: 104 },
  ],
  edges: [
    { id: 'conn', from: 'you', to: 'acl', kind: 'net:flow', route: 'straight', text: 'mTLS' },
    { id: 'in', from: 'acl', to: 'db', kind: 'net:flow', route: 'straight', text: 'allowed' },
    { id: 'w', from: 'wallet', to: 'you', kind: 'net:link', route: 'straight' },
  ],
  steps: [
    { id: 'acl', title: 'Allowed IPs and mTLS', caption: 'Only listed addresses can reach the endpoint, and only with the wallet.', actions: [{ do: 'packet', edge: 'conn', label: 'wallet' }, { do: 'badge', target: 'acl', text: 'mTLS only', tone: 'ok', sticky: true, at: 700 }] },
    { id: 'user', title: 'An app user, not ADMIN', caption: 'The app connects as {{appUser}} with CONNECT and a quota on DATA.', actions: [{ do: 'packet', edge: 'in', label: '{{appUser}}' }] },
    { id: 'idle', title: 'Use it or it stops', caption: 'Always Free databases stop after 7 days inactive and may be reclaimed after 90.', actions: [{ do: 'badge', target: 'db', text: '7-day stop', tone: 'warn' }] },
  ],
  related: { walkthroughs: ['oci-autonomous-database'] },
}
