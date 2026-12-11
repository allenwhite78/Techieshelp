import type { Scene } from '../../walkthroughs/types'

/** G2 Azure S2S VPN: active-active, zone-redundant gateway with two public IPs; on-premises device builds a tunnel to each. */
export const azureS2sVpnScene: Scene = {
  slug: 'guide-azure-s2s-vpn',
  title: 'Active-active site-to-site VPN',
  summary: 'An active-active, zone-redundant VPN gateway in the GatewaySubnet has two public IPs. The on-premises device, described by a local network gateway, builds an IPsec tunnel to each, and both tunnels are part of one connection.',
  category: 'networking',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'device', kind: 'net:firewall', label: 'On-premises device', sublabel: '{{onPremPublicIp}} · {{onPremPrefix}}', x: 40, y: 200, w: 270, h: 104 },
    { id: 'lng', kind: 'net:server', label: 'Local network gateway', sublabel: 'lng-onprem-001', x: 40, y: 380, w: 270, h: 104 },
    { id: 'pip1', kind: 'azure:public-ip', label: 'Public IP 1', sublabel: 'instance 0', x: 450, y: 60, w: 230, h: 104 },
    { id: 'pip2', kind: 'azure:public-ip', label: 'Public IP 2', sublabel: 'instance 1', x: 450, y: 340, w: 230, h: 104 },
    { id: 'gateway', kind: 'azure:vpn-gateway', label: '{{gatewayName}}', sublabel: '{{sku}} · active-active', x: 820, y: 200, w: 260, h: 104 },
    { id: 'vnet', kind: 'azure:virtual-network', label: '{{vnetName}}', sublabel: 'GatewaySubnet {{gatewaySubnet}}', x: 820, y: 380, w: 260, h: 104 },
  ],
  edges: [
    { id: 't1', from: 'device', to: 'pip1', kind: 'net:flow', route: 'straight', text: 'tunnel 1' },
    { id: 't2', from: 'device', to: 'pip2', kind: 'net:flow', route: 'straight', text: 'tunnel 2' },
    { id: 'p1', from: 'pip1', to: 'gateway', kind: 'net:link', route: 'straight' },
    { id: 'p2', from: 'pip2', to: 'gateway', kind: 'net:link', route: 'straight' },
    { id: 'g', from: 'gateway', to: 'vnet', kind: 'net:link', route: 'straight' },
    { id: 'describes', from: 'lng', to: 'device', kind: 'net:link', route: 'straight', text: 'describes' },
  ],
  steps: [
    { id: 'gateway', title: 'One gateway, two instances', caption: 'The AZ gateway runs two instances, each with its own zone-redundant public IP.', actions: [{ do: 'badge', target: 'gateway', text: 'active-active', tone: 'ok', sticky: true }] },
    { id: 'tunnels', title: 'Two tunnels, one connection', caption: 'The on-premises device builds an IKEv2 tunnel to each public IP.', actions: [{ do: 'packet', edge: 't1', label: 'IKEv2' }, { do: 'packet', edge: 't2', label: 'IKEv2' }] },
    { id: 'up', title: 'Connected', caption: 'Traffic to the virtual network uses both tunnels; if one instance goes, the other carries on.', actions: [{ do: 'packet', edge: 't1', label: 'traffic', colour: 'lime' }, { do: 'packet', edge: 't2', label: 'traffic', colour: 'lime' }] },
  ],
  related: { walkthroughs: ['active-active-vs-passive'] },
}
