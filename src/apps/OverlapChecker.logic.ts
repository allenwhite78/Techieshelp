/** VNet / VPC Address Overlap Checker — pure logic. */
import { intToIp, parseCidr, size } from './CidrPlanner.logic'

export type Range = { line: number; name: string; cidr: string; start: number; end: number; prefix: number; isDefault?: boolean }
export type Conflict = { a: Range; b: Range; kind: 'identical' | 'contains' | 'inside' }
export type ParseError = { line: number; text: string; error: string }

/** Well-known ranges that often collide with corporate address plans. */
export const DEFAULTS: { name: string; cidr: string }[] = [
  { name: 'Docker default bridge', cidr: '172.17.0.0/16' },
  { name: 'AWS default VPC', cidr: '172.31.0.0/16' },
  { name: 'kubeadm default service CIDR', cidr: '10.96.0.0/12' },
  { name: 'AKS default service CIDR (kubenet)', cidr: '10.0.0.0/16' },
  { name: 'Carrier-grade NAT (RFC 6598)', cidr: '100.64.0.0/10' },
  { name: 'Link-local / cloud metadata', cidr: '169.254.0.0/16' },
]

/** Parse one range per line: "name 10.0.0.0/16", "10.0.0.0/16 name", "name: 10.0.0.0/16" or a bare CIDR. */
export function parseRanges(text: string): { ranges: Range[]; errors: ParseError[] } {
  const ranges: Range[] = []
  const errors: ParseError[] = []
  text.split('\n').forEach((raw, i) => {
    const line = raw.replace(/#.*$/, '').trim()
    if (!line) return
    const m = line.match(/(\d{1,3}(?:\.\d{1,3}){3}(?:\/\d{1,2})?)/)
    if (!m) return errors.push({ line: i + 1, text: raw.trim(), error: 'No IPv4 CIDR found on this line' })
    const cidrText = m[1].includes('/') ? m[1] : `${m[1]}/32`
    const c = parseCidr(cidrText)
    if (typeof c === 'string') return errors.push({ line: i + 1, text: raw.trim(), error: c })
    const name = line.replace(m[1], '').replace(/^[\s:=,-]+|[\s:=,-]+$/g, '').trim() || `Range ${i + 1}`
    ranges.push({ line: i + 1, name, cidr: `${intToIp(c.base)}/${c.prefix}`, start: c.base, end: c.base + size(c.prefix) - 1, prefix: c.prefix })
  })
  return { ranges, errors }
}

export function findConflicts(ranges: Range[]): Conflict[] {
  const out: Conflict[] = []
  const sorted = [...ranges].sort((x, y) => x.start - y.start || x.prefix - y.prefix)
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length && sorted[j].start <= sorted[i].end; j++) {
      const a = sorted[i], b = sorted[j]
      if (a.isDefault && b.isDefault) continue
      const kind = a.start === b.start && a.end === b.end ? 'identical' : a.start <= b.start && a.end >= b.end ? 'contains' : 'inside'
      out.push({ a, b, kind })
    }
  }
  return out
}

/** First free block of the given prefix inside the private ranges that overlaps nothing listed. */
export function suggestFree(ranges: Range[], prefix: number, pools = ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16']): string | null {
  const block = size(prefix)
  const used = [...ranges].sort((a, b) => a.start - b.start)
  for (const pool of pools) {
    const p = parseCidr(pool)
    if (typeof p === 'string' || prefix < p.prefix) continue
    const poolEnd = p.base + size(p.prefix)
    let cand = p.base
    while (cand + block <= poolEnd) {
      const hit = used.find((r) => r.start <= cand + block - 1 && r.end >= cand)
      if (!hit) return `${intToIp(cand)}/${prefix}`
      cand = Math.ceil((hit.end + 1) / block) * block
    }
  }
  return null
}

export const SAMPLE = `# One range per line: name and CIDR in any order
hub-vnet          10.0.0.0/16
spoke-prod        10.1.0.0/16
spoke-dev         10.1.128.0/20
on-prem-london    10.20.0.0/14
on-prem-leeds     10.22.0.0/16
partner-vpn       192.168.10.0/24
aws-vpc-data      172.31.0.0/16`
