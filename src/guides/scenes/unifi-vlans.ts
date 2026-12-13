import type { Scene } from '../../walkthroughs/types'

/** Firewalls wave: UniFi staff, IoT and guest VLANs on trunks and SSIDs, with zone policies on the gateway. Network notation. */
export const unifiVlansScene: Scene = {
  slug: 'guide-unifi-vlans',
  title: 'UniFi VLANs with zone-based firewall rules',
  summary: 'Staff, IoT and guest devices sit on separate VLANs. Switch uplinks and AP ports carry the VLANs tagged, access ports and SSIDs put each device on one network, and the gateway’s zone policies let staff reach IoT while IoT and guests can only reach the internet.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  groups: [],
  nodes: [
    { id: 'gw', kind: 'net:firewall', label: 'UniFi gateway', sublabel: 'zones · policies', x: 60, y: 180, w: 200, h: 104 },
    { id: 'switch', kind: 'net:switch', label: 'Switch', sublabel: 'trunk: Default + IoT + Guest', x: 360, y: 180, w: 220, h: 104 },
    { id: 'ap', kind: 'net:server', label: 'Access point', sublabel: 'SSIDs → networks', x: 660, y: 40, w: 200, h: 104 },
    { id: 'staff', kind: 'net:client', label: 'Staff', sublabel: 'Internal zone', x: 920, y: 40, w: 190, h: 104 },
    { id: 'iot', kind: 'net:server', label: 'IoT', sublabel: 'VLAN {{iotVlan}} · IoT zone', x: 920, y: 190, w: 190, h: 104 },
    { id: 'guest', kind: 'net:user', label: 'Guests', sublabel: 'VLAN {{guestVlan}} · Hotspot', x: 920, y: 340, w: 190, h: 104 },
  ],
  edges: [
    { id: 'gw-sw', from: 'gw', to: 'switch', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight', text: 'trunk' },
    { id: 'sw-ap', from: 'switch', to: 'ap', kind: 'net:link', fromSide: 'top', toSide: 'left', route: [[470, 92]], text: 'trunk' },
    { id: 'ap-staff', from: 'ap', to: 'staff', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'sw-iot', from: 'switch', to: 'iot', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'access port' },
    { id: 'sw-guest', from: 'switch', to: 'guest', kind: 'net:flow', fromSide: 'bottom', toSide: 'left', route: [[470, 392]] },
  ],
  steps: [
    { id: 'tag', title: 'Tagged on trunks, untagged at the edge', caption: 'Uplinks and AP ports carry every VLAN tagged; access ports and SSIDs put each device on one network.', actions: [{ do: 'packet', edge: 'gw-sw', label: 'VLANs', at: 200 }, { do: 'packet', edge: 'sw-iot', label: 'IoT', at: 900 }] },
    { id: 'policy', title: 'Zone policies', caption: 'Staff may reach IoT; IoT and guests are blocked from staff and only reach the internet.', actions: [{ do: 'badge', target: 'iot', text: 'blocked to staff', tone: 'fail', at: 300 }, { do: 'badge', target: 'guest', text: 'internet only', tone: 'ok', at: 900 }] },
  ],
  related: { walkthroughs: ['zero-trust-request-path'] },
}
