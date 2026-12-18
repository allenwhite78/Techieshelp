import type { Scene } from '../types'

/**
 * Traceroute sends probes with increasing TTL (hop limit in IPv6); each router decrements it and, at zero, drops the
 * packet and returns ICMP Time Exceeded. Windows tracert uses ICMP Echo; Linux traceroute uses UDP to high ports by
 * default. Path MTU Discovery (RFC 1191, RFC 8201): with Don't Fragment set, a router whose next link is smaller
 * drops the packet and returns ICMP Type 3 Code 4 (IPv4) or ICMPv6 Packet Too Big (Type 2) with the MTU; IPv6
 * routers never fragment and the IPv6 minimum MTU is 1280. Filtering those ICMP messages creates a PMTU black hole.
 * Ping test sizes: 1472 data + 8 ICMP + 20 IPv4 = 1500. TCP MSS = MTU − 40 for IPv4. Addresses: RFC 1918 and 5737.
 */
export const tracerouteMtu: Scene = {
  slug: 'traceroute-mtu',
  title: 'Traceroute and MTU problems explained',
  summary: 'How traceroute finds each hop using TTL and ICMP Time Exceeded, how Path MTU Discovery works, why blocking ICMP creates black holes where big packets vanish, and how to test and fix MTU.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1200, h: 520 },
  nodes: [
    { id: 'pc', kind: 'net:client', label: 'Laptop', sublabel: '192.168.1.20', x: 20, y: 220, w: 150, h: 104 },
    { id: 'r1', kind: 'net:router', label: 'Home router', sublabel: 'hop 1', x: 280, y: 220, w: 150, h: 104 },
    { id: 'r2', kind: 'net:router', label: 'ISP router', sublabel: 'hop 2 · 198.51.100.1', x: 540, y: 220, w: 150, h: 104 },
    { id: 'vpn', kind: 'net:firewall', label: 'Tunnel gateway', sublabel: 'hop 3 · next link MTU 1400', x: 785, y: 220, w: 165, h: 104 },
    { id: 'srv', kind: 'net:server', label: 'Web server', sublabel: '203.0.113.50', x: 1040, y: 220, w: 145, h: 104 },
  ],
  edges: [
    { id: 'l1', from: 'pc', to: 'r1', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'l2', from: 'r1', to: 'r2', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'l3', from: 'r2', to: 'vpn', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'l4', from: 'vpn', to: 'srv', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight', text: 'MTU 1400' },
  ],
  steps: [
    {
      id: 'ttl', title: 'Every router lowers the TTL',
      caption: 'Each IP packet carries a TTL (hop limit in IPv6). Every router takes one off; at zero it drops the packet and sends back an ICMP Time Exceeded message from its own address. That stops packets looping forever, and traceroute uses it.',
      actions: [{ do: 'packet', edge: 'l1', label: 'TTL 64' }, { do: 'packet', edge: 'l2', label: 'TTL 63', at: 700 }, { do: 'packet', edge: 'l3', label: 'TTL 62', at: 1400 }],
    },
    {
      id: 'hop1', title: 'TTL 1 reveals the first hop',
      caption: 'Traceroute sends its first probes with TTL 1. The home router drops them and replies “time exceeded”, which tells the laptop the router’s address and how long the round trip took. Three probes give three times.',
      actions: [{ do: 'packet', edge: 'l1', label: 'TTL 1' }, { do: 'packet', edge: 'l1', label: 'Time Exceeded', colour: 'amber', reverse: true, at: 900 }, { do: 'badge', target: 'r1', text: 'hop 1: 1 ms', tone: 'ok', at: 1500 }],
    },
    {
      id: 'hops', title: 'Then TTL 2, 3 and so on',
      caption: 'Each round goes one hop further until the server itself answers. Windows tracert sends ICMP pings; Linux traceroute sends UDP by default. A row of asterisks just means that router doesn’t reply to probes, not that it’s broken.',
      actions: [{ do: 'packet', edge: 'l2', label: 'TTL 2' }, { do: 'badge', target: 'r2', text: 'hop 2: 9 ms', tone: 'ok', at: 700 }, { do: 'badge', target: 'vpn', text: 'hop 3: * * *', tone: 'warn', at: 1300 }, { do: 'badge', target: 'srv', text: 'hop 4: 21 ms', tone: 'ok', at: 1900 }],
    },
    {
      id: 'mtu', title: 'MTU: the biggest packet a link carries',
      caption: 'Ethernet carries up to 1,500 bytes per packet. Tunnels add their own headers, so the link beyond a VPN, PPPoE or GRE gateway carries less: here 1,400. A full-size packet no longer fits.',
      actions: [{ do: 'highlight', target: 'vpn', colour: 'amber' }],
    },
    {
      id: 'pmtud', title: 'Path MTU Discovery',
      caption: 'Most packets have Don’t Fragment set. The gateway drops the 1,500-byte packet and sends back ICMP “fragmentation needed” (IPv6: Packet Too Big) saying 1,400. The laptop resends smaller packets and remembers the limit for that path.',
      actions: [{ do: 'packet', edge: 'l3', label: '1500, DF' }, { do: 'packet', edge: 'l3', label: 'Frag needed: 1400', colour: 'amber', reverse: true, at: 900 }, { do: 'packet', edge: 'l4', label: '1400', colour: 'lime', at: 1800 }],
    },
    {
      id: 'blackhole', title: 'The black hole',
      caption: 'If a firewall drops that ICMP message, the laptop never learns the limit and big packets just vanish. Ping and small pages work, but TLS handshakes, file copies and VPN traffic hang. This is why “block all ICMP” causes outages.',
      actions: [{ do: 'packet', edge: 'l3', label: '1500, DF' }, { do: 'badge', target: 'vpn', text: 'ICMP blocked: silent drop', tone: 'fail', at: 900 }, { do: 'highlight', target: ['pc', 'srv'], colour: 'rose', at: 900 }],
    },
    {
      id: 'test', title: 'Testing the path',
      caption: 'Ping with Don’t Fragment and a set size: ping -f -l 1472 (Windows) or ping -M do -s 1472 (Linux). 1,472 bytes of data plus 28 bytes of headers is 1,500. Lower the size until it works; add 28 to get the path MTU.',
      actions: [{ do: 'badge', target: 'pc', text: '1372 + 28 = 1400', tone: 'ok' }, { do: 'packet', edge: 'l1', label: 'ping -M do -s 1372' }],
    },
    {
      id: 'fix', title: 'Fixing it',
      caption: 'Allow ICMP “fragmentation needed” and ICMPv6 Packet Too Big through firewalls. On tunnels, clamp the TCP MSS (MTU minus 40 for IPv4) so TCP picks a size that fits, or lower the tunnel interface MTU. IPv6 links must carry at least 1,280.',
      actions: [{ do: 'badge', target: 'vpn', text: 'MSS clamp 1360', tone: 'ok' }, { do: 'highlight', target: ['vpn', 'srv'], colour: 'lime' }],
    },
  ],
  related: { tools: ['mtu-mss-calculator', 'vpn-tunnel-builder'], walkthroughs: ['tcp-handshake', 'wireguard-handshake', 'nat-traversal-cgnat'] },
}
