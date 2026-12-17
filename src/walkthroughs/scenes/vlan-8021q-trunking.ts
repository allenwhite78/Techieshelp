import type { Scene } from '../types'

/**
 * IEEE 802.1Q VLAN tagging: a 4-byte tag (TPID 0x8100, then PCP 3 bits, DEI 1 bit and a 12-bit VLAN ID) inserted
 * after the source MAC; VLAN IDs 1–4094 usable (0 and 4095 reserved). Access ports carry one VLAN untagged; trunk
 * ports carry several, tagged, plus at most one untagged (native) VLAN. Traffic between VLANs needs a router or
 * layer 3 switch ("router on a stick" uses one tagged sub-interface per VLAN). Addresses from RFC 1918.
 */
export const vlan8021qTrunking: Scene = {
  slug: 'vlan-8021q-trunking',
  title: 'VLANs and 802.1Q trunking',
  summary: 'How VLANs split one switch into separate networks, how an 802.1Q tag carries the VLAN across a trunk to another switch, what the native VLAN is, and how traffic gets between VLANs.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1200, h: 620 },
  groups: [
    { id: 'floor1', kind: 'zone', label: 'Floor 1', x: 20, y: 40, w: 360, h: 540 },
    { id: 'floor2', kind: 'zone', label: 'Floor 2', x: 820, y: 40, w: 360, h: 540 },
  ],
  nodes: [
    { id: 'pc-staff1', kind: 'net:client', label: 'Staff PC', sublabel: 'VLAN 10 · 10.10.0.21', x: 60, y: 90, w: 170, h: 104 },
    { id: 'phone1', kind: 'net:client', label: 'Guest laptop', sublabel: 'VLAN 20 · 10.20.0.35', x: 60, y: 420, w: 170, h: 104 },
    { id: 'sw1', kind: 'net:switch', label: 'Switch 1', sublabel: 'access + trunk ports', x: 250, y: 258, w: 150, h: 104 },
    { id: 'router', kind: 'net:router', label: 'Router / L3 switch', sublabel: 'gateways .1 per VLAN', x: 515, y: 60, w: 170, h: 104 },
    { id: 'sw2', kind: 'net:switch', label: 'Switch 2', sublabel: 'access + trunk ports', x: 800, y: 258, w: 150, h: 104 },
    { id: 'pc-staff2', kind: 'net:client', label: 'Staff PC', sublabel: 'VLAN 10 · 10.10.0.40', x: 970, y: 90, w: 170, h: 104 },
    { id: 'printer', kind: 'net:server', label: 'Printer', sublabel: 'VLAN 20 · 10.20.0.9', x: 970, y: 420, w: 170, h: 104 },
  ],
  edges: [
    { id: 'a1', from: 'pc-staff1', to: 'sw1', kind: 'net:link', fromSide: 'right', toSide: 'top', route: [[325, 142]] },
    { id: 'a2', from: 'phone1', to: 'sw1', kind: 'net:link', fromSide: 'right', toSide: 'bottom', route: [[325, 472]] },
    { id: 'trunk', from: 'sw1', to: 'sw2', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight', text: '802.1Q trunk' },
    { id: 'up', from: 'sw1', to: 'router', kind: 'net:link', fromSide: 'top', toSide: 'left', offset: [30, 0], route: [[355, 112]], text: 'trunk' },
    { id: 'a3', from: 'sw2', to: 'pc-staff2', kind: 'net:link', fromSide: 'top', toSide: 'left', route: [[875, 142]] },
    { id: 'a4', from: 'sw2', to: 'printer', kind: 'net:link', fromSide: 'bottom', toSide: 'left', route: [[875, 472]] },
  ],
  steps: [
    {
      id: 'one-switch', title: 'One switch, several networks',
      caption: 'Without VLANs every port on a switch is one broadcast domain: every device hears every broadcast and can reach every other. VLANs split the switch into separate layer 2 networks, here VLAN 10 for staff and VLAN 20 for guests and printers.',
      actions: [{ do: 'highlight', target: ['pc-staff1', 'pc-staff2'] }, { do: 'highlight', target: ['phone1', 'printer'], colour: 'amber' }],
    },
    {
      id: 'access', title: 'Access ports: one VLAN, no tag',
      caption: 'The PC’s port is an access port in VLAN 10. The PC sends ordinary Ethernet frames and never knows about VLANs; the switch remembers which VLAN each frame came in on.',
      actions: [{ do: 'packet', edge: 'a1', label: 'untagged frame' }, { do: 'badge', target: 'sw1', text: 'port 3 = VLAN 10', tone: 'ok', at: 900 }],
    },
    {
      id: 'tag', title: 'The trunk adds an 802.1Q tag',
      caption: 'To carry several VLANs over one cable, the trunk port inserts a 4-byte 802.1Q tag after the source MAC: 0x8100, a priority, and the 12-bit VLAN ID. That gives VLANs 1 to 4094.',
      actions: [{ do: 'packet', edge: 'trunk', label: 'tag VLAN 10', colour: 'violet' }, { do: 'label', edge: 'trunk', text: '[dst][src][0x8100 | VID 10][type][data]', pos: 0.5 }],
    },
    {
      id: 'strip', title: 'Switch 2 delivers it, untagged',
      caption: 'Switch 2 reads the tag, sends the frame only to ports in VLAN 10, and strips the tag on the access port. The staff PCs on two floors are now on the same network; the printer in VLAN 20 never sees the frame.',
      actions: [{ do: 'packet', edge: 'a3', label: 'untagged', at: 200 }, { do: 'dim', except: ['pc-staff1', 'sw1', 'sw2', 'pc-staff2', 'trunk', 'a1', 'a3'] }],
    },
    {
      id: 'isolation', title: 'Broadcasts stay inside their VLAN',
      caption: 'A guest laptop’s ARP or DHCP broadcast is flooded only to VLAN 20 ports, including across the trunk with tag 20. Staff devices never receive it. Separate VLANs mean separate broadcast domains and separate subnets.',
      actions: [{ do: 'packet', edge: 'a2', label: 'broadcast', colour: 'amber' }, { do: 'packet', edge: 'trunk', label: 'tag VLAN 20', colour: 'amber', at: 900 }, { do: 'packet', edge: 'a4', label: 'VLAN 20 only', colour: 'amber', at: 1900 }],
    },
    {
      id: 'routing', title: 'Between VLANs means routing',
      caption: 'A guest can only reach a staff PC through a router or layer 3 switch. The router has one tagged sub-interface per VLAN, 10.10.0.1 and 10.20.0.1, and its firewall rules decide what may cross. That’s where guest isolation is enforced.',
      actions: [{ do: 'packet', edge: 'up', label: 'tag 20 in', colour: 'amber' }, { do: 'packet', edge: 'up', label: 'tag 10 out', reverse: true, at: 1300 }, { do: 'badge', target: 'router', text: 'rules: 20 → 10 denied', tone: 'warn' }],
    },
    {
      id: 'native', title: 'The native VLAN',
      caption: 'A trunk can carry one VLAN untagged, the native VLAN, often VLAN 1 by default. Both ends must agree, or untagged frames land in the wrong VLAN. Many teams set the native VLAN to an unused ID and tag everything else.',
      actions: [{ do: 'highlight', target: ['sw1', 'sw2'], colour: 'amber' }, { do: 'badge', target: 'sw2', text: 'native VLAN must match', tone: 'warn' }],
    },
    {
      id: 'troubleshoot', title: 'When a VLAN doesn’t work',
      caption: 'Check the access port’s VLAN, that the VLAN is allowed on every trunk in the path, that the native VLAN matches at both ends, and that the device’s IP address and gateway belong to that VLAN’s subnet.',
      actions: [{ do: 'highlight', target: ['trunk', 'up'], colour: 'rose' }],
    },
  ],
  related: { tools: ['cidr-subnet-planner'], walkthroughs: ['dhcp-dora', 'arp-mac-learning', 'spanning-tree-loops'] },
}
