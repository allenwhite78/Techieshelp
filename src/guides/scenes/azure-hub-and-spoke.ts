import type { Scene } from '../../walkthroughs/types'

/** G1 #6 Azure hub-and-spoke: two spokes peered to a hub, routed through Azure Firewall Basic. Azure icons. */
export const azureHubAndSpokeScene: Scene = {
  slug: 'guide-azure-hub-and-spoke',
  title: 'Azure hub-and-spoke network',
  summary: 'Two spoke virtual networks peered to a hub; a route table in each spoke sends traffic to Azure Firewall, which allows spoke-to-spoke traffic by policy.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 1200, h: 640 },
  groups: [
    { id: 'spoke1', kind: 'azure:virtual-network', label: 'vnet-spoke1 {{spoke1Prefix}}', x: 20, y: 200, w: 300, h: 250 },
    { id: 'hub', kind: 'azure:virtual-network', label: 'vnet-hub {{hubPrefix}}', x: 420, y: 200, w: 360, h: 300 },
    { id: 'spoke2', kind: 'azure:virtual-network', label: 'vnet-spoke2 {{spoke2Prefix}}', x: 880, y: 200, w: 300, h: 250 },
  ],
  nodes: [
    { id: 'internet', kind: 'net:cloud', label: 'Internet', x: 525, y: 30, w: 150, h: 104, hidden: true },
    { id: 'vm1', kind: 'azure:virtual-machine', label: 'Workload', sublabel: '{{spoke1Subnet}}', x: 100, y: 250, w: 140, h: 104 },
    { id: 'rt', kind: 'azure:route-table', label: 'rt-spokes', sublabel: '0.0.0.0/0 → firewall', x: 100, y: 520, w: 160, h: 104, hidden: true },
    { id: 'fw', kind: 'azure:firewall', label: 'fw-hub (Basic)', sublabel: 'AzureFirewallSubnet', x: 525, y: 250, w: 150, h: 104, hidden: true },
    { id: 'policy', kind: 'azure:policy', label: 'fwpol-hub', sublabel: 'Allow-Spokes', x: 525, y: 390, w: 150, h: 104, hidden: true },
    { id: 'vm2', kind: 'azure:virtual-machine', label: 'Workload', sublabel: '{{spoke2Subnet}}', x: 960, y: 250, w: 140, h: 104 },
  ],
  edges: [
    { id: 'p1', from: 'vm1', to: 'fw', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight', text: 'peering', hidden: true },
    { id: 'p2', from: 'fw', to: 'vm2', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight', text: 'peering', hidden: true },
    { id: 'f1', from: 'vm1', to: 'fw', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: 14, route: 'straight', hidden: true },
    { id: 'f2', from: 'fw', to: 'vm2', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: 14, route: 'straight', hidden: true },
    { id: 'rt-vm1', from: 'rt', to: 'vm1', kind: 'net:link', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'pol-fw', from: 'policy', to: 'fw', kind: 'net:link', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'fw-net', from: 'fw', to: 'internet', kind: 'net:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
  ],
  steps: [
    { id: 'networks', title: 'Three separate networks', caption: 'A hub and two spokes with ranges that don’t overlap. On their own, nothing connects them.', actions: [{ do: 'badge', target: 'vm1', text: 'isolated', tone: 'warn' }] },
    { id: 'firewall', title: 'A firewall in the hub', caption: 'Azure Firewall Basic sits in AzureFirewallSubnet, with a separate management subnet and public IP. Its policy denies everything until you add rules.', actions: [{ do: 'show', target: ['fw', 'policy', 'pol-fw', 'internet', 'fw-net'] }] },
    { id: 'peering', title: 'Each spoke peered to the hub', caption: 'Hub-to-spoke peerings in both directions, with forwarded traffic allowed. The spokes still can’t reach each other: peering isn’t transitive.', actions: [{ do: 'show', target: ['p1', 'p2'] }, { do: 'badge', target: 'vm2', text: 'no route to spoke 1', tone: 'warn', at: 800 }] },
    { id: 'routes', title: 'Routes point at the firewall', caption: 'A route table on each workload subnet sends 0.0.0.0/0 to the firewall’s private IP as a virtual appliance.', actions: [{ do: 'show', target: ['rt', 'rt-vm1'] }, { do: 'badge', target: 'rt', text: 'next hop: firewall', tone: 'ok', sticky: true, at: 500 }] },
    { id: 'path', title: 'Spoke to spoke, inspected', caption: 'Traffic from spoke 1 goes to the firewall, matches the Allow-Spokes rule and is forwarded on to spoke 2. Anything else is denied and logged.', actions: [{ do: 'show', target: ['f1', 'f2'] }, { do: 'packet', edge: 'f1', label: 'to spoke 2' }, { do: 'badge', target: 'fw', text: 'Allow-Spokes ✓', tone: 'ok', at: 1300 }, { do: 'packet', edge: 'f2', label: 'allowed', colour: 'lime', at: 1800 }] },
  ],
  related: { walkthroughs: ['azure-hub-spoke-packet-path'] },
}
