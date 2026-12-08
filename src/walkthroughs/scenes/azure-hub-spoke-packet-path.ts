import type { Scene } from '../types'

/**
 * Azure hub-and-spoke: VNet peering is non-transitive; spoke route tables (UDRs) send 0.0.0.0/0 and other
 * spoke prefixes to the Azure Firewall private IP (next hop type VirtualAppliance); the firewall's own subnet
 * keeps system routes; return traffic must come back through the firewall or the stateful firewall drops it.
 * Spokes use the hub VPN gateway via "use remote gateways"; a GatewaySubnet route table steers spoke prefixes
 * to the firewall. Address ranges are illustrative RFC 1918.
 */
export const azureHubSpokePacketPath: Scene = {
  slug: 'azure-hub-spoke-packet-path',
  title: 'Azure hub-and-spoke packet path',
  summary: 'How a packet travels between two spoke virtual networks through a central firewall in an Azure hub: peering, user-defined routes, firewall rules and symmetric return traffic.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 1200, h: 700 },
  groups: [
    { id: 'spoke1', kind: 'azure:virtual-network', label: 'Spoke 1 VNet 10.1.0.0/16', x: 20, y: 200, w: 300, h: 230 },
    { id: 'hub', kind: 'azure:virtual-network', label: 'Hub VNet 10.0.0.0/16', x: 420, y: 200, w: 360, h: 330 },
    { id: 'spoke2', kind: 'azure:virtual-network', label: 'Spoke 2 VNet 10.2.0.0/16', x: 880, y: 200, w: 300, h: 230 },
  ],
  nodes: [
    { id: 'internet', kind: 'net:cloud', label: 'Internet', x: 525, y: 30, w: 150, h: 104 },
    { id: 'vma', kind: 'azure:virtual-machine', label: 'VM-A', sublabel: '10.1.1.4', x: 100, y: 270, w: 140, h: 104 },
    { id: 'fw', kind: 'azure:firewall', label: 'Azure Firewall', sublabel: '10.0.1.4', x: 525, y: 260, w: 150, h: 104 },
    { id: 'gw', kind: 'azure:vpn-gateway', label: 'Azure VPN Gateway', sublabel: 'GatewaySubnet', x: 525, y: 410, w: 150, h: 104 },
    { id: 'vmb', kind: 'azure:virtual-machine', label: 'VM-B', sublabel: '10.2.1.4', x: 960, y: 270, w: 140, h: 104 },
    { id: 'onprem', kind: 'net:router', label: 'On-premises', sublabel: '192.168.0.0/16', x: 525, y: 580, w: 150, h: 104 },
  ],
  edges: [
    { id: 'a-fw', from: 'vma', to: 'fw', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: -10, route: 'straight', text: 'peering' },
    { id: 'fw-b', from: 'fw', to: 'vmb', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: -10, route: 'straight', text: 'peering' },
    { id: 'fw-net', from: 'fw', to: 'internet', kind: 'net:flow', fromSide: 'top', toSide: 'bottom', route: 'straight' },
    { id: 'gw-fw', from: 'gw', to: 'fw', kind: 'net:flow', fromSide: 'top', toSide: 'bottom', route: 'straight' },
    { id: 'op-gw', from: 'onprem', to: 'gw', kind: 'net:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', text: 'site-to-site VPN' },
    { id: 'a-b', from: 'vma', to: 'vmb', kind: 'net:link', fromSide: 'bottom', toSide: 'bottom', route: [[170, 548], [1030, 548]], hidden: true },
  ],
  steps: [
    {
      id: 'topology', title: 'Hub and spoke',
      caption: 'Shared services such as the firewall and VPN gateway live in a hub virtual network. Each workload gets its own spoke network, peered only to the hub. That keeps workloads apart and puts one firewall in the middle.',
      actions: [{ do: 'highlight', target: ['fw', 'gw'] }],
    },
    {
      id: 'non-transitive', title: 'Peering isn’t transitive',
      caption: 'Spoke 1 and spoke 2 are both peered to the hub, but not to each other. Azure doesn’t pass traffic through a peering to another peering, so by default VM-A has no route to VM-B at all.',
      actions: [{ do: 'draw', edge: 'a-b' }, { do: 'packet', edge: 'a-b', label: 'no route', colour: 'rose', at: 500 }, { do: 'badge', target: 'vmb', text: 'Unreachable', tone: 'fail', at: 1800 }],
    },
    {
      id: 'udr', title: 'User-defined routes point at the firewall',
      caption: 'A route table on spoke 1’s subnet sends 10.2.0.0/16, and everything else (0.0.0.0/0), to the firewall’s private IP 10.0.1.4 as a virtual appliance. VM-A’s packet for VM-B now crosses the peering to the firewall.',
      actions: [{ do: 'hide', target: 'a-b' }, { do: 'badge', target: 'vma', text: '10.2.0.0/16 → 10.0.1.4', tone: 'ok', sticky: true }, { do: 'packet', edge: 'a-fw', label: '10.1.1.4 → 10.2.1.4', at: 500 }],
    },
    {
      id: 'inspect', title: 'The firewall decides',
      caption: 'Azure Firewall checks its rules: a network rule allows 10.1.0.0/16 to 10.2.0.0/16 on TCP 443. Anything not allowed is denied by default and every decision is logged.',
      actions: [{ do: 'highlight', target: 'fw', pulse: true }, { do: 'badge', target: 'fw', text: 'Allow TCP 443', tone: 'ok', at: 500 }],
    },
    {
      id: 'forward', title: 'On to spoke 2, and back the same way',
      caption: 'The firewall forwards the packet across the hub-to-spoke-2 peering to VM-B. Spoke 2 has a matching route table, so the reply goes back through the firewall too. If it didn’t, the firewall would see half a conversation and drop it.',
      actions: [
        { do: 'packet', edge: 'fw-b', label: '→ 10.2.1.4', colour: 'lime' }, { do: 'badge', target: 'vmb', text: '10.1.0.0/16 → 10.0.1.4', tone: 'ok', sticky: true, at: 1200 },
        { do: 'packet', edge: 'fw-b', label: 'reply', colour: 'lime', reverse: true, at: 1500 }, { do: 'packet', edge: 'a-fw', label: 'reply', colour: 'lime', reverse: true, at: 2600 },
      ],
    },
    {
      id: 'internet', title: 'Internet traffic goes out through the firewall',
      caption: 'The 0.0.0.0/0 route sends VM-A’s internet traffic to the firewall as well. The firewall applies application rules, such as allowed domain names, and translates the source to its own public IP.',
      actions: [{ do: 'packet', edge: 'a-fw', label: 'to internet' }, { do: 'packet', edge: 'fw-net', label: 'SNAT to public IP', colour: 'violet', at: 1200 }],
    },
    {
      id: 'onprem', title: 'On-premises through the hub gateway',
      caption: 'Spokes use the hub’s VPN gateway through their peerings. A route table on the GatewaySubnet sends traffic for the spokes to the firewall, so traffic from on-premises is inspected too.',
      actions: [{ do: 'packet', edge: 'op-gw', label: '192.168.1.10 → 10.1.1.4' }, { do: 'packet', edge: 'gw-fw', label: 'via firewall', at: 1100 }, { do: 'packet', edge: 'a-fw', label: '→ VM-A', reverse: true, colour: 'lime', at: 2000 }],
    },
    {
      id: 'debug', title: 'When traffic doesn’t flow',
      caption: 'Check the effective routes on the VM’s network interface, that both directions have routes through the firewall, that the firewall has an allow rule, and that network security groups allow the traffic as well.',
      actions: [{ do: 'highlight', target: ['vma', 'fw', 'vmb'], colour: 'amber' }],
    },
  ],
  related: { tools: ['cidr-subnet-planner'], articles: [], walkthroughs: ['private-endpoint-dns', 'nat-port-forwarding', 'vpn-vs-ztna'] },
}
