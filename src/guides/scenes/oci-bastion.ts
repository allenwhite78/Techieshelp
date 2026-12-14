import type { Scene } from '../../walkthroughs/types'

/** G3 OCI Bastion: admin from an allowed IP reaches a private VM through a managed SSH session. Generic notation. */
export const ociBastionScene: Scene = {
  slug: 'guide-oci-bastion',
  title: 'OCI Bastion to a private VM',
  summary: 'An admin on an allowed IP opens a time-limited managed SSH session through OCI Bastion. The VM has no public IP; its subnet accepts SSH only from the bastion’s private endpoint.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'admins', kind: 'net:user', label: 'Admin', sublabel: '{{myIp}} · {{bastionGroup}}', x: 40, y: 200, w: 260, h: 104 },
    { id: 'bastion', kind: 'net:firewall', label: 'OCI Bastion', sublabel: '{{bastionName}} · allowlist', x: 420, y: 200, w: 260, h: 104 },
    { id: 'vm', kind: 'net:server', label: 'Private VM', sublabel: 'no public IP · Bastion plugin', x: 820, y: 200, w: 290, h: 104 },
    { id: 'private', kind: 'net:cloud', label: 'Private subnet', sublabel: 'TCP 22 from bastion only', x: 820, y: 40, w: 290, h: 104 },
    { id: 'vcn', kind: 'net:router', label: '{{vcnName}}', sublabel: 'NAT and service gateways', x: 820, y: 370, w: 290, h: 104 },
  ],
  edges: [
    { id: 'ssh', from: 'admins', to: 'bastion', kind: 'net:flow', route: 'straight', text: 'SSH' },
    { id: 'in', from: 'bastion', to: 'vm', kind: 'net:flow', route: 'straight', text: 'port 22' },
    { id: 'net', from: 'vm', to: 'vcn', kind: 'net:link', route: 'straight' },
  ],
  steps: [
    { id: 'allow', title: 'Only allowed addresses', caption: 'The bastion accepts connections only from its CIDR block allowlist.', actions: [{ do: 'packet', edge: 'ssh', label: 'session' }, { do: 'badge', target: 'bastion', text: 'allowlist', tone: 'ok', sticky: true, at: 700 }] },
    { id: 'reach', title: 'Into the private subnet', caption: 'The subnet’s only SSH rule is from the bastion’s private endpoint IP.', actions: [{ do: 'packet', edge: 'in', label: 'opc' }] },
    { id: 'expire', title: 'Sessions expire', caption: 'Each session lasts 30 to 180 minutes, then the key stops working.', actions: [{ do: 'badge', target: 'vm', text: 'TTL', tone: 'warn' }] },
  ],
  related: { walkthroughs: ['oci-vcn-packet-path'] },
}
