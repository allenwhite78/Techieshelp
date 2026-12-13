import type { Scene } from '../../walkthroughs/types'

/** Firewalls wave: an office FortiGate to an AWS virtual private gateway over two IKEv2 tunnels with BGP; routes propagate into the VPC route table. Network notation. */
export const fortigateAwsVpnScene: Scene = {
  slug: 'guide-fortigate-aws-vpn',
  title: 'FortiGate to AWS over two tunnels with BGP',
  summary: 'The office FortiGate builds two IKEv2 tunnels to the AWS virtual private gateway, with BGP on each. The office LAN is advertised to AWS and propagated into the VPC route table, the VPC range comes back to the FortiGate, and if one tunnel drops BGP moves traffic to the other.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  groups: [
    { id: 'office', kind: 'trust-boundary', label: 'Office', x: 30, y: 30, w: 420, h: 420 },
    { id: 'aws', kind: 'trust-boundary', label: 'AWS VPC', x: 700, y: 30, w: 420, h: 420 },
  ],
  nodes: [
    { id: 'lan', kind: 'net:client', label: 'Office LAN', sublabel: '{{lanNet}}', x: 60, y: 180, w: 160, h: 104 },
    { id: 'fgt', kind: 'net:firewall', label: 'FortiGate', sublabel: 'ASN {{fgtAsn}}', x: 260, y: 180, w: 170, h: 104 },
    { id: 'tunnels', kind: 'net:cloud', label: 'Two IPsec tunnels', sublabel: 'IKEv2 · AES256 · SHA2-256 · DH14', x: 475, y: 320, w: 210, h: 104 },
    { id: 'vgw', kind: 'net:router', label: 'Virtual private gateway', sublabel: 'ASN {{awsAsn}}', x: 730, y: 180, w: 180, h: 104 },
    { id: 'vpc', kind: 'net:server', label: 'VPC workloads', sublabel: '{{vpcNet}}', x: 940, y: 180, w: 160, h: 104 },
    { id: 'cgw', kind: 'net:server', label: 'Customer gateway', sublabel: '{{fgtPublicIp}}', x: 730, y: 330, w: 180, h: 104 },
  ],
  edges: [
    { id: 'lan-fgt', from: 'lan', to: 'fgt', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 't1', from: 'fgt', to: 'vgw', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'tunnel 1 + BGP' },
    { id: 't2', from: 'fgt', to: 'vgw', kind: 'net:flow', fromSide: 'top', toSide: 'top', route: [[345, 112], [820, 112]], text: 'tunnel 2 + BGP' },
    { id: 'vgw-vpc', from: 'vgw', to: 'vpc', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
  ],
  steps: [
    { id: 'up', title: 'Two tunnels, both up', caption: 'The FortiGate brings up both tunnels with the same strong proposals AWS has been told to accept, and BGP runs over each.', actions: [{ do: 'packet', edge: 't1', label: 'BGP', at: 200 }, { do: 'packet', edge: 't2', label: 'BGP', at: 600 }] },
    { id: 'routes', title: 'Routes exchanged', caption: 'The office LAN is advertised to AWS and propagated into the VPC route table; the VPC range comes back to the FortiGate.', actions: [{ do: 'packet', edge: 'lan-fgt', label: 'traffic', at: 200 }, { do: 'packet', edge: 't1', label: 'to VPC', at: 800 }, { do: 'packet', edge: 'vgw-vpc', label: 'to VPC', at: 1400 }] },
    { id: 'failover', title: 'Failover', caption: 'If tunnel 1 drops, BGP withdraws its routes and traffic carries on over tunnel 2.', actions: [{ do: 'badge', target: 'fgt', text: 'tunnel 1 down', tone: 'warn', at: 200 }, { do: 'packet', edge: 't2', label: 'to VPC', at: 800 }] },
  ],
  related: { walkthroughs: ['bgp-route-propagation'] },
}
