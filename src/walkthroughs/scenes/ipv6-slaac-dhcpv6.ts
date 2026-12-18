import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * IPv6 address assignment. Every interface first forms a link-local fe80::/64 address. Router Solicitation and
 * Router Advertisement are ICMPv6 Neighbor Discovery (RFC 4861); the RA's M (managed) and O (other) flags and
 * the prefix option's A (autonomous) flag say whether to use SLAAC (RFC 4862), stateless DHCPv6 (O only) or
 * stateful DHCPv6 (M, RFC 8415: Solicit / Advertise / Request / Reply). The default gateway always comes from the
 * RA: DHCPv6 has no router option. DNS comes from the RA's RDNSS option (RFC 8106) or DHCPv6. Duplicate Address
 * Detection uses Neighbor Solicitation. Android does not request addresses with stateful DHCPv6. Interface IDs:
 * stable-privacy (RFC 7217) and temporary (RFC 8981). Documentation prefix 2001:db8::/32 (RFC 3849).
 */
export const ipv6SlaacDhcpv6: Scene = {
  slug: 'ipv6-slaac-dhcpv6',
  title: 'IPv6 address assignment: SLAAC vs DHCPv6',
  summary: 'How an IPv6 device gets its addresses: link-local first, then a Router Advertisement whose flags decide between SLAAC, stateless DHCPv6 and stateful DHCPv6, plus where the gateway and DNS come from.',
  category: 'networking',
  notation: 'sequence',
  canvas: { w: 1200, h: 640 },
  nodes: lifelines([{ id: 'host', label: 'Laptop' }, { id: 'router', label: 'Router 2001:db8:10::1' }, { id: 'dhcp', label: 'DHCPv6 server' }], 1200, { w: 240 }),
  edges: messages([
    ['rs', 'host', 'router', 'Router Solicitation (to ff02::2)'],
    ['ra', 'router', 'host', 'Router Advertisement: prefix 2001:db8:10::/64, flags', true],
    ['dad', 'host', 'router', 'Neighbor Solicitation: is this address in use? (DAD)'],
    ['info', 'host', 'dhcp', 'Information-request (stateless: DNS only)'],
    ['inforeply', 'dhcp', 'host', 'Reply: DNS servers, search domain', true],
    ['solicit', 'host', 'dhcp', 'Solicit (to ff02::1:2)'],
    ['advertise', 'dhcp', 'host', 'Advertise', true],
    ['request', 'host', 'dhcp', 'Request'],
    ['reply', 'dhcp', 'host', 'Reply: 2001:db8:10::4a, DNS', true],
  ], { y0: 120, step: 52 }),
  steps: [
    {
      id: 'link-local', title: 'Link-local first',
      caption: 'Before anything else the laptop gives itself a link-local address in fe80::/64. It only works on this network segment, but it’s enough to talk to the router and to a DHCPv6 server. There is no IPv6 equivalent of a DHCP broadcast.',
      actions: [{ do: 'badge', target: 'host', text: 'fe80::… link-local', tone: 'ok', sticky: true }, { do: 'highlight', target: 'host' }],
    },
    {
      id: 'ra', title: 'Ask the routers',
      caption: 'The laptop sends a Router Solicitation to all routers. The router answers with a Router Advertisement (routers also send them every few minutes unasked). The RA carries the prefix, the router’s own address as default gateway, and three flags.',
      actions: [{ do: 'draw', edge: 'rs' }, { do: 'packet', edge: 'rs', label: 'RS' }, { do: 'draw', edge: 'ra', at: 900 }, { do: 'packet', edge: 'ra', label: 'RA', colour: 'lime', at: 900 }],
    },
    {
      id: 'flags', title: 'The flags decide the method',
      caption: 'A (in the prefix option) means “build your own address from this prefix”. O means “ask DHCPv6 for other settings, like DNS”. M means “get your address from DHCPv6”. The gateway always comes from the RA, whatever the flags say.',
      actions: [{ do: 'badge', target: 'router', text: 'A=1  O=1  M=0' }, { do: 'highlight', target: 'router', colour: 'violet' }],
    },
    {
      id: 'slaac', title: 'SLAAC: build your own address',
      caption: 'With A set, the laptop joins the /64 prefix to an interface ID it makes itself: today a stable random one, plus temporary ones for privacy that change over time. It checks nobody else has the address (Duplicate Address Detection), then uses it.',
      actions: [{ do: 'draw', edge: 'dad' }, { do: 'packet', edge: 'dad', label: 'DAD', colour: 'violet' }, { do: 'badge', target: 'host', text: '2001:db8:10::9c1f:…', tone: 'ok', at: 900 }],
    },
    {
      id: 'stateless', title: 'Stateless DHCPv6: DNS only',
      caption: 'With O set, the laptop keeps its SLAAC address but asks a DHCPv6 server for DNS servers and a search domain. The RA can also carry DNS servers itself (the RDNSS option), which every major OS now reads; set both to be safe.',
      actions: [{ do: 'draw', edge: 'info' }, { do: 'packet', edge: 'info', label: 'Info-request' }, { do: 'draw', edge: 'inforeply', at: 900 }, { do: 'packet', edge: 'inforeply', label: 'DNS', colour: 'lime', at: 900 }],
    },
    {
      id: 'stateful', title: 'Stateful DHCPv6: the server hands out addresses',
      caption: 'With M set, the laptop runs the four-message exchange: Solicit, Advertise, Request, Reply. The server records which address it gave to which device, like DHCP for IPv4. Many hosts still form a SLAAC address too if A is also set.',
      actions: [{ do: 'draw', edge: 'solicit' }, { do: 'packet', edge: 'solicit', label: 'Solicit' }, { do: 'draw', edge: 'advertise', at: 800 }, { do: 'packet', edge: 'advertise', label: 'Advertise', colour: 'violet', at: 800 }, { do: 'draw', edge: 'request', at: 1600 }, { do: 'packet', edge: 'request', label: 'Request', at: 1600 }, { do: 'draw', edge: 'reply', at: 2400 }, { do: 'packet', edge: 'reply', label: 'Reply', colour: 'lime', at: 2400 }],
    },
    {
      id: 'which', title: 'Which one to use',
      caption: 'SLAAC with DNS in the RA works on every device, including Android, which doesn’t take addresses from stateful DHCPv6. Stateful DHCPv6 suits networks that need a record of who had which address, but plan for devices that ignore it.',
      actions: [{ do: 'highlight', target: ['host', 'router'], colour: 'lime' }, { do: 'dim', except: ['host', 'router', 'rs', 'ra', 'dad'] }],
    },
    {
      id: 'troubleshoot', title: 'When a device has no IPv6',
      caption: 'Only a fe80:: address means no RA arrived: check the router sends them and nothing filters ICMPv6. An address but no internet usually means a wrong prefix or no route back. Run ipconfig or ip -6 addr, and check the “default router” line.',
      actions: [{ do: 'badge', target: 'host', text: 'only fe80::? no RA', tone: 'warn' }, { do: 'highlight', target: 'router', colour: 'amber' }],
    },
  ],
  related: { tools: ['ipv6-planner', 'cidr-subnet-planner'], walkthroughs: ['dhcp-dora', 'arp-mac-learning', 'dns-resolution'] },
}
