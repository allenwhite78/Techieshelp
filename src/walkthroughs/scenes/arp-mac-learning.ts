import type { Scene } from '../types'

/**
 * ARP (RFC 826): a request for an IPv4 address's MAC address is broadcast (ff:ff:ff:ff:ff:ff), the owner replies
 * by unicast, and both sides cache the mapping. A switch learns source MACs per port into its MAC address table
 * (CAM table), floods frames to unknown or broadcast destinations within the VLAN and ages entries out (300 seconds
 * by default on many switches). Traffic to another subnet is sent to the default gateway's MAC. Gratuitous ARP
 * announces an address. MACs below are locally administered examples; IPs from RFC 1918.
 */
export const arpMacLearning: Scene = {
  slug: 'arp-mac-learning',
  title: 'ARP and how a switch learns MAC addresses',
  summary: 'How a PC finds the MAC address behind an IP address with ARP, how a switch learns which port each device is on, why unknown frames are flooded, and what changes when the destination is on another subnet.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1200, h: 620 },
  groups: [{ id: 'lan', kind: 'zone', label: 'VLAN 10 · 10.10.0.0/24', x: 20, y: 40, w: 1160, h: 540 }],
  nodes: [
    { id: 'pc-a', kind: 'net:client', label: 'PC-A', sublabel: '10.10.0.21 · 02:aa', x: 70, y: 100, w: 170, h: 104 },
    { id: 'pc-b', kind: 'net:client', label: 'PC-B', sublabel: '10.10.0.22 · 02:bb', x: 70, y: 420, w: 170, h: 104 },
    { id: 'switch', kind: 'net:switch', label: 'Switch', sublabel: 'MAC address table', x: 510, y: 258, w: 180, h: 104 },
    { id: 'server', kind: 'net:server', label: 'File server', sublabel: '10.10.0.50 · 02:cc', x: 960, y: 100, w: 170, h: 104 },
    { id: 'gateway', kind: 'net:router', label: 'Default gateway', sublabel: '10.10.0.1 · 02:01', x: 960, y: 420, w: 170, h: 104 },
  ],
  edges: [
    { id: 'pa', from: 'pc-a', to: 'switch', kind: 'net:link', fromSide: 'right', toSide: 'left', offset: [0, -20], route: [[400, 152], [400, 290]], text: 'port 1' },
    { id: 'pb', from: 'pc-b', to: 'switch', kind: 'net:link', fromSide: 'right', toSide: 'left', offset: [0, 20], route: [[400, 472], [400, 330]], text: 'port 2' },
    { id: 'ps', from: 'switch', to: 'server', kind: 'net:link', fromSide: 'right', toSide: 'left', offset: [-20, 0], route: [[800, 290], [800, 152]], text: 'port 3' },
    { id: 'pg', from: 'switch', to: 'gateway', kind: 'net:link', fromSide: 'right', toSide: 'left', offset: [20, 0], route: [[800, 330], [800, 472]], text: 'port 24' },
  ],
  steps: [
    {
      id: 'two-addresses', title: 'Two addresses for every device',
      caption: 'PC-A wants to reach the file server at 10.10.0.50. IP addresses get packets across networks, but on the local Ethernet frames are delivered by MAC address. PC-A knows the server’s IP, not its MAC.',
      actions: [{ do: 'highlight', target: ['pc-a', 'server'] }],
    },
    {
      id: 'arp-request', title: 'ARP request: who has 10.10.0.50?',
      caption: 'PC-A checks its ARP cache, finds nothing, and broadcasts an ARP request to ff:ff:ff:ff:ff:ff: “Who has 10.10.0.50? Tell 10.10.0.21.” A broadcast goes to every device in the VLAN.',
      actions: [{ do: 'packet', edge: 'pa', label: 'ARP who-has .50', colour: 'amber' }],
    },
    {
      id: 'learn-a', title: 'The switch learns PC-A’s port',
      caption: 'Every frame tells the switch where its sender is. It records PC-A’s MAC, 02:aa, against port 1 in its MAC address table. It learns from source addresses only.',
      actions: [{ do: 'badge', target: 'switch', text: '02:aa → port 1', tone: 'ok', sticky: true }],
    },
    {
      id: 'flood', title: 'Broadcasts are flooded',
      caption: 'The destination is broadcast, so the switch floods the frame out of every other port in the VLAN. PC-B and the gateway receive it too, see the IP isn’t theirs and ignore it.',
      actions: [
        { do: 'packet', edge: 'pb', label: 'flood', colour: 'amber', reverse: true },
        { do: 'packet', edge: 'ps', label: 'flood', colour: 'amber' },
        { do: 'packet', edge: 'pg', label: 'flood', colour: 'amber' },
      ],
    },
    {
      id: 'arp-reply', title: 'ARP reply, sent straight back',
      caption: 'The server answers by unicast: “10.10.0.50 is at 02:cc.” The switch learns 02:cc is on port 3, and already knows 02:aa is on port 1, so the reply goes out of port 1 only.',
      actions: [
        { do: 'packet', edge: 'ps', label: 'ARP reply 02:cc', colour: 'lime', reverse: true },
        { do: 'badge', target: 'switch', text: '02:cc → port 3', tone: 'ok', sticky: true, place: 'top-left', at: 900 },
        { do: 'packet', edge: 'pa', label: 'ARP reply', colour: 'lime', reverse: true, at: 1300 },
      ],
    },
    {
      id: 'cache', title: 'Both sides cache the answer',
      caption: 'PC-A stores 10.10.0.50 → 02:cc in its ARP cache and sends its data straight to that MAC. The switch now forwards between port 1 and port 3 only. Entries age out if unused, often after five minutes on the switch.',
      actions: [{ do: 'packet', edge: 'pa', label: 'data to 02:cc' }, { do: 'packet', edge: 'ps', label: 'data', at: 1000 }, { do: 'badge', target: 'pc-a', text: '.50 = 02:cc', tone: 'ok' }],
    },
    {
      id: 'other-subnet', title: 'A destination on another subnet',
      caption: 'To reach an internet address, PC-A sees it’s outside 10.10.0.0/24, so it ARPs for its default gateway, 10.10.0.1, and sends the frame to the gateway’s MAC with the far IP address inside. The router takes it from there.',
      actions: [{ do: 'packet', edge: 'pa', label: 'to MAC 02:01, IP 1.1.1.1' }, { do: 'packet', edge: 'pg', label: 'to gateway', at: 1000 }, { do: 'highlight', target: 'gateway', colour: 'violet' }],
    },
    {
      id: 'troubleshoot', title: 'Reading ARP problems',
      caption: 'Run arp -a to see the cache. “Incomplete” means no reply: wrong VLAN, a cable or a firewall. The same IP with two MACs means an address conflict. A MAC on an unexpected port can mean a loop or spoofing.',
      actions: [{ do: 'highlight', target: ['switch', 'pc-a'], colour: 'amber' }],
    },
  ],
  related: { tools: ['cidr-subnet-planner'], walkthroughs: ['vlan-8021q-trunking', 'dhcp-dora', 'spanning-tree-loops'] },
}
