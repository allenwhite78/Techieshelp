import type { Scene } from '../types'

/**
 * No. 76 (handoff part 2 §3.3): an AWS Transit Gateway hub with on-premises over Direct Connect and VPN. Attachments,
 * route table association and propagation, segmentation with separate route tables, a Direct Connect gateway with a
 * transit virtual interface, and a Site-to-Site VPN as backup. Official AWS Architecture Icons; addresses are
 * illustrative RFC 1918.
 */
const N = { w: 150, h: 104 }
export const awsTransitGatewayHub: Scene = {
  slug: 'aws-transit-gateway-hub',
  title: 'AWS Transit Gateway hub with Direct Connect and VPN',
  summary: 'How AWS Transit Gateway replaces a mesh of VPC peerings with one hub: attachments, route tables that separate prod from dev, on-premises over Direct Connect, and a VPN that takes over when the circuit fails.',
  category: 'cloud-infrastructure',
  notation: 'aws',
  canvas: { w: 1200, h: 700 },
  groups: [
    { id: 'prod', kind: 'aws:grp-vpc', label: 'Prod VPC 10.1.0.0/16', x: 20, y: 30, w: 300, h: 190 },
    { id: 'dev', kind: 'aws:grp-vpc', label: 'Dev VPC 10.2.0.0/16', x: 20, y: 470, w: 300, h: 190 },
    { id: 'shared', kind: 'aws:grp-vpc', label: 'Shared services VPC 10.0.0.0/16', x: 880, y: 30, w: 300, h: 190 },
    { id: 'dc', kind: 'aws:grp-data-center', label: 'Data centre 192.168.0.0/16', x: 880, y: 470, w: 300, h: 190 },
  ],
  nodes: [
    { id: 'p', kind: 'aws:ec2', label: 'Payments app', x: 95, y: 80, ...N },
    { id: 'd', kind: 'aws:ec2', label: 'Test app', x: 95, y: 520, ...N },
    { id: 's', kind: 'aws:ec2', label: 'Directory and DNS', x: 955, y: 80, ...N },
    { id: 'tgw', kind: 'aws:transit-gateway', label: 'Transit gateway', x: 520, y: 290, w: 160, h: 110 },
    { id: 'dx', kind: 'aws:direct-connect', label: 'Direct Connect', sublabel: 'via DX gateway', x: 600, y: 520, ...N, hidden: true },
    { id: 'vpn', kind: 'aws:site-to-site-vpn', label: 'Backup VPN', x: 420, y: 520, ...N, hidden: true },
    { id: 'cgw', kind: 'aws:customer-gateway', label: 'Edge router', x: 955, y: 520, ...N },
  ],
  edges: [
    { id: 'p-t', from: 'p', to: 'tgw', kind: 'net:flow', fromSide: 'right', toSide: 'top', offset: [0, -30] },
    { id: 's-t', from: 's', to: 'tgw', kind: 'net:flow', fromSide: 'left', toSide: 'top', offset: [0, 30] },
    { id: 'd-t', from: 'd', to: 'tgw', kind: 'net:flow', fromSide: 'right', toSide: 'left' },
    { id: 't-dx', from: 'tgw', to: 'dx', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', offset: [30, 0], hidden: true },
    { id: 'dx-c', from: 'dx', to: 'cgw', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', offset: -20, hidden: true },
    { id: 't-v', from: 'tgw', to: 'vpn', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', offset: [-30, 0], hidden: true },
    { id: 'v-c', from: 'vpn', to: 'cgw', kind: 'net:flow', fromSide: 'bottom', toSide: 'bottom', route: [[495, 680], [1030, 680]], text: 'IPsec over internet', hidden: true },
  ],
  steps: [
    {
      id: 'mesh', title: 'Peering doesn’t scale',
      caption: 'VPC peering connects two VPCs and isn’t transitive, so ten VPCs need up to 45 peerings, each with its own routes. A transit gateway is a regional router that every network attaches to once.',
      actions: [{ do: 'highlight', target: 'tgw', colour: 'violet' }],
    },
    {
      id: 'attach', title: 'Attachments',
      caption: 'Each VPC connects with an attachment, which places a network interface in chosen subnets. VPC route tables send other networks’ ranges, such as 10.0.0.0/8, to the transit gateway.',
      actions: [{ do: 'packet', edge: 'p-t', label: 'attach' }, { do: 'packet', edge: 's-t', label: 'attach' }, { do: 'packet', edge: 'd-t', label: 'attach' }],
    },
    {
      id: 'tables', title: 'Association and propagation',
      caption: 'Each attachment is associated with one transit gateway route table, which decides where its traffic can go. Attachments propagate their own ranges into the tables that should be able to reach them.',
      actions: [{ do: 'badge', target: 'tgw', text: 'Prod table · Dev table' }, { do: 'packet', edge: 'p-t', label: '10.1.0.0/16', reverse: true, at: 900 }],
    },
    {
      id: 'shared', title: 'Prod reaches shared services',
      caption: 'The prod table holds the shared services range, so the payments app reaches directory and DNS servers through the hub. Replies come back the same way, because the shared table holds prod’s range too.',
      actions: [{ do: 'packet', edge: 'p-t', label: '→ 10.0.0.10' }, { do: 'packet', edge: 's-t', label: '→ 10.0.0.10', reverse: true, at: 1000 }, { do: 'badge', target: 's', text: 'Reached', tone: 'ok', at: 1900 }],
    },
    {
      id: 'segment', title: 'Dev can’t reach prod',
      caption: 'Dev is associated with its own table, which has shared services and on-premises routes but not prod’s. A packet from dev to 10.1.0.0/16 finds no route and is dropped: segmentation without separate hubs.',
      actions: [{ do: 'packet', edge: 'd-t', label: '→ 10.1.0.5', colour: 'rose' }, { do: 'badge', target: 'd', text: 'No route to prod', tone: 'fail', at: 1000 }],
    },
    {
      id: 'dx', title: 'On-premises over Direct Connect',
      caption: 'A Direct Connect connection reaches the transit gateway through a Direct Connect gateway and a transit virtual interface. BGP advertises the data centre’s 192.168.0.0/16 into the transit gateway, and AWS ranges back.',
      actions: [{ do: 'show', target: 'dx' }, { do: 'draw', edge: 't-dx', at: 300 }, { do: 'draw', edge: 'dx-c', at: 500 }, { do: 'packet', edge: 'dx-c', label: 'BGP', reverse: true, colour: 'violet', at: 800 }, { do: 'packet', edge: 't-dx', label: '→ 192.168.1.20', at: 1600 }],
    },
    {
      id: 'vpn', title: 'A VPN as backup',
      caption: 'A Site-to-Site VPN attachment advertises the same range. For the same prefix, the transit gateway prefers routes from Direct Connect over VPN, so the VPN carries traffic only if Direct Connect fails.',
      actions: [{ do: 'show', target: 'vpn' }, { do: 'draw', edge: 't-v', at: 300 }, { do: 'draw', edge: 'v-c', at: 500 }, { do: 'badge', target: 'dx', text: 'Circuit down', tone: 'fail', at: 1000 }, { do: 'packet', edge: 't-v', label: 'failover', colour: 'amber', at: 1500 }, { do: 'packet', edge: 'v-c', at: 2100 }],
    },
    {
      id: 'cost', title: 'Pay per attachment and gigabyte',
      caption: 'Transit gateways are charged per attachment hour and per GB processed. Many designs add an inspection VPC with a firewall so traffic between segments is checked as well as routed.',
      actions: [{ do: 'highlight', target: 'tgw', colour: 'amber' }],
    },
  ],
  transcript: 'AWS Transit Gateway as documented by AWS: VPC, VPN and Direct Connect gateway attachments; route table association and propagation; segmentation with multiple route tables; Direct Connect gateways with transit virtual interfaces; and route evaluation that prefers Direct Connect gateway routes to Site-to-Site VPN routes for the same prefix. Explained in our own words with official AWS Architecture Icons; addresses are illustrative.',
  related: { tools: ['cidr-subnet-planner', 'address-overlap-checker', 'vpn-tunnel-builder'], articles: ['route-summarisation-explained', 'cloud-egress-costs-aws-azure'], walkthroughs: ['cloud-private-connectivity', 'bgp-route-propagation', 'azure-virtual-wan-expressroute'] },
}
