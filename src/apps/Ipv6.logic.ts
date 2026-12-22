import type { Source } from './kit/sources'

/** IPv6 parsing, formatting (RFC 5952) and nibble-aligned subnet planning. */

export const LAST_CHECKED = 'December 2026'
export const STANDARDS = ['RFC 5952 (IPv6 text format)', 'RFC 9637 (documentation addresses)']
export const SOURCES: Source[] = [
  { label: 'RFC 5952: IPv6 text representation', url: 'https://www.rfc-editor.org/rfc/rfc5952' },
  { label: 'RFC 9637: IPv6 documentation addresses', url: 'https://www.rfc-editor.org/rfc/rfc9637' },
]

export function parseIpv6(s: string): bigint | null {
  let t = s.trim().toLowerCase()
  if (!t || /[^0-9a-f:.]/.test(t)) return null
  // embedded IPv4 (e.g. ::ffff:192.0.2.1)
  const v4 = t.match(/(\d+)\.(\d+)\.(\d+)\.(\d+)$/)
  if (v4) {
    const o = v4.slice(1).map(Number)
    if (o.some((x) => x > 255)) return null
    t = t.slice(0, v4.index) + ((o[0] << 8) | o[1]).toString(16) + ':' + ((o[2] << 8) | o[3]).toString(16)
  }
  const halves = t.split('::')
  if (halves.length > 2) return null
  const left = halves[0] ? halves[0].split(':') : []
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : []
  const missing = 8 - left.length - right.length
  if (halves.length === 1 ? left.length !== 8 : missing < 1) return null
  const groups = [...left, ...Array(halves.length === 2 ? missing : 0).fill('0'), ...right]
  if (groups.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null
  return groups.reduce((acc, g) => (acc << 16n) | BigInt(parseInt(g, 16)), 0n)
}

/** RFC 5952 canonical text: lower case, no leading zeros, longest zero run (2+) as ::. IPv4-mapped addresses end in dotted decimal (section 5). */
export function formatIpv6(v: bigint): string {
  if (v >> 32n === 0xffffn) return `::ffff:${[24n, 16n, 8n, 0n].map((b) => (v >> b) & 0xffn).join('.')}`
  const g = Array.from({ length: 8 }, (_, i) => Number((v >> BigInt((7 - i) * 16)) & 0xffffn))
  let best = -1, bestLen = 0
  for (let i = 0; i < 8;) {
    if (g[i] !== 0) { i++; continue }
    let j = i
    while (j < 8 && g[j] === 0) j++
    if (j - i > bestLen && j - i >= 2) { best = i; bestLen = j - i }
    i = j
  }
  const hex = g.map((x) => x.toString(16))
  if (best < 0) return hex.join(':')
  return `${hex.slice(0, best).join(':')}::${hex.slice(best + bestLen).join(':')}`
}

export function expandIpv6(v: bigint): string {
  return Array.from({ length: 8 }, (_, i) => ((v >> BigInt((7 - i) * 16)) & 0xffffn).toString(16).padStart(4, '0')).join(':')
}

export type Prefix = { addr: bigint; len: number }

export function parsePrefix(s: string): Prefix | { error: string } {
  const [a, l] = s.trim().split('/')
  const addr = parseIpv6(a ?? '')
  if (addr == null) return { error: 'Not a valid IPv6 address' }
  const len = l === undefined ? 64 : Number(l)
  if (!Number.isInteger(len) || len < 0 || len > 128) return { error: 'Prefix length must be 0–128' }
  const mask = len === 0 ? 0n : ((1n << 128n) - 1n) ^ ((1n << BigInt(128 - len)) - 1n)
  return { addr: addr & mask, len }
}

export const fmtPrefix = (p: Prefix) => `${formatIpv6(p.addr)}/${p.len}`

/** The i-th sub-prefix of length newLen inside p. */
export function subnet(p: Prefix, newLen: number, i: bigint | number): Prefix {
  return { addr: p.addr | (BigInt(i) << BigInt(128 - newLen)), len: newLen }
}

/** Smallest bit count ≥ needed, rounded up to a whole nibble (4 bits) so prefixes read cleanly. */
export function nibbleBits(count: number): number {
  const bits = Math.max(0, Math.ceil(Math.log2(Math.max(1, count))))
  return Math.ceil(bits / 4) * 4
}

export type Plan = { siteLen: number; vlanLen: number; siteBits: number; vlanBits: number; sites: number; vlansPerSite: number; maxSites: bigint; maxVlans: bigint; error?: string }

export function plan(p: Prefix, sites: number, vlans: number): Plan {
  const siteBits = Math.max(nibbleBits(sites), sites > 1 ? 4 : 0)
  const siteLen = p.len + siteBits
  const vlanLen = 64
  const vlanBits = vlanLen - siteLen
  const out: Plan = { siteLen, vlanLen, siteBits, vlanBits, sites, vlansPerSite: vlans, maxSites: 1n << BigInt(siteBits), maxVlans: vlanBits >= 0 ? 1n << BigInt(vlanBits) : 0n }
  if (p.len > 64) out.error = 'Your prefix is longer than /64: it can’t be split into /64 networks (SLAAC needs /64).'
  else if (vlanBits < 0) out.error = `Not enough space: ${sites} sites need ${siteBits} bits, leaving nothing for /64 VLANs. Get a bigger allocation or fewer sites.`
  else if (BigInt(vlans) > out.maxVlans) out.error = `Each site gets a /${siteLen}, which only holds ${out.maxVlans} /64 networks, not ${vlans}.`
  return out
}

export const addressType = (v: bigint): string => {
  const top16 = Number(v >> 112n)
  if (v === 0n) return 'Unspecified (::)'
  if (v === 1n) return 'Loopback (::1)'
  if ((top16 & 0xffc0) === 0xfe80) return 'Link-local (fe80::/10)'
  if ((top16 & 0xfe00) === 0xfc00) return 'Unique local (fc00::/7): private, not routed on the internet'
  if ((top16 & 0xff00) === 0xff00) return 'Multicast (ff00::/8)'
  if (top16 === 0x2001 && Number((v >> 96n) & 0xffffn) === 0x0db8) return 'Documentation (2001:db8::/32): examples only'
  if (v >> 108n === 0x3fff0n) return 'Documentation (3fff::/20): examples only'
  if ((top16 & 0xe000) === 0x2000) return 'Global unicast (2000::/3)'
  if ((v >> 32n) === 0xffffn) return 'IPv4-mapped (::ffff:0:0/96)'
  return 'Reserved / other'
}
