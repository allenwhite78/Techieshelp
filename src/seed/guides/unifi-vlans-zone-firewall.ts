/**
 * Firewalls wave (content plan order 6, G4), guide 3: UniFi VLANs with the zone-based firewall. Lock-out risk (changing
 * the native VLAN or tagging on uplink ports can cut off switches and APs), so a draft for Chalks.
 * Sources checked 13 Dec 2026 (help.ui.com; read directly or from Ubiquiti's own help-centre snippets):
 * - Creating Virtual Networks (VLANs): Settings > Networks, create a virtual network, name, optional VLAN ID, subnet,
 *   DHCP, isolation, content filtering, DNS, Apply Changes; each SSID maps to a single VLAN; VLANs can be assigned to switch
 *   ports.
 * - Switch Port VLAN Assignment (Trunk & Access Ports): native VLAN = untagged traffic and directly connected devices;
 *   tagged VLANs = other VLANs allowed through; trunk vs access ports; Ports tab, select the port, set the Native
 *   VLAN / Network; an AP's switch port native VLAN should never be the same as a network that AP broadcasts.
 * - Virtual Network (VLAN) Troubleshooting: the VLAN Viewer in the Ports tab; WiFi fails if its VLAN is the native VLAN of
 *   the AP's port or isn't tagged on an upstream port.
 * - Zone-Based Firewalls in UniFi: default zones Internal, External, Gateway, VPN, Hotspot, DMZ (locked); defaults
 *   (Gateway → External allow; others → External block invalid then allow; External → others allow return, block
 *   invalid, block all); custom zones (up to 30), one zone per network, assign when creating or editing a network;
 *   Network 9.4: Settings > Zones > Create Policy or Settings > Policy Table > Create New Policy; Allow / Block / Reject,
 *   Auto Allow Return Traffic, IP version, protocol, ports, connection state, syslog, schedule; custom policies above
 *   built-in ones, Reorder; deleting a custom zone deletes its policies.
 * - Segmentation overview: ZBF on gateways for inter-VLAN control; Network Isolation (Settings > Networks > the network >
 *   Network Isolation) blocks inter-VLAN traffic in one click; ACLs on switches; Client Isolation on APs.
 * - Assigning VLANs to WiFi: an SSID's Network setting maps it to one VLAN.
 * Not run here (no UniFi hardware). Menu labels may differ slightly on UniFi Network 10.x; the zone pages cite 9.3/9.4
 * paths.
 */
import type { GuideSeed } from '.'

const UI = 'https://help.ui.com/hc/en-us/articles'
const S = {
  vlans: { title: 'Creating virtual networks (VLANs)', url: `${UI}/9761080275607` },
  ports: { title: 'Switch port VLAN assignment (trunk and access ports)', url: `${UI}/26136855808919` },
  troubleshoot: { title: 'Virtual network (VLAN) troubleshooting', url: `${UI}/9592924981911` },
  zbf: { title: 'Zone-based firewalls in UniFi', url: `${UI}/115003173168` },
  segmentation: { title: 'Network segmentation in UniFi', url: 'https://help.ui.com/hc/articles/18965560820247' },
  wifi: { title: 'Assigning VLANs to WiFi networks', url: `${UI}/26136823938583` },
  backups: { title: 'Backups and migration in UniFi', url: `${UI}/360008976393` },
}

export const unifiVlansZoneFirewall: GuideSeed = {
  slug: 'unifi-vlans-zone-firewall',
  title: 'UniFi VLANs and zone-based firewall rules',
  summary: 'Split a UniFi network into staff, IoT and guest VLANs, carry them on the right switch ports and SSIDs without cutting off your access points, and use the zone-based firewall to let staff reach IoT devices while IoT and guests can only reach the internet.',
  outcome: 'By the end staff, IoT and guest devices sit on separate VLANs and subnets, each SSID and access port puts devices on the right one, and the zone-based firewall blocks IoT and guests from your staff network while still letting them online.',
  inShort: 'In Settings → Networks create an IoT and a guest virtual network, each with its own VLAN ID, subnet and DHCP. Put IoT in a custom zone and guest in the Hotspot zone. In the Ports tab, keep uplinks and AP ports on the management network as native VLAN with the new VLANs tagged, and set access ports to a single native VLAN. Map each SSID to its network, then add zone policies: Internal → IoT allow (with return traffic), IoT → Internal block, and leave the built-in External rules. Check with the VLAN Viewer.',
  keyPoints: [
    { point: 'A port’s native VLAN carries untagged traffic and is what directly connected devices join; tagged VLANs are the extra ones allowed through (a trunk).' },
    { point: 'Never set an AP’s switch-port native VLAN to a network the AP broadcasts, and make sure every SSID’s VLAN is tagged on every upstream port to the gateway.' },
    { point: 'The zone-based firewall groups networks into zones; each network belongs to one zone, and custom policies sit above the built-in ones.' },
    { point: 'Network Isolation is a one-click way to block a VLAN from other VLANs; zone policies give finer control, such as staff → IoT allowed but not the reverse.' },
    { point: 'Change uplink and AP ports last, one at a time, with a wired laptop on the management network.' },
  ],
  guideType: 'baseline',
  category: 'firewalls-vpn',
  vendors: ['ubiquiti'],
  product: 'UniFi Network',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'No extra cost: VLANs and the zone-based firewall are part of UniFi Network on a UniFi gateway',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'UniFi Network 9.x and 10.x with zone-based firewalling, a UniFi gateway or Cloud Gateway, UniFi switches and APs (December 2026)',
  licences: 'None.',
  roles: [{ role: 'UniFi Network admin (Site Admin or Super Admin)' }],
  prerequisites: [
    { item: 'A UniFi gateway or Cloud Gateway running UniFi Network 9.x or later with zone-based firewalling turned on.' },
    { item: 'A wired laptop on the default (management) network, and physical access to the switches.' },
    { item: 'An address plan: for example staff on the default network, IoT on VLAN {{iotVlan}} ({{iotSubnet}}) and guest on VLAN {{guestVlan}} ({{guestSubnet}}).' },
  ],
  blastRadius: 'Adds two networks, changes the native and tagged VLANs on the switch ports you edit, maps SSIDs and adds firewall policies. A wrong native VLAN or missing tag on an uplink or AP port can take that switch or AP offline.',
  productionWarning: 'Do this in a quiet hour. Make port changes one at a time, starting at the edge (access ports), and leave uplinks and AP ports until last.',
  lockout: {
    beforeYouStart: 'Download a System Config Backup first (Settings → Control Plane → Backups on a UniFi console). Work from a laptop wired to a port on the default network that you aren’t going to change, and keep it there until the end.',
    undo: 'Set the affected port back to the default network as native VLAN with all VLANs allowed (or restore the backup); delete the custom policies; remove the network from the SSID. A switch or AP that lost its uplink comes back once its upstream port is corrected.',
  },
  sceneSlug: 'guide-unifi-vlans',
  variables: [
    { key: 'iotVlan', label: 'IoT VLAN ID', default: '30', pattern: '^\\d{1,4}$' },
    { key: 'iotSubnet', label: 'IoT gateway and subnet', default: '10.30.0.1/24', pattern: '^[0-9.]+/\\d{1,2}$' },
    { key: 'guestVlan', label: 'Guest VLAN ID', default: '40', pattern: '^\\d{1,4}$' },
    { key: 'guestSubnet', label: 'Guest gateway and subnet', default: '10.40.0.1/24', pattern: '^[0-9.]+/\\d{1,2}$' },
  ],
  steps: [
    {
      key: 'networks',
      title: 'Create the IoT and guest networks',
      diagramFocus: ['gw'],
      why: 'Each virtual network is a VLAN with its own subnet and DHCP scope on the UniFi gateway. Putting IoT in its own custom zone and guest in the Hotspot zone lets the zone-based firewall treat them differently from your staff network.',
      portal: {
        breadcrumb: [{ item: 'UniFi Network' }, { item: 'Settings' }, { item: 'Networks' }, { item: 'New Virtual Network' }],
        settings: [
          { setting: 'IoT: name, VLAN ID, gateway/subnet', value: 'IoT, {{iotVlan}}, {{iotSubnet}}, DHCP on' },
          { setting: 'IoT: zone', value: 'A new custom zone “IoT”' },
          { setting: 'Guest: name, VLAN ID, gateway/subnet', value: 'Guest, {{guestVlan}}, {{guestSubnet}}, DHCP on' },
          { setting: 'Guest: zone', value: 'Hotspot' },
        ],
      },
      watchOut: 'Each network belongs to exactly one zone. Pick subnets that don’t overlap any VPN or remote site you connect to.',
      verify: { expected: 'Both networks listed under Settings → Networks with their VLAN IDs and subnets, and in the zone matrix under the right zones.' },
      rollback: 'Delete the network (after removing it from any SSID and port).',
      sources: [S.vlans, S.zbf, S.backups],
    },
    {
      key: 'access-ports',
      title: 'Put wired IoT devices on access ports',
      diagramFocus: ['switch', 'iot'],
      why: 'An access port carries one native (untagged) VLAN, so whatever is plugged in joins that network. Setting the native VLAN to IoT on the ports where IoT devices plug in puts them on VLAN {{iotVlan}} without any setting on the device.',
      portal: {
        breadcrumb: [{ item: 'UniFi Network' }, { item: 'Ports' }, { item: 'a switch' }, { item: 'the port' }],
        settings: [
          { setting: 'Native VLAN / Network', value: 'IoT' },
          { setting: 'Tagged VLAN management', value: 'Block all (an access port)' },
        ],
      },
      watchOut: 'Start with one IoT device’s port and check it gets an address from {{iotSubnet}} before changing others. Don’t touch uplink or AP ports in this step.',
      verify: { expected: 'The device appears under Clients on the IoT network with an address from {{iotSubnet}}.' },
      rollback: 'Set the port’s Native VLAN back to Default.',
      sources: [S.ports],
    },
    {
      key: 'trunks',
      title: 'Carry the VLANs on uplinks and AP ports',
      diagramFocus: ['switch', 'ap', 'gw'],
      why: 'Uplinks between switches and the gateway, and the ports APs plug into, are trunks: they keep the management network as native VLAN and carry IoT and Guest tagged. Ubiquiti warns that an AP’s port must never have a network the AP broadcasts as its native VLAN, and that every SSID’s VLAN must be tagged on every upstream port.',
      portal: {
        breadcrumb: [{ item: 'UniFi Network' }, { item: 'Ports' }, { item: 'uplink and AP ports' }],
        settings: [
          { setting: 'Native VLAN / Network', value: 'Default (management)' },
          { setting: 'Tagged VLAN management', value: 'Allow all, or Custom with IoT and Guest' },
        ],
      },
      watchOut: 'This is where lock-outs happen: change one port, wait for the device beyond it to show as online, then do the next. Use the VLAN Viewer in the Ports tab to check tagging along each path.',
      verify: { expected: 'Every switch and AP online, and the VLAN Viewer showing IoT and Guest tagged on every port between the APs and the gateway.' },
      rollback: 'Set the port back to Default native with all VLANs allowed.',
      sources: [S.ports, S.troubleshoot],
    },
    {
      key: 'ssids',
      title: 'Map each SSID to its network',
      diagramFocus: ['ap', 'iot', 'guest'],
      why: 'Each SSID maps to one VLAN, so devices joining the IoT SSID land on VLAN {{iotVlan}} and guests on VLAN {{guestVlan}}.',
      portal: {
        breadcrumb: [{ item: 'UniFi Network' }, { item: 'Settings' }, { item: 'WiFi' }, { item: 'Create New' }],
        settings: [
          { setting: 'IoT SSID: Network', value: 'IoT (WPA2 for older devices if needed)' },
          { setting: 'Guest SSID: Network', value: 'Guest' },
        ],
      },
      watchOut: 'If a new SSID’s clients can’t get an address, its VLAN is almost always missing as a tag on a port between the AP and the gateway, or is the AP port’s native VLAN.',
      verify: { expected: 'A phone joining each SSID gets an address from that network’s subnet.' },
      rollback: 'Delete the SSID or set its Network back to Default.',
      sources: [S.wifi, S.vlans, S.troubleshoot],
    },
    {
      key: 'policies',
      title: 'Add the zone policies',
      diagramFocus: ['gw', 'iot', 'staff'],
      why: 'Custom policies take precedence over the built-in ones. Allowing Internal → IoT with return traffic lets staff control IoT devices; blocking IoT → Internal stops a compromised device reaching your PCs and servers. The Hotspot zone already only allows return traffic to Internal by default; an explicit Hotspot → Internal block keeps that clear in your policy table. The built-in rules already let every zone out to the internet and block unsolicited traffic coming in from it.',
      portal: {
        breadcrumb: [{ item: 'Settings' }, { item: 'Policy Table' }, { item: 'Create New Policy' }],
        settings: [
          { setting: 'Staff to IoT', value: 'Source Internal, destination IoT, Allow, Auto Allow Return Traffic on' },
          { setting: 'IoT to staff', value: 'Source IoT, destination Internal, Block' },
          { setting: 'Guest to staff', value: 'Source Hotspot, destination Internal, Block' },
          { setting: 'Order', value: 'Reorder so the allow sits above the blocks' },
        ],
      },
      watchOut: 'Deleting a custom zone deletes its policies too. If you only need “keep this VLAN to itself”, Network Isolation on the network does it in one click.',
      verify: { expected: 'From an IoT device, a ping to a staff PC fails; from a staff PC, the IoT device’s web page opens; both reach the internet.' },
      rollback: 'Delete or disable the custom policies.',
      sources: [S.zbf, S.segmentation],
    },
  ],
  finalChecks: 'Every switch and AP is online. Staff, IoT and guest devices get addresses from their own subnets. IoT and guest devices can’t reach staff devices, staff can reach IoT, and everyone reaches the internet.',
  teardown: 'Move devices back to the default network, remove the SSIDs and port settings, delete the custom policies and zone, then delete the networks.',
  goodLooksLike: [
    { item: 'Every switch and access point stays online after the VLAN changes.' },
    { item: 'Staff, IoT and guest devices each get addresses from their own subnet.' },
    { item: 'Each SSID maps to the right network, and wired IoT devices sit on access ports for the IoT network.' },
    { item: 'IoT and guest devices can’t reach staff devices; staff can reach IoT devices.' },
    { item: 'Every network reaches the internet.' },
  ],
  related: {
    tools: ['cidr-subnet-planner', 'wifi-planner', 'port-lookup', 'firewall-rule-translator'],
    walkthroughs: ['zero-trust-request-path', 'nat-port-forwarding'],
    articles: ['ot-network-segmentation-purdue-iec62443', 'firewall-rule-syntax-iptables-asa-nsg-aws'],
    cheatSheets: ['subnetting-cidr', 'common-ports'],
    guides: ['pfsense-baseline', 'opnsense-baseline', 'mikrotik-routeros-baseline'],
  },
  nextSteps: [
    { label: 'Subnet calculator', href: '/apps/cidr-subnet-planner' },
    { label: 'Wi-Fi planner', href: '/apps/wifi-planner' },
  ],
  faqs: [
    { question: 'What is the difference between a native and a tagged VLAN?', answer: 'The native VLAN carries untagged traffic and is the network a directly connected device joins. Tagged VLANs are any others allowed through the port, which makes it a trunk.' },
    { question: 'Why can’t clients connect to my new SSID?', answer: 'Usually its VLAN isn’t tagged on a switch port between the AP and the gateway, or it’s set as the native VLAN of the AP’s own port. The VLAN Viewer in the Ports tab shows both.' },
    { question: 'Network Isolation or zone policies?', answer: 'Network Isolation blocks a VLAN from all other VLANs in one click. Zone policies are finer: they can allow staff to reach IoT while blocking the reverse.' },
    { question: 'What zones does UniFi create?', answer: 'Internal, External, Gateway, VPN, Hotspot and DMZ. They can’t be removed; you can add up to 30 custom zones in total.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 60,
  reviewNotes: 'Written 13 Dec 2026 by build chat 2 (firewalls wave). Lock-out risk (native VLAN and tagging on uplink and AP ports), so a draft for Chalks. From Ubiquiti’s help centre: creating virtual networks, switch port VLAN assignment, VLAN troubleshooting, zone-based firewalls, network segmentation and WiFi VLAN assignment. Not run here (no UniFi hardware). The zone pages give Network 9.3/9.4 menu paths; labels on 10.x may differ slightly. The three custom policies use the documented policy fields; which flows to allow is our design, not Ubiquiti’s. Check at the 60-day review.',
}
