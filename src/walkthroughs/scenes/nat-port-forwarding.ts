import type { Scene } from '../types'

/**
 * Source NAT with port address translation (NAPT, RFC 3022) and a destination NAT (port forward) rule.
 * Private addressing from RFC 1918; public addresses from RFC 5737 documentation ranges.
 */
export const natPortForwarding: Scene = {
  slug: 'nat-port-forwarding',
  title: 'NAT and port forwarding',
  summary: 'How many private devices share one public IP address, why replies find their way back, why unsolicited inbound traffic is dropped, and what a port forward changes.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1200, h: 620 },
  groups: [{ id: 'lan', kind: 'zone', label: 'Office LAN 192.168.1.0/24', x: 20, y: 40, w: 330, h: 540 }],
  nodes: [
    { id: 'laptop', kind: 'net:client', label: 'Laptop', sublabel: '192.168.1.20', x: 110, y: 100, w: 150, h: 104 },
    { id: 'nas', kind: 'net:server', label: 'Web server', sublabel: '192.168.1.50', x: 110, y: 420, w: 150, h: 104 },
    { id: 'router', kind: 'net:router', label: 'Router / firewall', sublabel: 'public 203.0.113.7', x: 430, y: 258, w: 170, h: 104 },
    { id: 'internet', kind: 'net:cloud', label: 'Internet', x: 680, y: 258, w: 150, h: 104 },
    { id: 'site', kind: 'net:server', label: 'Website', sublabel: '198.51.100.80', x: 980, y: 100, w: 170, h: 104 },
    { id: 'remote', kind: 'net:client', label: 'Remote user', sublabel: '198.51.100.200', x: 980, y: 420, w: 170, h: 104 },
  ],
  edges: [
    { id: 'l-out', from: 'laptop', to: 'router', kind: 'net:link', fromSide: 'right', toSide: 'left', offset: [0, -20], route: [[390, 152], [390, 290]] },
    { id: 'n-in', from: 'router', to: 'nas', kind: 'net:link', fromSide: 'left', toSide: 'right', offset: [20, 0], route: [[390, 330], [390, 472]] },
    { id: 'r-net', from: 'router', to: 'internet', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'net-site', from: 'internet', to: 'site', kind: 'net:link', fromSide: 'right', toSide: 'left', offset: [-20, 0], route: [[905, 290], [905, 152]] },
    { id: 'remote-net', from: 'remote', to: 'internet', kind: 'net:link', fromSide: 'left', toSide: 'right', offset: [0, 20], route: [[905, 472], [905, 330]] },
  ],
  steps: [
    {
      id: 'private', title: 'Private addresses, one public address',
      caption: 'Devices on the LAN use private 192.168.x.x addresses, which aren’t routed on the internet. The router has the only public address, 203.0.113.7. NAT lets everything inside share it.',
      actions: [{ do: 'highlight', target: ['laptop', 'nas', 'router'] }],
    },
    {
      id: 'outbound', title: 'The laptop opens a website',
      caption: 'The laptop sends a packet from 192.168.1.20 port 50123 to the website at 198.51.100.80 port 443. Its default gateway, the router, receives it.',
      actions: [{ do: 'packet', edge: 'l-out', label: '192.168.1.20:50123 → :443' }],
    },
    {
      id: 'translate', title: 'Source NAT rewrites the sender',
      caption: 'The router replaces the private source with its public address and a free port, 203.0.113.7:61001, and writes the mapping into its translation table. This is port address translation, and it’s how thousands of connections share one address.',
      actions: [
        { do: 'badge', target: 'router', text: '.20:50123 ↔ :61001', tone: 'ok', sticky: true },
        { do: 'packet', edge: 'r-net', label: '203.0.113.7:61001', colour: 'violet', at: 600 },
        { do: 'packet', edge: 'net-site', label: '203.0.113.7:61001', colour: 'violet', at: 1700 },
      ],
    },
    {
      id: 'reply', title: 'The reply comes back to the public address',
      caption: 'The website only ever sees 203.0.113.7:61001, so it replies there. The router looks up port 61001 in its table, rewrites the destination back to 192.168.1.20:50123 and passes the reply to the laptop.',
      actions: [
        { do: 'packet', edge: 'net-site', label: 'reply → :61001', colour: 'lime', reverse: true },
        { do: 'packet', edge: 'r-net', label: 'reply → :61001', colour: 'lime', reverse: true, at: 1100 },
        { do: 'packet', edge: 'l-out', label: 'reply → .20:50123', colour: 'lime', reverse: true, at: 2200 },
      ],
    },
    {
      id: 'unsolicited', title: 'Unsolicited inbound traffic is dropped',
      caption: 'A remote user tries 203.0.113.7 port 443. No inside device started that conversation, so there is no table entry and the router doesn’t know where to send it. It drops the packet.',
      actions: [
        { do: 'packet', edge: 'remote-net', label: '→ 203.0.113.7:443', colour: 'rose' },
        { do: 'packet', edge: 'r-net', label: '→ :443', colour: 'rose', reverse: true, at: 1100 },
        { do: 'badge', target: 'router', text: 'No mapping: drop', tone: 'fail', at: 2400 },
      ],
    },
    {
      id: 'forward', title: 'Port forwarding: a fixed inbound rule',
      caption: 'A port forward (destination NAT) adds a permanent entry: TCP 443 arriving on 203.0.113.7 goes to 192.168.1.50:443. The router rewrites the destination and the web server on the LAN answers.',
      actions: [
        { do: 'badge', target: 'router', text: ':443 → 192.168.1.50', tone: 'ok', sticky: true },
        { do: 'packet', edge: 'remote-net', label: '→ 203.0.113.7:443', at: 300 },
        { do: 'packet', edge: 'r-net', label: '→ :443', reverse: true, at: 1300 },
        { do: 'packet', edge: 'n-in', label: '→ 192.168.1.50:443', colour: 'lime', at: 2300 },
      ],
    },
    {
      id: 'exposure', title: 'A port forward is exposure',
      caption: 'Anyone on the internet can now reach that server, including scanners looking for weaknesses. Forward only what must be public, keep that server patched and isolated, and prefer a VPN or ZTNA for admin access.',
      actions: [{ do: 'highlight', target: 'nas', colour: 'amber', pulse: true }, { do: 'badge', target: 'nas', text: 'Internet-facing', tone: 'warn', place: 'top-left' }],
    },
    {
      id: 'limits', title: 'NAT isn’t a firewall, and isn’t everywhere',
      caption: 'Dropping unsolicited traffic is a side effect, not a security policy. Behind carrier-grade NAT you can’t port forward at all, and with IPv6 every device has a public address, so a stateful firewall does that job instead.',
      actions: [{ do: 'highlight', target: ['router', 'internet'], colour: 'amber' }],
    },
  ],
  related: { tools: ['cidr-subnet-planner', 'port-lookup', 'whats-my-ip'], articles: ['common-tcp-udp-ports-sysadmins'], walkthroughs: ['vpn-vs-ztna', 'tcp-handshake'] },
}
