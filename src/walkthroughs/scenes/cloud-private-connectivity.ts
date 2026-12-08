import { comparisonScene, type PaneDef } from '../comparison'
import type { Action } from '../types'

/**
 * X5 (handoff part 2 §3.1): private connectivity from on-premises in four clouds: Direct Connect, ExpressRoute,
 * Cloud Interconnect and FastConnect. ArchiMate with real names: the physical link is a Communication Network, the
 * meeting point a Location, the BGP session a Technology Interface, gateways and networks Nodes. Checked against
 * each vendor's documentation (see the transcript). Names and addresses are fictional.
 */
const B = { w: 170, h: 56 }
type P = { link: string; loc: string; vif: string; gw: string; net: string; vpn: string }
const pane = (o: P): PaneDef => ({
  nodes: [
    { id: 'dc', kind: 'archimate:node', label: 'On-premises router', x: 10, y: 30, ...B },
    { id: 'link', kind: 'archimate:communication-network', label: o.link, x: 215, y: 30, ...B, hidden: true },
    { id: 'loc', kind: 'archimate:location', label: o.loc, x: 420, y: 30, ...B, hidden: true },
    { id: 'vif', kind: 'archimate:technology-interface', label: o.vif, x: 420, y: 150, ...B, hidden: true },
    { id: 'gw', kind: 'archimate:node', label: o.gw, x: 420, y: 270, ...B, hidden: true },
    { id: 'net', kind: 'archimate:node', label: o.net, x: 215, y: 270, ...B },
    { id: 'vpn', kind: 'archimate:communication-network', label: o.vpn, x: 10, y: 270, ...B, hidden: true },
  ],
  edges: [
    { id: 'e-link', from: 'dc', to: 'link', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-loc', from: 'link', to: 'loc', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-loc-vif', from: 'loc', to: 'vif', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'e-vif', from: 'vif', to: 'gw', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'e-gw', from: 'gw', to: 'net', kind: 'archimate:flow', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'e-vpn1', from: 'dc', to: 'vpn', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'e-vpn2', from: 'vpn', to: 'net', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
})

const why: Action[] = [{ do: 'highlight', target: ['dc', 'net'] }]
const physical: Action[] = [{ do: 'show', target: 'link' }, { do: 'draw', edge: 'e-link', at: 300 }, { do: 'show', target: 'loc', at: 800 }, { do: 'draw', edge: 'e-loc', at: 1000 }]
const logical: Action[] = [{ do: 'show', target: 'vif' }, { do: 'draw', edge: 'e-loc-vif', at: 300 }, { do: 'badge', target: 'vif', text: 'BGP', tone: 'ok', sticky: true, at: 900 }]
const gateway: Action[] = [
  { do: 'show', target: 'gw' }, { do: 'draw', edge: 'e-vif', at: 300 }, { do: 'draw', edge: 'e-gw', at: 700 },
  { do: 'packet', edge: 'e-link', label: '10.20.0.0/16', at: 1200 }, { do: 'packet', edge: 'e-loc', label: '10.20.0.0/16', at: 2000 },
  { do: 'packet', edge: 'e-vif', label: 'routes', at: 2800 }, { do: 'packet', edge: 'e-gw', label: 'routes', at: 3500 },
]
const redundancy: Action[] = [{ do: 'highlight', target: ['link', 'loc'], colour: 'amber', pulse: true }, { do: 'badge', target: 'link', text: 'Build two', tone: 'warn', at: 700 }]
const vpn: Action[] = [{ do: 'show', target: 'vpn' }, { do: 'draw', edge: 'e-vpn1', at: 300 }, { do: 'draw', edge: 'e-vpn2', at: 600 }, { do: 'packet', edge: 'e-vpn1', label: 'IPsec', colour: 'violet', locked: true, at: 1100 }, { do: 'packet', edge: 'e-vpn2', label: 'IPsec', colour: 'violet', locked: true, at: 2100 }]
const encrypt: Action[] = [{ do: 'packet', edge: 'e-link', label: 'private, not encrypted', colour: 'amber' }, { do: 'highlight', target: 'link', colour: 'amber', at: 600 }]
const all = <T,>(a: T) => ({ aws: a, azure: a, gcp: a, oci: a })

export const cloudPrivateConnectivity = comparisonScene({
  slug: 'cloud-private-connectivity',
  title: 'Private connectivity to on-premises: AWS, Azure, Google Cloud and OCI compared',
  summary: 'How Direct Connect, ExpressRoute, Cloud Interconnect and FastConnect link a data centre to the cloud without the internet, side by side: the physical connection, the BGP session, the cloud gateway, redundancy, VPN backup and encryption.',
  category: 'cloud-infrastructure',
  panes: {
    aws: pane({ link: 'Direct Connect connection', loc: 'Direct Connect location', vif: 'Private virtual interface', gw: 'Direct Connect gateway', net: 'VPC', vpn: 'Site-to-Site VPN' }),
    azure: pane({ link: 'ExpressRoute circuit', loc: 'Peering location', vif: 'Private peering', gw: 'ExpressRoute gateway', net: 'Virtual network', vpn: 'VPN Gateway' }),
    gcp: pane({ link: 'Cloud Interconnect connection', loc: 'Colocation facility', vif: 'VLAN attachment', gw: 'Cloud Router', net: 'VPC network', vpn: 'HA VPN' }),
    oci: pane({ link: 'FastConnect connection', loc: 'FastConnect location', vif: 'Private virtual circuit', gw: 'Dynamic routing gateway (DRG)', net: 'VCN', vpn: 'Site-to-Site VPN' }),
  },
  steps: [
    {
      id: 'why', title: 'Why not just use the internet?',
      caption: 'A VPN over the internet works, but its speed and latency depend on the internet. A private connection gives predictable performance and higher bandwidth, and keeps traffic off the public internet. Every cloud offers one.',
      lines: { aws: 'AWS Direct Connect.', azure: 'Azure ExpressRoute.', gcp: 'Cloud Interconnect: Dedicated or Partner.', oci: 'OCI FastConnect.' },
      actions: all(why),
    },
    {
      id: 'physical', title: 'A physical connection at a meeting point',
      caption: 'Your network and the cloud’s network meet in a colocation facility. Either you take a port there yourself, or a connectivity partner already connected to the cloud provides a share of one.',
      lines: { aws: 'A dedicated connection at a Direct Connect location, or a hosted connection from a partner.', azure: 'A circuit through a connectivity provider at a peering location, or ExpressRoute Direct ports.', gcp: 'Dedicated Interconnect in a colocation facility, or Partner Interconnect through a provider.', oci: 'FastConnect through a partner, or your own cross-connect at a FastConnect location.' },
      actions: all(physical),
    },
    {
      id: 'logical', title: 'A virtual link and BGP',
      caption: 'On top of the physical link you create a logical connection, a VLAN, and run BGP over it. BGP is how your router and the cloud tell each other which address ranges are reachable.',
      lines: { aws: 'A private virtual interface: a VLAN and a BGP session.', azure: 'Private peering on the circuit, with BGP on both of its links.', gcp: 'A VLAN attachment, with BGP to a Cloud Router.', oci: 'A private virtual circuit, with BGP to the DRG.' },
      actions: all(logical),
    },
    {
      id: 'gateway', title: 'The cloud-side gateway',
      caption: 'The virtual link ends at a gateway in the cloud, which is attached to your networks. Routes from on-premises are learned over BGP and passed to the networks, and the networks’ ranges are advertised back.',
      lines: { aws: 'A Direct Connect gateway, attached to virtual private gateways or Transit Gateways, in any Region.', azure: 'An ExpressRoute virtual network gateway in the virtual network’s GatewaySubnet.', gcp: 'Cloud Router in the VPC network’s region; global dynamic routing shares routes with other regions.', oci: 'A DRG attached to the VCN; one DRG can connect many VCNs.' },
      actions: all(gateway),
    },
    {
      id: 'redundancy', title: 'One link is a single point of failure',
      caption: 'A single connection fails when its port, cable or facility does. Each provider documents how to reach higher availability, usually with connections in two separate locations.',
      lines: { aws: 'Use the Resiliency Toolkit: connections at two or more Direct Connect locations.', azure: 'Each circuit has two links; for site resilience use circuits at two peering locations.', gcp: 'Topologies for 99.9% and 99.99% need several connections in separate edge availability domains.', oci: 'Use redundant virtual circuits, ideally at two FastConnect locations.' },
      actions: all(redundancy),
    },
    {
      id: 'vpn', title: 'VPN as a backup',
      caption: 'Many organisations keep an IPsec VPN over the internet as a cheaper backup path. BGP prefers the private connection while it is up and fails over to the VPN when it isn’t.',
      lines: { aws: 'Site-to-Site VPN to the same virtual private gateway or Transit Gateway.', azure: 'A VPN gateway alongside the ExpressRoute gateway in the same virtual network.', gcp: 'HA VPN, with its own Cloud Router.', oci: 'Site-to-Site VPN, terminating on the same DRG.' },
      actions: all(vpn),
    },
    {
      id: 'encrypt', title: 'Private isn’t encrypted',
      caption: 'A private connection keeps traffic off the internet, but it isn’t encrypted by default. Use TLS in your applications, or add link or tunnel encryption where the provider supports it.',
      lines: { aws: 'MACsec on supported dedicated connections, or a VPN over Direct Connect.', azure: 'MACsec on ExpressRoute Direct, or IPsec over private peering.', gcp: 'MACsec for Cloud Interconnect, or HA VPN over Cloud Interconnect.', oci: 'IPSec over FastConnect encrypts traffic on the private link.' },
      actions: all(encrypt),
    },
  ],
  transcript: 'Checked against the AWS Direct Connect User Guide, Microsoft “ExpressRoute overview” and “Designing for high availability with ExpressRoute”, Google Cloud “Cloud Interconnect overview” and Interconnect topology documentation, and Oracle “FastConnect” and “IPSec over FastConnect” documentation, December 2026.',
  related: { walkthroughs: ['azure-hub-spoke-packet-path', 'bgp-route-propagation', 'vpn-vs-ztna', 'cloud-internet-to-private-vm'] },
})
