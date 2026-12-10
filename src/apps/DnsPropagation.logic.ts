/**
 * DNS Propagation Checker (build-handoff-network-tools.md A.1 no. 2).
 *
 * Compares answers across the public resolvers that allow browser lookups (Cloudflare, Google), plus a
 * region simulation using EDNS Client Subnet on Google Public DNS. This is a resolver and
 * region-simulated view, not physical probes in those places.
 *
 * Region subnets are /24s inside Google Cloud's published ranges for each region
 * (https://www.gstatic.com/ipranges/cloud.json, creationTime 2026-12-09). Geo-aware DNS services place
 * those ranges in the matching region. If Google returns scope /0, the answer doesn't vary by client subnet.
 */
import { normValue, type DohOk, type DohResult, type Provider } from './kit/doh'

export const REGIONS = [
  { key: 'uk', label: 'UK (London)', subnet: '34.4.48.0/24', source: 'Google Cloud europe-west2' },
  { key: 'eu', label: 'EU (Frankfurt)', subnet: '34.0.224.0/24', source: 'Google Cloud europe-west3' },
  { key: 'us-east', label: 'US East (Virginia)', subnet: '8.234.2.0/24', source: 'Google Cloud us-east4' },
  { key: 'us-west', label: 'US West (Oregon)', subnet: '8.229.0.0/24', source: 'Google Cloud us-west1' },
  { key: 'asia', label: 'Asia (Singapore)', subnet: '34.1.128.0/24', source: 'Google Cloud asia-southeast1' },
  { key: 'japan', label: 'Japan (Tokyo)', subnet: '34.84.0.0/24', source: 'Google Cloud asia-northeast1' },
  { key: 'au', label: 'Australia (Sydney)', subnet: '34.87.192.0/24', source: 'Google Cloud australia-southeast1' },
] as const

export type Probe = { key: string; label: string; provider: Provider; ecs?: string; note?: string }
export const PROBES: Probe[] = [
  { key: 'cloudflare', label: 'Cloudflare (1.1.1.1)', provider: 'cloudflare' },
  { key: 'google', label: 'Google (8.8.8.8)', provider: 'google' },
  ...REGIONS.map((r) => ({ key: r.key, label: r.label, provider: 'google' as Provider, ecs: r.subnet, note: `Google, simulating a client in ${r.source}` })),
]

export type Row = {
  probe: Probe
  state: 'ok' | 'nxdomain' | 'servfail' | 'error' | 'empty'
  values: string[]
  ttl: number | null
  /** Google's ECS scope: 0 means the answer is the same everywhere. null when not reported. */
  scope: number | null
  error?: string
  matches: boolean
}
export type Summary = { rows: Row[]; consensus: string[]; agree: number; total: number; varies: boolean; minTtl: number | null }

const key = (vals: string[]) => [...vals].sort().join('\n')

export function summarise(type: string, results: { probe: Probe; result: DohResult }[]): Summary {
  const base = results.map(({ probe, result }): Omit<Row, 'matches'> => {
    if (!result.ok) return { probe, state: 'error', values: [], ttl: null, scope: null, error: result.message }
    const own = result.answers.filter((a) => a.type === type)
    const state = result.rcode === 3 ? 'nxdomain' : result.rcode === 2 ? 'servfail' : result.rcode !== 0 ? 'error' : own.length ? 'ok' : 'empty'
    return { probe, state, values: [...new Set(own.map((a) => normValue(type, a.data)))], ttl: own.length ? Math.min(...own.map((a) => a.ttl)) : null, scope: result.ecs?.scope ?? null }
  })
  // consensus = the most common answer among probes that answered
  const counts = new Map<string, number>()
  for (const r of base) if (r.state !== 'error') counts.set(`${r.state}|${key(r.values)}`, (counts.get(`${r.state}|${key(r.values)}`) ?? 0) + 1)
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''
  const rows = base.map((r) => ({ ...r, matches: r.state !== 'error' && `${r.state}|${key(r.values)}` === top }))
  const answered = rows.filter((r) => r.state !== 'error')
  const ttls = rows.map((r) => r.ttl).filter((t): t is number => t !== null)
  return {
    rows,
    consensus: top ? top.split('|').slice(1).join('|').split('\n').filter(Boolean) : [],
    agree: rows.filter((r) => r.matches).length,
    total: answered.length,
    varies: counts.size > 1,
    minTtl: ttls.length ? Math.min(...ttls) : null,
  }
}

/** Plain-English verdict. */
export function verdict(s: Summary): string {
  if (!s.total) return 'No resolver answered.'
  if (!s.varies) {
    const geo = s.rows.some((r) => r.probe.ecs && r.scope === 0) ? ' The answer doesn’t vary by region.' : ''
    return `All ${s.total} answered the same.${geo}`
  }
  const geo = s.rows.filter((r) => r.probe.ecs && r.scope !== null && r.scope > 0 && !r.matches).length
  if (geo && s.rows.filter((r) => !r.probe.ecs && !r.matches).length === 0) return 'Answers differ by region: this name uses geo-aware DNS (common with CDNs and traffic managers), so that’s expected.'
  return `${s.agree} of ${s.total} agree. The others may still have an older answer cached: it changes when their cached copy expires${s.minTtl !== null ? `, within the TTL shown` : ''}.`
}

export const isOk = (r: DohResult): r is DohOk => r.ok
