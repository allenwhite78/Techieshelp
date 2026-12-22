/** IPv4 route summarisation: exact minimal CIDR cover and a single supernet. Pure functions. */

import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
export const STANDARDS = ['RFC 4632 (CIDR)']
export const SOURCES: Source[] = [
  { label: 'RFC 4632: classless routing (CIDR)', url: 'https://www.rfc-editor.org/rfc/rfc4632' },
]

export type Net = { start: number; prefix: number; text: string }
export type Parsed = { nets: Net[]; errors: { line: number; text: string; msg: string }[]; fixed: { from: string; to: string }[] }

const ip2n = (ip: string) => ip.split('.').reduce((a, p) => a * 256 + Number(p), 0)
export const n2ip = (n: number) => [24, 16, 8, 0].map((s) => Math.floor(n / 2 ** s) % 256).join('.')
const size = (prefix: number) => 2 ** (32 - prefix)
export const cidr = (start: number, prefix: number) => `${n2ip(start)}/${prefix}`

export function parse(text: string, maxLines = 5000): Parsed {
  const out: Parsed = { nets: [], errors: [], fixed: [] }
  const lines = text.split(/[\n,;]+/).slice(0, maxLines)
  lines.forEach((raw, idx) => {
    const t = raw.replace(/#.*/, '').trim()
    if (!t) return
    const m = t.match(/^(\d{1,3}(?:\.\d{1,3}){3})(?:\/(\d{1,2}))?$/)
    if (!m || m[1].split('.').some((p) => Number(p) > 255)) {
      out.errors.push({ line: idx + 1, text: t, msg: 'Not an IPv4 network (use a.b.c.d/nn)' })
      return
    }
    const prefix = m[2] === undefined ? 32 : Number(m[2])
    if (prefix > 32) {
      out.errors.push({ line: idx + 1, text: t, msg: 'The prefix length must be 0 to 32' })
      return
    }
    const n = ip2n(m[1])
    const start = n - (n % size(prefix))
    if (start !== n) out.fixed.push({ from: t, to: cidr(start, prefix) })
    out.nets.push({ start, prefix, text: t })
  })
  return out
}

/** Merge into non-overlapping [start, end] ranges (end inclusive), joining adjacent ranges. */
export function ranges(nets: Net[]): [number, number][] {
  const rs = nets.map((x) => [x.start, x.start + size(x.prefix) - 1] as [number, number]).sort((a, b) => a[0] - b[0] || b[1] - a[1])
  const out: [number, number][] = []
  for (const r of rs) {
    const last = out[out.length - 1]
    if (last && r[0] <= last[1] + 1) last[1] = Math.max(last[1], r[1])
    else out.push([r[0], r[1]])
  }
  return out
}

/** Smallest set of CIDR blocks covering a range exactly. */
export function rangeToCidrs(start: number, end: number): { start: number; prefix: number }[] {
  const out: { start: number; prefix: number }[] = []
  let cur = start
  while (cur <= end) {
    let prefix = 32
    // grow the block while it stays aligned and inside the range
    while (prefix > 0) {
      const bigger = size(prefix - 1)
      if (cur % bigger !== 0 || cur + bigger - 1 > end) break
      prefix--
    }
    out.push({ start: cur, prefix })
    cur += size(prefix)
  }
  return out
}

/** Exact summary: covers precisely the input address space, nothing more. */
export function summarise(nets: Net[]) {
  return ranges(nets).flatMap(([a, b]) => rangeToCidrs(a, b))
}

/** One supernet that covers everything, and how many extra addresses it pulls in. */
export function supernet(nets: Net[]) {
  if (!nets.length) return null
  const rs = ranges(nets)
  const lo = rs[0][0]
  const hi = rs[rs.length - 1][1]
  let prefix = 32
  while (prefix > 0 && Math.floor(lo / size(prefix)) !== Math.floor(hi / size(prefix))) prefix--
  const start = lo - (lo % size(prefix))
  const covered = rs.reduce((a, [x, y]) => a + (y - x + 1), 0)
  return { start, prefix, total: size(prefix), covered, extra: size(prefix) - covered }
}

/** Input networks that sit entirely inside another input network (redundant routes). */
export function redundant(nets: Net[]): string[] {
  const out: string[] = []
  nets.forEach((a, i) => {
    const ae = a.start + size(a.prefix) - 1
    if (nets.some((b, j) => j !== i && b.prefix < a.prefix && b.start <= a.start && b.start + size(b.prefix) - 1 >= ae)) out.push(cidr(a.start, a.prefix))
  })
  return out
}

export const SAMPLE = `10.20.0.0/24
10.20.1.0/24
10.20.2.0/24
10.20.3.0/24
10.20.4.0/23
10.20.6.0/24
172.16.8.0/22
172.16.12.0/22
192.168.100.0/24
192.168.100.128/25`
