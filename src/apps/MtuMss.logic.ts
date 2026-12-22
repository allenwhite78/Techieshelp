/**
 * Effective MTU and TCP MSS through tunnels and encapsulations.
 * Overheads are the bytes each layer adds to an IP packet. Where padding varies (IPsec CBC), the worst case is used,
 * because a packet that is a byte too big gets fragmented or dropped.
 */

import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
export const STANDARDS = ['RFC 4303 (ESP)', 'RFC 7348 (VXLAN)', 'RFC 2784 (GRE)']
export const SOURCES: Source[] = [
  { label: 'RFC 4303: IPsec ESP', url: 'https://www.rfc-editor.org/rfc/rfc4303' },
  { label: 'RFC 4106: AES-GCM in ESP', url: 'https://www.rfc-editor.org/rfc/rfc4106' },
  { label: 'RFC 4868: SHA-256 in IPsec', url: 'https://www.rfc-editor.org/rfc/rfc4868' },
  { label: 'RFC 7348: VXLAN', url: 'https://www.rfc-editor.org/rfc/rfc7348' },
  { label: 'WireGuard protocol', url: 'https://www.wireguard.com/protocol/' },
  { label: 'OpenVPN network protocol', url: 'https://build.openvpn.net/doxygen/network_protocol.html' },
]

export type Layer = { id: string; label: string; bytes: number; detail: string; group: string }

export const LAYERS: Layer[] = [
  { id: 'pppoe', group: 'Access', label: 'PPPoE', bytes: 8, detail: 'PPP 2 + PPPoE 6 bytes (typical of DSL and FTTP: 1500 → 1492)' },
  { id: 'mpls', group: 'Access', label: 'MPLS label', bytes: 4, detail: '4 bytes per label; add one per label in the stack' },
  { id: 'gre', group: 'Tunnels', label: 'GRE', bytes: 24, detail: 'Outer IPv4 20 + GRE 4' },
  { id: 'gre-key', group: 'Tunnels', label: 'GRE with key', bytes: 28, detail: 'Outer IPv4 20 + GRE 4 + key 4' },
  { id: 'ipip', group: 'Tunnels', label: 'IP-in-IP', bytes: 20, detail: 'Outer IPv4 20' },
  { id: '6in4', group: 'Tunnels', label: '6in4 (IPv6 over IPv4)', bytes: 20, detail: 'Outer IPv4 20' },
  { id: 'vxlan', group: 'Overlays', label: 'VXLAN', bytes: 50, detail: 'Outer IPv4 20 + UDP 8 + VXLAN 8 + inner Ethernet 14' },
  { id: 'vxlan6', group: 'Overlays', label: 'VXLAN over IPv6', bytes: 70, detail: 'Outer IPv6 40 + UDP 8 + VXLAN 8 + inner Ethernet 14' },
  { id: 'geneve', group: 'Overlays', label: 'Geneve (no options)', bytes: 50, detail: 'Outer IPv4 20 + UDP 8 + Geneve 8 + inner Ethernet 14; options add more' },
  { id: 'ipsec-gcm', group: 'IPsec (tunnel mode)', label: 'IPsec ESP AES-GCM', bytes: 57, detail: 'Outer IPv4 20 + ESP 8 + IV 8 + padding up to 3 + trailer 2 + ICV 16' },
  { id: 'ipsec-cbc', group: 'IPsec (tunnel mode)', label: 'IPsec ESP AES-CBC + SHA-256', bytes: 77, detail: 'Outer IPv4 20 + ESP 8 + IV 16 + padding up to 15 + trailer 2 + ICV 16' },
  { id: 'ipsec-cbc-sha1', group: 'IPsec (tunnel mode)', label: 'IPsec ESP AES-CBC + SHA-1', bytes: 73, detail: 'Outer IPv4 20 + ESP 8 + IV 16 + padding up to 15 + trailer 2 + ICV 12' },
  { id: 'nat-t', group: 'IPsec (tunnel mode)', label: 'NAT traversal (UDP 4500)', bytes: 8, detail: 'UDP 8, added when either end is behind NAT' },
  { id: 'wireguard', group: 'VPNs', label: 'WireGuard over IPv4', bytes: 60, detail: 'Outer IPv4 20 + UDP 8 + WireGuard 32' },
  { id: 'wireguard6', group: 'VPNs', label: 'WireGuard over IPv6', bytes: 80, detail: 'Outer IPv6 40 + UDP 8 + WireGuard 32 (why WireGuard defaults to 1420)' },
  { id: 'openvpn-udp', group: 'VPNs', label: 'OpenVPN UDP (AES-GCM)', bytes: 52, detail: 'Outer IPv4 20 + UDP 8 + OpenVPN 24 (opcode and peer ID 4, packet ID 4, tag 16); older CBC ciphers and compression add more' },
]

export type Result = { overhead: number; mtu: number; mss4: number; mss6: number; ping4: number; ping6: number; warnings: string[] }

/** Layers can repeat (MPLS stacks), so the selection is a list of ids. */
export function calculate(base: number, ids: string[], tcpOptions: boolean): Result {
  const overhead = ids.reduce((n, id) => n + (LAYERS.find((l) => l.id === id)?.bytes ?? 0), 0)
  const mtu = base - overhead
  const opt = tcpOptions ? 12 : 0
  const warnings: string[] = []
  if (mtu < 1280) warnings.push('Below 1280 bytes: IPv6 requires a link MTU of at least 1280, so IPv6 traffic will fail through this path.')
  if (mtu < 576) warnings.push('Below 576 bytes: many IPv4 stacks will misbehave.')
  if (ids.includes('nat-t') && !ids.some((i) => i.startsWith('ipsec'))) warnings.push('NAT traversal only applies to IPsec.')
  if (ids.filter((i) => i.startsWith('ipsec')).length > 1) warnings.push('Pick one IPsec cipher suite.')
  return { overhead, mtu, mss4: mtu - 40 - opt, mss6: mtu - 60 - opt, ping4: mtu - 28, ping6: mtu - 48, warnings }
}

export function commands(r: Result): string {
  return [
    '# Test the path: largest packet that gets through without fragmenting',
    `ping -f -l ${r.ping4} 203.0.113.1          # Windows (IPv4)`,
    `ping -M do -s ${r.ping4} 203.0.113.1      # Linux (IPv4)`,
    `ping -D -s ${r.ping4} 203.0.113.1         # macOS (IPv4)`,
    `ping -6 -M do -s ${r.ping6} 2001:db8::1   # Linux (IPv6)`,
    '',
    '# Cisco IOS / IOS-XE tunnel interface',
    'interface Tunnel0',
    ` ip mtu ${r.mtu}`,
    ` ip tcp adjust-mss ${r.mss4}`,
    '',
    '# Linux (iptables): clamp MSS on forwarded SYNs',
    `iptables -t mangle -A FORWARD -p tcp --tcp-flags SYN,RST SYN -j TCPMSS --set-mss ${r.mss4}`,
    '# or let the kernel work it out from the route MTU:',
    'iptables -t mangle -A FORWARD -p tcp --tcp-flags SYN,RST SYN -j TCPMSS --clamp-mss-to-pmtu',
    '',
    '# Linux (nftables)',
    `nft add rule inet filter forward tcp flags syn tcp option maxseg size set ${r.mss4}`,
    '',
    '# Linux interface MTU',
    `ip link set dev wg0 mtu ${r.mtu}`,
    '',
    '# Juniper SRX (IPsec VPNs)',
    `set security flow tcp-mss ipsec-vpn mss ${r.mss4}`,
    '',
    '# Windows interface MTU (elevated prompt)',
    `netsh interface ipv4 set subinterface "Ethernet" mtu=${r.mtu} store=persistent`,
  ].join('\n')
}
