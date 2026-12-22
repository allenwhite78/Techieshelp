import type { Source } from './kit/sources'

/** DSCP / ToS / IP precedence / CoS conversions and the standard per-hop behaviours. Pure functions. */

export const LAST_CHECKED = 'December 2026'
export const STANDARDS = ['RFC 2474 (DSCP)', 'RFC 4594 (service classes)', 'RFC 8622 (LE)', 'RFC 9956 (NQB)']
export const SOURCES: Source[] = [
  { label: 'DSCP registry (IANA)', url: 'https://www.iana.org/assignments/dscp-registry' },
  { label: 'RFC 4594: service classes', url: 'https://www.rfc-editor.org/rfc/rfc4594' },
  { label: 'QoS in Microsoft Teams', url: 'https://learn.microsoft.com/microsoftteams/qos-in-teams' },
]

export type Phb = { name: string; dscp: number; cls: string; use: string; drop?: 'low' | 'medium' | 'high'; cos: number }

/** RFC 2474, 2597, 3246, 5865, 8622, 9956 code points, with RFC 4594 service classes and a common CoS mapping. */
export const PHBS: Phb[] = [
  { name: 'CS0 / DF', dscp: 0, cls: 'Default forwarding', use: 'Best effort: everything not marked', cos: 0 },
  { name: 'LE', dscp: 1, cls: 'Lower effort', use: 'Scavenger traffic such as backups and updates (RFC 8622)', cos: 1 },
  { name: 'CS1', dscp: 8, cls: 'Low-priority data', use: 'Bulk, scavenger (older convention for LE)', cos: 1 },
  { name: 'AF11', dscp: 10, cls: 'High-throughput data', use: 'Bulk transfers, file sync', drop: 'low', cos: 1 },
  { name: 'AF12', dscp: 12, cls: 'High-throughput data', use: 'Bulk transfers', drop: 'medium', cos: 1 },
  { name: 'AF13', dscp: 14, cls: 'High-throughput data', use: 'Bulk transfers', drop: 'high', cos: 1 },
  { name: 'CS2', dscp: 16, cls: 'OAM', use: 'Network management: SNMP, SSH, syslog', cos: 2 },
  { name: 'AF21', dscp: 18, cls: 'Low-latency data', use: 'Transactional apps, Teams screen sharing', drop: 'low', cos: 2 },
  { name: 'AF22', dscp: 20, cls: 'Low-latency data', use: 'Transactional apps', drop: 'medium', cos: 2 },
  { name: 'AF23', dscp: 22, cls: 'Low-latency data', use: 'Transactional apps', drop: 'high', cos: 2 },
  { name: 'CS3', dscp: 24, cls: 'Broadcast video', use: 'Broadcast TV and live events; many networks use it for call signalling instead', cos: 3 },
  { name: 'AF31', dscp: 26, cls: 'Multimedia streaming', use: 'Streaming video', drop: 'low', cos: 3 },
  { name: 'AF32', dscp: 28, cls: 'Multimedia streaming', use: 'Streaming video', drop: 'medium', cos: 3 },
  { name: 'AF33', dscp: 30, cls: 'Multimedia streaming', use: 'Streaming video', drop: 'high', cos: 3 },
  { name: 'CS4', dscp: 32, cls: 'Real-time interactive', use: 'Interactive video, gaming', cos: 4 },
  { name: 'AF41', dscp: 34, cls: 'Multimedia conferencing', use: 'Video calls, Teams video', drop: 'low', cos: 4 },
  { name: 'AF42', dscp: 36, cls: 'Multimedia conferencing', use: 'Video calls', drop: 'medium', cos: 4 },
  { name: 'AF43', dscp: 38, cls: 'Multimedia conferencing', use: 'Video calls', drop: 'high', cos: 4 },
  { name: 'CS5', dscp: 40, cls: 'Signalling', use: 'Call signalling (RFC 4594); some networks use CS3 instead', cos: 5 },
  { name: 'VOICE-ADMIT', dscp: 44, cls: 'Capacity-admitted voice', use: 'Voice with call admission control (RFC 5865)', cos: 5 },
  { name: 'NQB', dscp: 45, cls: 'Non-queue-building', use: 'Low-rate, latency-sensitive traffic that doesn’t build queues (RFC 9956)', cos: 5 },
  { name: 'EF', dscp: 46, cls: 'Telephony', use: 'Voice media, Teams audio', cos: 5 },
  { name: 'CS6', dscp: 48, cls: 'Network control', use: 'Routing protocols: BGP, OSPF, EIGRP', cos: 6 },
  { name: 'CS7', dscp: 56, cls: 'Reserved', use: 'Reserved for link-layer and future use', cos: 7 },
]

export type Conv = { dscp: number; bin: string; hex: string; tos: number; tosHex: string; precedence: number; phb?: Phb; ecnNote: string }

export function fromDscp(dscp: number): Conv | { error: string } {
  if (!Number.isInteger(dscp) || dscp < 0 || dscp > 63) return { error: 'DSCP is a 6-bit value: 0 to 63' }
  const tos = dscp << 2
  return {
    dscp,
    bin: dscp.toString(2).padStart(6, '0'),
    hex: '0x' + dscp.toString(16).toUpperCase().padStart(2, '0'),
    tos,
    tosHex: '0x' + tos.toString(16).toUpperCase().padStart(2, '0'),
    precedence: dscp >> 3,
    phb: PHBS.find((p) => p.dscp === dscp),
    ecnNote: 'The ToS byte’s last two bits are ECN, shown here as 00.',
  }
}

/** Accepts "46", "EF", "AF41", "cs3", "tos 184", "0xb8", "precedence 5". */
export function parseAny(input: string): Conv | { error: string } {
  const t = input.trim().toLowerCase()
  if (!t) return { error: 'Enter a DSCP value, a name such as EF or AF41, or a ToS byte' }
  const named = PHBS.find((p) => p.name.toLowerCase().split(' / ').includes(t))
  if (named) return fromDscp(named.dscp)
  const tos = t.match(/^tos\s*(0x[0-9a-f]+|\d+)$/) || t.match(/^(0x[0-9a-f]{1,2})$/)
  if (tos) {
    const v = Number(tos[1])
    if (v > 255) return { error: 'A ToS byte is 0 to 255' }
    return fromDscp(v >> 2)
  }
  const prec = t.match(/^(?:prec(?:edence)?|ipp)\s*(\d)$/)
  if (prec) return fromDscp(Number(prec[1]) << 3)
  if (/^\d+$/.test(t)) return fromDscp(Number(t))
  return { error: 'Not recognised. Try 46, EF, AF41, CS3, tos 184, 0xB8 or precedence 5' }
}

export const TEAMS = [
  { media: 'Audio', ports: '50000–50019', dscp: 46, name: 'EF' },
  { media: 'Video', ports: '50020–50039', dscp: 34, name: 'AF41' },
  { media: 'Screen sharing', ports: '50040–50059', dscp: 18, name: 'AF21' },
]

export function marking(dscp: number, name: string): Record<string, string> {
  return {
    windows: [
      '# Windows: Group Policy QoS or PowerShell (applies to outbound traffic)',
      `New-NetQosPolicy -Name "Mark ${name}" -IPProtocolMatchCondition UDP -IPSrcPortStartMatchCondition 50000 -IPSrcPortEndMatchCondition 50019 -DSCPAction ${dscp} -NetworkProfile All`,
      '',
      '# Teams client source ports, one policy per media type:',
      ...TEAMS.map((t) => `New-NetQosPolicy -Name "Teams ${t.media}" -AppPathNameMatchCondition "ms-teams.exe" -IPProtocolMatchCondition Both -IPSrcPortStartMatchCondition ${t.ports.split('–')[0]} -IPSrcPortEndMatchCondition ${t.ports.split('–')[1]} -DSCPAction ${t.dscp} -NetworkProfile All`),
    ].join('\n'),
    cisco: [
      '! Cisco IOS: classify and mark on ingress',
      'class-map match-any VOICE',
      ' match protocol rtp audio',
      'policy-map MARK-INGRESS',
      ' class VOICE',
      `  set dscp ${PHBS.find((p) => p.dscp === dscp) ? name.split(' / ')[0].toLowerCase() : dscp}`,
      'interface GigabitEthernet0/1',
      ' service-policy input MARK-INGRESS',
    ].join('\n'),
    linux: [
      '# Linux: mark with iptables (mangle table) or nftables',
      `iptables -t mangle -A OUTPUT -p udp --sport 50000:50019 -j DSCP --set-dscp ${dscp}`,
      `nft add rule inet mangle output udp sport 50000-50019 ip dscp set ${dscp}`,
      '',
      '# Check markings on the wire (ToS byte = DSCP × 4)',
      `tcpdump -v -n 'ip[1] & 0xfc == ${dscp << 2}'`,
    ].join('\n'),
  }
}
