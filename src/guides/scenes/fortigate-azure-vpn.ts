import type { Scene } from '../../walkthroughs/types'

/** G1 #8 FortiGate to Azure: office behind a FortiGate, IKEv2 tunnel to a route-based Azure VPN gateway. Azure icons. */
export const fortigateAzureVpnScene: Scene = {
  slug: 'guide-fortigate-azure-vpn',
  title: 'FortiGate to Azure site-to-site VPN',
  summary: 'An office behind a FortiGate connects to an Azure virtual network over an IKEv2 IPsec tunnel to a route-based VPN gateway; a local network gateway tells Azure about the office ranges.',
  category: 'networking',
  notation: 'azure',
  canvas: { w: 1200, h: 600 },
  groups: [
    { id: 'site', kind: 'zone', label: 'Office {{onPremPrefix}}', x: 20, y: 120, w: 400, h: 300 },
    { id: 'vnet', kind: 'azure:virtual-network', label: '{{vnet}} {{azurePrefix}}', x: 760, y: 80, w: 420, h: 440 },
  ],
  nodes: [
    { id: 'office', kind: 'net:client', label: 'Office PCs', sublabel: '{{onPremPrefix}}', x: 50, y: 210, w: 150, h: 104 },
    { id: 'fgt', kind: 'net:firewall', label: 'FortiGate', sublabel: '{{onPremIp}} · {{fgtWan}}', x: 250, y: 205, w: 150, h: 110 },
    { id: 'lgw', kind: 'azure:local-network-gateway', label: 'lgw-office', sublabel: '{{onPremIp}} · {{onPremPrefix}}', x: 500, y: 400, w: 190, h: 104, hidden: true },
    { id: 'gw', kind: 'azure:vpn-gateway', label: 'vgw-{{vnet}}', sublabel: '{{sku}} · route-based', x: 800, y: 200, w: 170, h: 110 },
    { id: 'vm', kind: 'azure:virtual-machine', label: 'Workload', sublabel: 'private IP', x: 1010, y: 200, w: 140, h: 110 },
  ],
  edges: [
    { id: 'office-fgt', from: 'office', to: 'fgt', kind: 'net:flow', route: 'straight' },
    { id: 'tunnel', from: 'fgt', to: 'gw', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight', text: 'IKEv2 IPsec tunnel', hidden: true },
    { id: 'lgw-gw', from: 'lgw', to: 'gw', kind: 'net:link', route: 'straight', text: 'connection cn-office', hidden: true },
    { id: 'gw-vm', from: 'gw', to: 'vm', kind: 'net:flow', route: 'straight' },
  ],
  steps: [
    { id: 'gw', title: 'A VPN gateway in Azure', caption: 'A route-based, zone-redundant VPN gateway sits in GatewaySubnet. It takes 45 minutes or more to create.', actions: [{ do: 'badge', target: 'gw', text: 'GatewaySubnet', tone: 'ok', sticky: true }] },
    { id: 'lgw', title: 'Azure learns about the office', caption: 'The local network gateway holds the FortiGate’s public IP and the office ranges; the connection links it to the gateway with the shared key.', actions: [{ do: 'show', target: ['lgw', 'lgw-gw'] }] },
    { id: 'policy', title: 'Both ends agree on strong crypto', caption: 'A custom policy pins IKEv2 to AES-256, SHA-256 and DH group 14, and the data to AES-256-GCM with PFS. The FortiGate is set to match exactly.', actions: [{ do: 'show', target: 'tunnel' }, { do: 'badge', target: 'fgt', text: 'IKEv2 · AES256 · DH14', tone: 'ok', sticky: true, at: 400 }] },
    { id: 'traffic', title: 'Office to Azure, encrypted', caption: 'Firewall policies without NAT and a static route send Azure-bound traffic into the tunnel; both ends show Connected.', actions: [{ do: 'packet', edge: 'office-fgt', label: 'to 10.x' }, { do: 'packet', edge: 'tunnel', label: 'ESP', locked: true, at: 900 }, { do: 'packet', edge: 'gw-vm', label: 'delivered', colour: 'lime', at: 2000 }] },
  ],
  related: { walkthroughs: ['cloud-private-connectivity'] },
}
