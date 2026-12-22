/** Pure IPv4 / CIDR logic for the CIDR & Subnet Planner. No framework code — unit tested. */

import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
export const STANDARDS = ['RFC 4632 (CIDR)', 'RFC 1918 (private addresses)']
export const SOURCES: Source[] = [
  { label: 'Special-purpose addresses (IANA)', url: 'https://www.iana.org/assignments/iana-ipv4-special-registry/iana-ipv4-special-registry.xhtml' },
  { label: 'AWS subnet sizing', url: 'https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html' },
  { label: 'Azure IP address planning', url: 'https://learn.microsoft.com/azure/cloud-adoption-framework/ready/azure-best-practices/plan-for-ip-addressing' },
]

export type Platform = 'azure' | 'aws' | 'generic'
export const PLATFORM: Record<Platform, { label: string; reserved: number; firstOffset: number; minPrefix: number; note: string }> = {
  azure: { label: 'Azure VNet', reserved: 5, firstOffset: 4, minPrefix: 29, note: 'Azure reserves 5 IPs per subnet (network, gateway, 2× DNS, broadcast). Smallest subnet /29.' },
  aws: { label: 'AWS VPC', reserved: 5, firstOffset: 4, minPrefix: 28, note: 'AWS reserves 5 IPs per subnet (network, router, DNS, future use, broadcast). Smallest subnet /28.' },
  generic: { label: 'On-prem / generic', reserved: 2, firstOffset: 1, minPrefix: 30, note: 'Network and broadcast addresses are reserved. Smallest subnet /30.' },
}

export const ipToInt = (ip: string) => ip.split('.').reduce((a, o) => a * 256 + Number(o), 0) >>> 0
export const intToIp = (n: number) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.')
export const size = (prefix: number) => 2 ** (32 - prefix)
export const maskInt = (prefix: number) => (prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0)

export type Cidr = { ip: number; base: number; prefix: number }

/** Parse "a.b.c.d/nn". Returns a plain-English error string on failure. */
export function parseCidr(v: string, min = 0, max = 32): Cidr | string {
  const t = v.trim()
  if (!t) return 'Enter an address in CIDR notation, e.g. 10.0.0.0/16'
  const m = t.match(/^(\d{1,3}(?:\.\d{1,3}){3})(?:\/(\d{1,2}))?$/)
  if (!m) return `Invalid CIDR: use the form 10.0.0.0/16 (got “${t.slice(0, 40)}”)`
  if (m[1].split('.').some((o) => Number(o) > 255)) return 'Invalid IP address: each number must be between 0 and 255'
  if (m[2] === undefined) return 'Add a prefix length, e.g. /24'
  const prefix = Number(m[2])
  if (prefix < min || prefix > max) return `Invalid CIDR: the mask must be between /${min} and /${max}`
  const ip = ipToInt(m[1])
  return { ip, base: (ip & maskInt(prefix)) >>> 0, prefix }
}

export type Req = { id: number; name: string; hosts: number }
export type Alloc = Req & { prefix: number; start: number; error?: string }

/** Smallest prefix whose usable addresses (after the platform's reservations) cover `hosts`. */
export function prefixFor(hosts: number, p: Platform): number {
  const { reserved, minPrefix } = PLATFORM[p]
  let pf = 32
  while (pf > 0 && size(pf) - reserved < hosts) pf--
  return Math.min(pf, minPrefix)
}

/** Pack the requested subnets into the space, largest first, on aligned boundaries. */
export function plan(base: number, prefix: number, reqs: Req[], p: Platform): { allocs: Alloc[]; used: number } {
  const sorted = [...reqs].filter((r) => r.hosts > 0).sort((a, b) => b.hosts - a.hosts)
  let cursor = base
  const end = base + size(prefix)
  const allocs: Alloc[] = []
  for (const r of sorted) {
    const pf = prefixFor(r.hosts, p)
    const block = size(pf)
    const start = Math.ceil(cursor / block) * block
    if (pf < prefix || start + block > end) {
      allocs.push({ ...r, prefix: pf, start: -1, error: 'Does not fit in the address space' })
      continue
    }
    allocs.push({ ...r, prefix: pf, start })
    cursor = start + block
  }
  allocs.sort((a, b) => (a.start === -1 ? 1 : b.start === -1 ? -1 : a.start - b.start))
  return { allocs, used: cursor - base }
}

export const usable = (a: Alloc, p: Platform) => size(a.prefix) - PLATFORM[p].reserved
export const firstUsable = (a: Alloc, p: Platform) => a.start + PLATFORM[p].firstOffset
export const lastUsable = (a: Alloc) => a.start + size(a.prefix) - 2

export function toCsv(allocs: Alloc[], p: Platform): string {
  const ok = allocs.filter((a) => a.start >= 0)
  return ['name,cidr,first_usable,last_usable,usable_hosts', ...ok.map((a) => `${a.name},${intToIp(a.start)}/${a.prefix},${intToIp(firstUsable(a, p))},${intToIp(lastUsable(a))},${usable(a, p)}`)].join('\n')
}

const tfName = (n: string) => n.replace(/[^a-zA-Z0-9_]/g, '_').replace(/^(\d)/, '_$1') || 'subnet'
export function toTerraform(allocs: Alloc[], p: Platform): string {
  return allocs
    .filter((a) => a.start >= 0)
    .map((a) =>
      p === 'aws'
        ? `resource "aws_subnet" "${tfName(a.name)}" {\n  vpc_id     = aws_vpc.main.id\n  cidr_block = "${intToIp(a.start)}/${a.prefix}"\n  tags       = { Name = "${a.name}" }\n}`
        : `resource "azurerm_subnet" "${tfName(a.name)}" {\n  name                 = "${a.name}"\n  resource_group_name  = azurerm_resource_group.main.name\n  virtual_network_name = azurerm_virtual_network.main.name\n  address_prefixes     = ["${intToIp(a.start)}/${a.prefix}"]\n}`,
    )
    .join('\n\n')
}

/** "snet-app:200;snet-data:60" <-> Req[] for shareable URLs. */
export const encodeReqs = (reqs: Req[]) => reqs.map((r) => `${r.name.replace(/[:;]/g, '')}:${r.hosts}`).join(';')
export function decodeReqs(s: string): Req[] {
  return s
    .split(';')
    .map((part, i) => {
      const [name, hosts] = part.split(':')
      return { id: i + 1, name: (name || `snet-${i + 1}`).slice(0, 80), hosts: Math.max(0, Math.min(16777216, Number(hosts) || 0)) }
    })
    .filter((r) => r.name)
    .slice(0, 64)
}

/** Special-purpose blocks from the IANA registry, plus multicast and reserved space. */
const SPECIAL: [cidr: string, label: string][] = [
  ['0.0.0.0/8', '“This network” (RFC 791)'], ['10.0.0.0/8', 'Private (RFC 1918)'], ['100.64.0.0/10', 'Shared / CGNAT (RFC 6598)'], ['127.0.0.0/8', 'Loopback'], ['169.254.0.0/16', 'Link-local (APIPA)'],
  ['172.16.0.0/12', 'Private (RFC 1918)'], ['192.0.0.0/24', 'IETF protocol assignments (RFC 6890)'], ['192.0.2.0/24', 'Documentation (RFC 5737)'], ['192.168.0.0/16', 'Private (RFC 1918)'], ['198.18.0.0/15', 'Benchmark testing (RFC 2544)'],
  ['198.51.100.0/24', 'Documentation (RFC 5737)'], ['203.0.113.0/24', 'Documentation (RFC 5737)'], ['224.0.0.0/4', 'Multicast'], ['240.0.0.0/4', 'Reserved'],
]
function addressKind(c: Cidr): string {
  const end = c.base + size(c.prefix) - 1
  const partly = new Set<string>()
  for (const [cidr, label] of SPECIAL) {
    const s = parseCidr(cidr) as Cidr
    const sEnd = s.base + size(s.prefix) - 1
    if (s.base <= c.base && sEnd >= end) return label
    if (s.base >= c.base && sEnd <= end) partly.add(label)
  }
  if (!partly.size) return 'Public'
  return partly.size > 2 ? 'Mixed: public and several special-purpose ranges' : `Mixed: public, and ${[...partly].join(' and ')}`
}

/** Everything about a single network, like a classic subnet calculator. */
export function subnetInfo(c: Cidr) {
  const total = size(c.prefix)
  const broadcast = (c.base + total - 1) >>> 0
  const mask = maskInt(c.prefix)
  const wildcard = ~mask >>> 0
  const p31or32 = c.prefix >= 31
  const first = p31or32 ? c.base : c.base + 1
  const last = p31or32 ? broadcast : broadcast - 1
  const usableHosts = c.prefix === 32 ? 1 : c.prefix === 31 ? 2 : total - 2
  const kind = addressKind(c)
  const bin = (n: number) => [24, 16, 8, 0].map((s) => ((n >>> s) & 255).toString(2).padStart(8, '0')).join('.')
  return {
    network: intToIp(c.base),
    broadcast: intToIp(broadcast),
    mask: intToIp(mask),
    wildcard: intToIp(wildcard),
    maskBinary: bin(mask),
    first: intToIp(first),
    last: intToIp(last),
    total,
    usableHosts,
    azureUsable: c.prefix <= 29 ? total - 5 : null,
    awsUsable: c.prefix >= 16 && c.prefix <= 28 ? total - 5 : null,
    kind,
    hostBitsSet: c.ip !== c.base,
  }
}
