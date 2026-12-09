import type { Scene } from '../types'

/**
 * No. 103 (handoff part 2 §3.6): an OCI VCN packet path. Regional public and private subnets, route tables per
 * subnet, the internet gateway, security lists and network security groups combined, stateful and stateless rules,
 * a NAT gateway for private outbound traffic, and a service gateway to Oracle services. ArchiMate (no vendor icons);
 * addresses are illustrative RFC 1918.
 */
export const ociVcnPacketPath: Scene = {
  slug: 'oci-vcn-packet-path',
  title: 'OCI VCN packet path',
  summary: 'Follow packets through an Oracle Cloud virtual cloud network: public and private subnets, route tables, the internet gateway, security lists and NSGs working together, a NAT gateway, and a service gateway to Object Storage.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 680 },
  groups: [
    { id: 'vcn', kind: 'archimate:grouping', label: 'VCN 10.0.0.0/16 (uk-london-1)', x: 160, y: 150, w: 880, h: 510 },
    { id: 'pub', kind: 'archimate:grouping', label: 'Public subnet 10.0.1.0/24', x: 190, y: 300, w: 380, h: 330 },
    { id: 'priv', kind: 'archimate:grouping', label: 'Private subnet 10.0.2.0/24', x: 630, y: 300, w: 380, h: 330 },
  ],
  nodes: [
    { id: 'user', kind: 'archimate:business-actor', label: 'Customer', x: 20, y: 30, w: 160, h: 70 },
    { id: 'igw', kind: 'archimate:technology-interface', label: 'Internet gateway', x: 280, y: 180, w: 190, h: 70 },
    { id: 'natgw', kind: 'archimate:technology-interface', label: 'NAT gateway', x: 560, y: 180, w: 170, h: 70, hidden: true },
    { id: 'sgw', kind: 'archimate:technology-interface', label: 'Service gateway', x: 800, y: 180, w: 190, h: 70, hidden: true },
    { id: 'os', kind: 'archimate:technology-service', label: 'Object Storage', sublabel: 'Oracle Services Network', x: 1050, y: 30, w: 140, h: 90, hidden: true },
    { id: 'lb', kind: 'archimate:node', label: 'Load balancer', sublabel: '10.0.1.10 + public IP', x: 260, y: 380, w: 220, h: 80 },
    { id: 'app', kind: 'archimate:device', label: 'App instance', sublabel: '10.0.2.20, no public IP', x: 710, y: 380, w: 220, h: 80 },
    { id: 'rules', kind: 'archimate:constraint', label: 'Security list + NSG rules', x: 710, y: 520, w: 220, h: 80, hidden: true },
  ],
  edges: [
    { id: 'u-i', from: 'user', to: 'igw', kind: 'archimate:flow', fromSide: 'right', toSide: 'top' },
    { id: 'i-lb', from: 'igw', to: 'lb', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'lb-app', from: 'lb', to: 'app', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'TCP 8080' },
    { id: 'app-nat', from: 'app', to: 'natgw', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', offset: [-40, 0], hidden: true },
    { id: 'app-sgw', from: 'app', to: 'sgw', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', offset: [40, 0], hidden: true },
    { id: 'sgw-os', from: 'sgw', to: 'os', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', hidden: true },
    { id: 'r-app', from: 'rules', to: 'app', kind: 'archimate:association', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'vcn', title: 'A VCN with regional subnets',
      caption: 'A virtual cloud network (VCN) is a private network in one OCI region. Its subnets are usually regional, spanning the region’s availability domains. Each subnet has its own route table and security lists.',
      actions: [{ do: 'highlight', target: ['pub', 'priv'], colour: 'violet' }],
    },
    {
      id: 'public', title: 'Public vs private subnets',
      caption: 'A subnet is created public or private. In a private subnet, VNICs can’t have public IPs at all. The public subnet’s route table sends 0.0.0.0/0 to the internet gateway.',
      actions: [{ do: 'badge', target: 'lb', text: '0.0.0.0/0 → internet gateway', tone: 'ok', sticky: true }, { do: 'badge', target: 'app', text: 'Private: no public IP', tone: 'ok', sticky: true, at: 600 }],
    },
    {
      id: 'inbound', title: 'In through the internet gateway',
      caption: 'A customer’s HTTPS request reaches the load balancer’s public IP through the internet gateway. The load balancer then forwards it to the app instance on its private IP.',
      actions: [{ do: 'packet', edge: 'u-i', label: 'HTTPS' }, { do: 'packet', edge: 'i-lb', at: 900 }, { do: 'packet', edge: 'lb-app', label: 'TCP 8080', at: 1600 }],
    },
    {
      id: 'rules', title: 'Security lists and NSGs combine',
      caption: 'Two kinds of rules apply: security lists on the subnet and network security groups (NSGs) on the VNIC. A packet is allowed if any rule in either allows it. The app’s NSG allows 8080 from the load balancer’s NSG.',
      actions: [{ do: 'show', target: ['rules', 'r-app'] }, { do: 'badge', target: 'rules', text: 'Allow 8080 from LB NSG', tone: 'ok', at: 600 }],
    },
    {
      id: 'state', title: 'Stateful by default',
      caption: 'Rules are stateful unless you mark them stateless, so replies are allowed automatically. Stateless rules, sometimes used for high-volume traffic, need matching rules for the return traffic.',
      actions: [{ do: 'packet', edge: 'lb-app', label: 'reply', reverse: true, colour: 'lime' }],
    },
    {
      id: 'nat', title: 'Out through a NAT gateway',
      caption: 'The app needs OS updates from the internet. The private subnet’s route table sends 0.0.0.0/0 to a NAT gateway, which lets it start connections out, but nothing can connect in.',
      actions: [{ do: 'show', target: 'natgw' }, { do: 'draw', edge: 'app-nat', at: 300 }, { do: 'packet', edge: 'app-nat', label: 'updates', at: 600 }],
    },
    {
      id: 'sgw', title: 'Oracle services without the internet',
      caption: 'Backups go to Object Storage. A service gateway lets the private subnet reach Oracle services over Oracle’s network, using a route rule for the region’s Oracle Services Network instead of the internet.',
      actions: [{ do: 'show', target: ['sgw', 'os'] }, { do: 'draw', edge: 'app-sgw', at: 300 }, { do: 'draw', edge: 'sgw-os', at: 500 }, { do: 'packet', edge: 'app-sgw', label: 'backup', at: 700 }, { do: 'packet', edge: 'sgw-os', at: 1300 }],
    },
  ],
  transcript: 'Oracle Cloud Infrastructure networking as documented by Oracle: VCNs, regional public and private subnets (VNICs in private subnets can’t have public IPs), route tables, internet gateways, security lists and network security groups (the union of their rules applies), stateful and stateless rules, NAT gateways and service gateways to the Oracle Services Network. Drawn in ArchiMate rather than vendor icons; addresses are illustrative.',
  related: { tools: ['cidr-subnet-planner', 'firewall-rule-translator'], articles: ['firewall-rule-syntax-iptables-asa-nsg-aws'], walkthroughs: ['cloud-internet-to-private-vm', 'aws-vpc-packet-path', 'oci-fastconnect-drg'] },
}
