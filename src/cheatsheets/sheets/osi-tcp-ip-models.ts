import type { Sheet } from '../types'

const LAYERS = [
  ['7', 'Application', '#0E7490'],
  ['6', 'Presentation', '#0E7490'],
  ['5', 'Session', '#0E7490'],
  ['4', 'Transport', '#1D4ED8'],
  ['3', 'Network', '#6D28D9'],
  ['2', 'Data link', '#4D7C0F'],
  ['1', 'Physical', '#4D7C0F'],
] as const

/** OSI on the left, TCP/IP on the right, with the layers lined up. */
function diagram(): string {
  const rowH = 26
  const osi = LAYERS.map(([n, name, c], i) => `<rect x="2" y="${2 + i * rowH}" width="170" height="${rowH - 3}" rx="4" fill="${c}" fill-opacity="0.12" stroke="${c}"/><text x="12" y="${18 + i * rowH}" font-size="12" fill="#0B1220"><tspan font-weight="700">${n}</tspan>  ${name}</text>`).join('')
  const tcp = [
    ['Application', 0, 3, '#0E7490'],
    ['Transport', 3, 1, '#1D4ED8'],
    ['Internet', 4, 1, '#6D28D9'],
    ['Link (network access)', 5, 2, '#4D7C0F'],
  ] as const
  const right = tcp.map(([name, start, span, c]) => `<rect x="190" y="${2 + start * rowH}" width="170" height="${span * rowH - 3}" rx="4" fill="${c}" fill-opacity="0.12" stroke="${c}"/><text x="275" y="${2 + start * rowH + (span * rowH) / 2 + 2}" font-size="12" text-anchor="middle" fill="#0B1220">${name}</text>`).join('')
  return `<svg viewBox="0 0 362 ${LAYERS.length * rowH + 22}" xmlns="http://www.w3.org/2000/svg" font-family="inherit" role="img" aria-label="OSI layers aligned with TCP/IP layers"><text x="87" y="${LAYERS.length * rowH + 16}" font-size="11" text-anchor="middle" fill="#5F6B7D">OSI</text><text x="275" y="${LAYERS.length * rowH + 16}" font-size="11" text-anchor="middle" fill="#5F6B7D">TCP/IP</text>${osi}${right}</svg>`
}

export const sheet: Sheet = {
  slug: 'osi-tcp-ip-models',
  title: 'OSI and TCP/IP models cheat sheet',
  area: 'networking',
  summary: 'The seven OSI layers and four TCP/IP layers side by side, with what lives at each, the data unit, devices and the layer to troubleshoot.',
  description: 'The OSI model’s seven layers and the TCP/IP model’s four, lined up, with protocols, data units, devices and a layer-by-layer troubleshooting order.',
  inShort:
    'The OSI model splits networking into seven layers, from Physical (1) to Application (7); the TCP/IP model that the internet actually uses folds them into four. Each layer wraps the data from the one above: frames carry packets, which carry segments or datagrams. Troubleshoot bottom-up: link, then IP, then port, then the application.',
  version: '1.0',
  checked: '2026-12-08',
  pages: 1,
  tools: ['packet-capture-filter-builder', 'port-lookup'],
  walkthroughs: ['what-happens-when-you-type-a-url', 'tcp-handshake', 'tls-13-handshake'],
  sheets: ['common-ports', 'subnetting-cidr', 'http-status-codes'],
  sources: [
    { title: 'ISO/IEC 7498-1: OSI basic reference model (overview)', url: 'https://www.iso.org/standard/20269.html' },
    { title: 'RFC 1122: Requirements for Internet Hosts (TCP/IP layers)', url: 'https://www.rfc-editor.org/rfc/rfc1122' },
  ],
  faqs: [
    { question: 'Which OSI layer is TLS?', answer: 'It doesn’t fit neatly. TLS runs on top of TCP and below the application, so it’s often placed at layer 6 (presentation) or described as part of layer 7. In the TCP/IP model it belongs to the application layer.' },
    { question: 'What layer is a router and what layer is a switch?', answer: 'A router forwards packets by IP address, so it works at layer 3. A typical switch forwards frames by MAC address at layer 2; a layer 3 switch can also route.' },
    { question: 'What is the difference between a segment, a packet and a frame?', answer: 'They are the data units at each layer: a TCP segment (or UDP datagram) at layer 4, an IP packet at layer 3 and an Ethernet frame at layer 2. Each layer wraps the one above in its own header.' },
  ],
  blocks: [
    { kind: 'diagram', title: 'The two models lined up', svg: diagram, alt: 'OSI layers 7 to 5 map to the TCP/IP application layer, 4 to transport, 3 to internet, and 2 and 1 to link.' },
    {
      kind: 'table',
      title: 'Layer by layer',
      wide: true,
      columns: ['#', 'OSI layer', 'Data unit', 'Examples', 'Devices'],
      rows: [
        ['7', 'Application', 'Data', 'HTTP, DNS, SMTP, SSH, LDAP', 'Proxies, WAFs, load balancers (L7)'],
        ['6', 'Presentation', 'Data', 'Encoding, compression, TLS (often placed here)', ''],
        ['5', 'Session', 'Data', 'Session set-up and teardown, RPC, NetBIOS sessions', ''],
        ['4', 'Transport', 'Segment (TCP), datagram (UDP)', 'TCP, UDP, QUIC (over UDP); ports', 'Firewalls, L4 load balancers'],
        ['3', 'Network', 'Packet', 'IPv4, IPv6, ICMP, IPsec; routing', 'Routers, L3 switches'],
        ['2', 'Data link', 'Frame', 'Ethernet, Wi-Fi (802.11), VLANs (802.1Q), ARP*', 'Switches, bridges, access points'],
        ['1', 'Physical', 'Bits', 'Cables, fibre, radio, signalling', 'Hubs, repeaters, transceivers'],
      ],
      note: '*ARP resolves IP (layer 3) to MAC (layer 2) and is usually listed at layer 2.',
    },
    {
      kind: 'list',
      title: 'Troubleshoot bottom-up',
      ordered: true,
      items: [
        'Physical / link: is the link up, right VLAN, any errors? (`ip link`, `Get-NetAdapter`)',
        'Network: right IP, mask and gateway? Can you ping the gateway? (`ipconfig /all`, `ip addr`)',
        'Routing: does traffic leave the right way? (`tracert`, `traceroute`, `mtr`)',
        'Transport: is the port open end to end? (`Test-NetConnection -Port`, `nc -vz`)',
        'Application: DNS, certificates, authentication, the app’s own logs.',
      ],
    },
    {
      kind: 'kv',
      title: 'Mnemonics',
      items: [
        { k: '7 → 1', v: 'All People Seem To Need Data Processing' },
        { k: '1 → 7', v: 'Please Do Not Throw Sausage Pizza Away' },
      ],
    },
    {
      kind: 'gotchas',
      title: 'Gotchas',
      items: [
        'OSI is a teaching model; real protocols (TLS, ARP, QUIC) straddle layers.',
        '“Layer 7 load balancer” means it reads HTTP; “layer 4” means it only sees IPs and ports.',
        'ICMP is layer 3: a blocked ping doesn’t mean a port is closed, and a working ping doesn’t mean it’s open.',
      ],
    },
  ],
}
