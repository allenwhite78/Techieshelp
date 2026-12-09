import type { Scene } from '../types'

/**
 * No. 105 (handoff part 2 §3.6): OCI FastConnect and a DRG hub. A dynamic routing gateway with VCN attachments as a
 * hub, DRG route tables, a FastConnect private virtual circuit with BGP, Site-to-Site VPN as backup with Oracle's
 * documented path preference, and a remote peering connection to another region. ArchiMate (no vendor icons);
 * addresses are illustrative RFC 1918.
 */
export const ociFastconnectDrg: Scene = {
  slug: 'oci-fastconnect-drg',
  title: 'OCI FastConnect and DRG hub',
  summary: 'How Oracle Cloud connects many VCNs and a data centre through a dynamic routing gateway: VCN attachments, DRG route tables, FastConnect private peering with BGP, a VPN as backup, and a remote peering connection to another region.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 660 },
  groups: [{ id: 'dc', kind: 'archimate:grouping', label: 'Data centre 192.168.0.0/16', x: 900, y: 380, w: 280, h: 250, hidden: true }],
  nodes: [
    { id: 'v1', kind: 'archimate:communication-network', label: 'VCN prod 10.1.0.0/16', x: 20, y: 60, w: 230, h: 80 },
    { id: 'v2', kind: 'archimate:communication-network', label: 'VCN dev 10.2.0.0/16', x: 20, y: 290, w: 230, h: 80 },
    { id: 'v3', kind: 'archimate:communication-network', label: 'VCN shared 10.0.0.0/16', x: 20, y: 520, w: 230, h: 80 },
    { id: 'drg', kind: 'archimate:node', label: 'Dynamic routing gateway', sublabel: 'uk-london-1', x: 440, y: 280, w: 240, h: 100 },
    { id: 'fc', kind: 'archimate:communication-network', label: 'FastConnect virtual circuit', sublabel: 'private peering, via a partner', x: 780, y: 260, w: 240, h: 90, hidden: true },
    { id: 'vpn', kind: 'archimate:communication-network', label: 'Site-to-Site VPN', sublabel: 'IPSec over the internet', x: 600, y: 470, w: 220, h: 90, hidden: true },
    { id: 'cpe', kind: 'archimate:device', label: 'Edge routers (CPE)', x: 940, y: 450, w: 200, h: 90, hidden: true },
    { id: 'rpc', kind: 'archimate:node', label: 'DRG in eu-frankfurt-1', sublabel: 'remote peering', x: 440, y: 40, w: 240, h: 90, hidden: true },
  ],
  edges: [
    { id: 'v1-d', from: 'v1', to: 'drg', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [0, -30] },
    { id: 'v2-d', from: 'v2', to: 'drg', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'v3-d', from: 'v3', to: 'drg', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [0, 30] },
    { id: 'd-fc', from: 'drg', to: 'fc', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'fc-c', from: 'fc', to: 'cpe', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', hidden: true },
    { id: 'd-v', from: 'drg', to: 'vpn', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', hidden: true },
    { id: 'v-c', from: 'vpn', to: 'cpe', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'd-r', from: 'drg', to: 'rpc', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', text: 'RPC', hidden: true },
  ],
  steps: [
    {
      id: 'drg', title: 'A DRG is a virtual router',
      caption: 'A dynamic routing gateway (DRG) is a virtual router in an OCI region. VCNs, FastConnect virtual circuits, Site-to-Site VPN tunnels and remote peering connections all attach to it.',
      actions: [{ do: 'highlight', target: 'drg', colour: 'violet', pulse: true }],
    },
    {
      id: 'attach', title: 'Many VCNs, one DRG',
      caption: 'Each VCN gets a DRG attachment and a route rule sending other networks’ ranges to the DRG. One DRG now joins all three VCNs, instead of peering each pair.',
      actions: [{ do: 'packet', edge: 'v1-d', label: 'attach' }, { do: 'packet', edge: 'v2-d', label: 'attach' }, { do: 'packet', edge: 'v3-d', label: 'attach' }],
    },
    {
      id: 'tables', title: 'DRG route tables segment traffic',
      caption: 'Each attachment uses a DRG route table, filled by import route distributions. Prod and dev can both reach shared services without their tables holding each other’s routes.',
      actions: [{ do: 'packet', edge: 'v1-d', label: '→ 10.0.0.0/16' }, { do: 'packet', edge: 'v3-d', reverse: true, at: 900 }, { do: 'packet', edge: 'v2-d', label: '→ 10.1.0.0/16', colour: 'rose', at: 1500 }, { do: 'badge', target: 'v2', text: 'No route to prod', tone: 'fail', at: 2100 }],
    },
    {
      id: 'fc', title: 'FastConnect private peering',
      caption: 'FastConnect is a dedicated, private connection to Oracle, here through a partner. A private peering virtual circuit attaches to the DRG, and BGP exchanges routes: the data centre’s 192.168.0.0/16 for the VCN subnets.',
      actions: [{ do: 'show', target: ['dc', 'fc', 'cpe'] }, { do: 'draw', edge: 'd-fc', at: 300 }, { do: 'draw', edge: 'fc-c', at: 500 }, { do: 'packet', edge: 'fc-c', label: 'BGP', reverse: true, colour: 'violet', at: 800 }, { do: 'packet', edge: 'd-fc', label: 'to 192.168.1.20', at: 1500 }],
    },
    {
      id: 'vpn', title: 'A VPN as backup',
      caption: 'A Site-to-Site VPN with BGP advertises the same ranges. When a route arrives over both, Oracle prefers FastConnect private peering over the VPN, so the VPN only carries traffic if FastConnect is down.',
      actions: [{ do: 'show', target: 'vpn' }, { do: 'draw', edge: 'd-v', at: 300 }, { do: 'draw', edge: 'v-c', at: 500 }, { do: 'badge', target: 'fc', text: 'Circuit down', tone: 'fail', at: 1000 }, { do: 'packet', edge: 'd-v', label: 'failover', colour: 'amber', at: 1500 }, { do: 'packet', edge: 'v-c', at: 2100 }],
    },
    {
      id: 'rpc', title: 'Another region over Oracle’s backbone',
      caption: 'A remote peering connection links this DRG to a DRG in Frankfurt, so VCNs in both regions talk privately over Oracle’s network, and the data centre can reach Frankfurt through London if routes allow.',
      actions: [{ do: 'show', target: 'rpc' }, { do: 'draw', edge: 'd-r', at: 300 }, { do: 'packet', edge: 'd-r', label: 'to Frankfurt', at: 600 }],
    },
    {
      id: 'redundancy', title: 'Plan for failure',
      caption: 'Oracle recommends redundant FastConnect circuits at different locations, or a VPN backup, since one virtual circuit has a single path. Test failover rather than assuming it works.',
      actions: [{ do: 'highlight', target: ['fc', 'vpn'], colour: 'amber' }],
    },
  ],
  transcript: 'OCI dynamic routing gateways and hybrid connectivity as documented by Oracle: VCN, FastConnect virtual circuit, IPSec and remote peering connection attachments; DRG route tables and import route distributions; FastConnect private peering with BGP; Site-to-Site VPN with BGP as a backup, with Oracle preferring FastConnect private peering over Site-to-Site VPN for the same route; and redundancy guidance. Drawn in ArchiMate rather than vendor icons; addresses are illustrative.',
  related: { tools: ['vpn-tunnel-builder', 'cidr-subnet-planner', 'address-overlap-checker'], articles: ['route-summarisation-explained'], walkthroughs: ['cloud-private-connectivity', 'aws-transit-gateway-hub', 'azure-virtual-wan-expressroute'] },
}
