import type { Scene } from '../../walkthroughs/types'

/** G3 Google Cloud VPC: admins reach private VMs through IAP; VMs go out through Cloud NAT and reach Google APIs privately. Generic notation. */
export const gcpVpcScene: Scene = {
  slug: 'guide-gcp-vpc',
  title: 'Google Cloud VPC with private subnets',
  summary: 'An admin connects through Identity-Aware Proxy, whose TCP forwarding range is the only source allowed on port 22. The VMs have no external IPs: they reach the internet through Cloud NAT and Google APIs through Private Google Access.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'iap', kind: 'net:user', label: 'Admin via IAP', sublabel: '35.235.240.0/20', x: 40, y: 200, w: 240, h: 104 },
    { id: 'subnet', kind: 'net:server', label: 'Private subnet', sublabel: '{{subnetRange}} · no external IPs', x: 440, y: 200, w: 270, h: 104 },
    { id: 'nat', kind: 'net:router', label: 'Cloud NAT', sublabel: '{{network}}-router', x: 860, y: 90, w: 250, h: 104 },
    { id: 'vpc', kind: 'net:server', label: 'Google APIs', sublabel: 'Private Google Access', x: 860, y: 310, w: 250, h: 104 },
  ],
  edges: [
    { id: 'ssh', from: 'iap', to: 'subnet', kind: 'net:flow', route: 'straight', text: 'TCP 22' },
    { id: 'out', from: 'subnet', to: 'nat', kind: 'net:flow', route: 'straight', text: 'outbound' },
    { id: 'api', from: 'subnet', to: 'vpc', kind: 'net:flow', route: 'straight', text: 'API calls' },
  ],
  steps: [
    { id: 'ssh', title: 'SSH only through IAP', caption: 'The one ingress rule allows TCP 22 from IAP’s range; everything else is denied by the implied deny ingress rule.', actions: [{ do: 'packet', edge: 'ssh', label: 'SSH' }, { do: 'badge', target: 'subnet', text: 'no public IPs', tone: 'ok', sticky: true, at: 800 }] },
    { id: 'nat', title: 'Out through Cloud NAT', caption: 'VMs without external IPs reach the internet for updates through Cloud NAT, which doesn’t accept inbound connections.', actions: [{ do: 'packet', edge: 'out', label: 'updates' }] },
    { id: 'api', title: 'Google APIs privately', caption: 'Private Google Access lets the same VMs call Google APIs such as Cloud Storage.', actions: [{ do: 'packet', edge: 'api', label: 'storage' }] },
  ],
  related: { walkthroughs: ['cloud-internet-to-private-vm'] },
}
