import type { Scene } from '../types'

/**
 * No. 89 (handoff part 2 §3.4): Azure Virtual WAN and ExpressRoute. Microsoft-managed virtual hubs, VNet connections,
 * branch site-to-site VPN, an ExpressRoute circuit with private peering and BGP into the hub's ExpressRoute gateway,
 * any-to-any transit in a Standard virtual WAN, a secured hub with routing intent, and hub-to-hub between regions.
 * Official Azure icons; addresses are illustrative RFC 1918.
 */
const N = { w: 150, h: 104 }
export const azureVirtualWanExpressroute: Scene = {
  slug: 'azure-virtual-wan-expressroute',
  title: 'Azure Virtual WAN and ExpressRoute',
  summary: 'How Azure Virtual WAN joins virtual networks, branch offices and a data centre through Microsoft-managed hubs: VNet connections, site-to-site VPN, ExpressRoute private peering, any-to-any routing, a secured hub and a second region.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 1200, h: 700 },
  groups: [{ id: 'dc', kind: 'zone', label: 'Contoso data centre 192.168.0.0/16', x: 900, y: 430, w: 280, h: 250, hidden: true }],
  nodes: [
    { id: 'v1', kind: 'azure:virtual-network', label: 'vnet-erp', sublabel: '10.10.0.0/16', x: 60, y: 60, ...N },
    { id: 'v2', kind: 'azure:virtual-network', label: 'vnet-web', sublabel: '10.11.0.0/16', x: 60, y: 300, ...N },
    { id: 'hub', kind: 'azure:virtual-wan', label: 'Virtual hub: UK South', sublabel: '10.0.0.0/23', x: 500, y: 190, w: 180, h: 120 },
    { id: 'hub2', kind: 'azure:virtual-wan', label: 'Virtual hub: West Europe', x: 500, y: 520, w: 180, h: 120, hidden: true },
    { id: 'v3', kind: 'azure:virtual-network', label: 'vnet-eu-sales', x: 60, y: 530, ...N, hidden: true },
    { id: 'branch', kind: 'net:router', label: 'Branch office', sublabel: 'Leeds', x: 960, y: 60, ...N, hidden: true },
    { id: 'er', kind: 'azure:expressroute', label: 'ExpressRoute circuit', sublabel: 'via a provider', x: 720, y: 450, ...N, hidden: true },
    { id: 'dcr', kind: 'net:router', label: 'Edge routers', x: 980, y: 500, ...N, hidden: true },
  ],
  edges: [
    { id: 'v1-h', from: 'v1', to: 'hub', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [0, -30] },
    { id: 'v2-h', from: 'v2', to: 'hub', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [0, 30] },
    { id: 'b-h', from: 'branch', to: 'hub', kind: 'net:flow', fromSide: 'left', toSide: 'top', text: 'site-to-site VPN', hidden: true },
    { id: 'h-er', from: 'hub', to: 'er', kind: 'net:flow', fromSide: 'right', toSide: 'top', hidden: true },
    { id: 'er-dc', from: 'er', to: 'dcr', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'private peering', hidden: true },
    { id: 'h-h2', from: 'hub', to: 'hub2', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'hub to hub', hidden: true },
    { id: 'v3-h2', from: 'v3', to: 'hub2', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'hub', title: 'A hub Microsoft runs for you',
      caption: 'Azure Virtual WAN provides virtual hubs: hub networks that Microsoft manages, with routing, gateways and optionally a firewall. You connect things to the hub instead of building and peering your own.',
      actions: [{ do: 'highlight', target: 'hub', colour: 'violet', pulse: true }],
    },
    {
      id: 'vnets', title: 'Connect the virtual networks',
      caption: 'Each spoke network gets a VNet connection to the hub. The hub learns their ranges, and the spokes learn routes to everything else connected to the hub.',
      actions: [{ do: 'packet', edge: 'v1-h', label: '10.10.0.0/16', reverse: false }, { do: 'packet', edge: 'v2-h', label: '10.11.0.0/16', at: 300 }],
    },
    {
      id: 'branch', title: 'Branches over VPN',
      caption: 'Branch offices connect with site-to-site VPN to the hub’s VPN gateway, over the internet. BGP exchanges routes, so a new branch subnet appears everywhere without manual changes.',
      actions: [{ do: 'show', target: 'branch' }, { do: 'draw', edge: 'b-h', at: 300 }, { do: 'packet', edge: 'b-h', label: 'IPsec', at: 600 }],
    },
    {
      id: 'er', title: 'The data centre over ExpressRoute',
      caption: 'ExpressRoute is a private connection to Microsoft through a connectivity provider, not over the internet. The circuit’s private peering uses BGP and lands on an ExpressRoute gateway in the hub.',
      actions: [{ do: 'show', target: ['dc', 'er', 'dcr'] }, { do: 'draw', edge: 'h-er', at: 300 }, { do: 'draw', edge: 'er-dc', at: 300 }, { do: 'packet', edge: 'er-dc', label: '192.168.0.0/16', reverse: true, colour: 'violet', at: 700 }],
    },
    {
      id: 'transit', title: 'Any to any',
      caption: 'In a Standard virtual WAN the hub routes between all of them: spoke to spoke, branch to spoke, branch to data centre. The Leeds office reaches the data centre through the hub without its own circuit.',
      actions: [{ do: 'packet', edge: 'b-h', label: 'Leeds → DC' }, { do: 'packet', edge: 'h-er', at: 900 }, { do: 'packet', edge: 'er-dc', at: 1500 }],
    },
    {
      id: 'secure', title: 'A secured hub',
      caption: 'Adding Azure Firewall to the hub makes it a secured hub. Routing intent then sends private traffic, internet traffic or both through the firewall, so traffic between connections is inspected.',
      actions: [{ do: 'badge', target: 'hub', text: 'Routing intent: via firewall', tone: 'ok' }, { do: 'packet', edge: 'v1-h', label: 'inspected', colour: 'amber', at: 600 }],
    },
    {
      id: 'region', title: 'A second region',
      caption: 'Add a hub in another region and connect that region’s networks to it. Hubs in the same virtual WAN connect to each other automatically, so routes span both regions.',
      actions: [{ do: 'show', target: ['hub2', 'v3'] }, { do: 'draw', edge: 'h-h2', at: 300 }, { do: 'draw', edge: 'v3-h2', at: 300 }, { do: 'packet', edge: 'v3-h2', at: 700 }, { do: 'packet', edge: 'h-h2', reverse: true, at: 1300 }],
    },
    {
      id: 'basic', title: 'Basic or Standard',
      caption: 'A Basic virtual WAN only offers site-to-site VPN. ExpressRoute, user VPN, transit between connections and secured hubs need the Standard type.',
      actions: [{ do: 'highlight', target: ['hub', 'hub2'], colour: 'cyan' }],
    },
  ],
  transcript: 'Azure Virtual WAN as documented by Microsoft: virtual hubs, virtual network connections, site-to-site VPN with BGP, ExpressRoute private peering through a connectivity provider to an ExpressRoute gateway in the hub, any-to-any transit in Standard virtual WANs, secured hubs with Azure Firewall and routing intent, automatic hub-to-hub connectivity, and the Basic and Standard types. Explained in our own words with official Azure icons; addresses are illustrative.',
  related: { tools: ['vpn-tunnel-builder', 'cidr-subnet-planner', 'address-overlap-checker'], articles: ['route-summarisation-explained'], walkthroughs: ['azure-hub-spoke-packet-path', 'aws-transit-gateway-hub', 'cloud-private-connectivity'] },
}
