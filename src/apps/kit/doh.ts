/**
 * Shared DNS-over-HTTPS client for the Network & DNS lookup tools (build-handoff-network-tools.md A.0, A.6).
 *
 * Every lookup goes from the visitor's browser straight to the public resolver they chose. Techies Help's
 * server is never involved and never proxies these requests (A.0 rule 1).
 *
 * Endpoints and CORS (A.0 rule 1, checked December 2026):
 * - Cloudflare `https://cloudflare-dns.com/dns-query` (JSON with `accept: application/dns-json`). Allows browser
 *   requests; used from the browser by the Email Delivery Troubleshooter since it launched.
 *   Terms: https://developers.cloudflare.com/1.1.1.1/privacy/public-dns-resolver/ (no IPs stored beyond 25 hours).
 * - Google `https://dns.google/resolve` (JSON API). Allows browser requests; same production history.
 *   Supports `edns_client_subnet`, used by the propagation checker's region simulation.
 *   Terms: https://developers.google.com/speed/public-dns/privacy and /terms.
 * Other public resolvers (Quad9, AdGuard, NextDNS…) are left out until their browser (CORS) support for the
 * JSON format has been confirmed in a real browser: the build environment has no outbound network.
 *
 * Polite-client limits (A.0 rule 4): at most 6 requests in flight, a 60-second in-memory cache, short pauses
 * between batches, and a clear "rate limited" state on HTTP 429.
 */

export const PROVIDERS = {
  cloudflare: {
    label: 'Cloudflare (1.1.1.1)',
    short: 'Cloudflare',
    url: 'https://cloudflare-dns.com/dns-query',
    policy: 'https://developers.cloudflare.com/1.1.1.1/privacy/public-dns-resolver/',
    ecs: false,
  },
  google: {
    label: 'Google Public DNS (8.8.8.8)',
    short: 'Google',
    url: 'https://dns.google/resolve',
    policy: 'https://developers.google.com/speed/public-dns/privacy',
    ecs: true,
  },
} as const
export type Provider = keyof typeof PROVIDERS
export const PROVIDER_KEYS = Object.keys(PROVIDERS) as Provider[]
export const otherProvider = (p: Provider): Provider => (p === 'cloudflare' ? 'google' : 'cloudflare')

export const RECORD_TYPES = ['A', 'AAAA', 'CNAME', 'MX', 'NS', 'SOA', 'TXT', 'CAA', 'SRV', 'PTR', 'DS', 'DNSKEY', 'HTTPS', 'SVCB'] as const
export type RecordType = (typeof RECORD_TYPES)[number] | 'RRSIG' | 'NSEC' | 'NSEC3'
export const TYPE_NUM: Record<number, RecordType> = {
  1: 'A', 2: 'NS', 5: 'CNAME', 6: 'SOA', 12: 'PTR', 15: 'MX', 16: 'TXT', 28: 'AAAA', 33: 'SRV', 43: 'DS', 46: 'RRSIG', 47: 'NSEC', 48: 'DNSKEY', 50: 'NSEC3', 64: 'SVCB', 65: 'HTTPS', 257: 'CAA',
}
export const isRecordType = (v: string): v is (typeof RECORD_TYPES)[number] => (RECORD_TYPES as readonly string[]).includes(v)

export const RCODES: Record<number, { code: string; meaning: string }> = {
  0: { code: 'NOERROR', meaning: 'The query worked.' },
  1: { code: 'FORMERR', meaning: 'The resolver couldn’t understand the query.' },
  2: { code: 'SERVFAIL', meaning: 'The resolver couldn’t get an answer. Often broken DNSSEC or unreachable nameservers.' },
  3: { code: 'NXDOMAIN', meaning: 'The name doesn’t exist.' },
  4: { code: 'NOTIMP', meaning: 'The resolver doesn’t support this kind of query.' },
  5: { code: 'REFUSED', meaning: 'The server refused to answer.' },
}

export type Rr = { name: string; type: RecordType | string; ttl: number; data: string }
export type DohFlags = { tc: boolean; rd: boolean; ra: boolean; ad: boolean; cd: boolean }
export type DohOk = {
  ok: true
  provider: Provider
  name: string
  type: string
  rcode: number
  flags: DohFlags
  answers: Rr[]
  authority: Rr[]
  comment?: string
  /** Google only: the client subnet the resolver used, and its scope ("/0" = not tailored by subnet). */
  ecs?: { subnet: string; scope: number | null }
  ms: number
}
export type DohFail = { ok: false; provider: Provider; kind: 'blocked' | 'intercepted' | 'rate-limited' | 'http' | 'limit'; message: string }
export type DohResult = DohOk | DohFail

export type QueryOpts = { dnssec?: boolean; cd?: boolean; ecs?: string; timeoutMs?: number }

const MAX_BYTES = 256 * 1024
const unDot = (s: string) => s.replace(/\.$/, '')

/** Parse the JSON form both resolvers return (application/dns-json). Untrusted: every field is checked. */
export function parseDoh(provider: Provider, name: string, type: string, json: unknown, ms = 0): DohResult {
  const j = json as Record<string, unknown>
  if (!j || typeof j !== 'object' || typeof j.Status !== 'number') return { ok: false, provider, kind: 'intercepted', message: 'The resolver sent something that isn’t a DNS answer.' }
  const rr = (list: unknown): Rr[] =>
    Array.isArray(list)
      ? list
          .filter((a): a is { name: string; type: number; TTL?: number; data: string } => Boolean(a) && typeof a.name === 'string' && typeof a.type === 'number' && typeof a.data === 'string')
          .slice(0, 500)
          .map((a) => ({ name: unDot(a.name).toLowerCase(), type: TYPE_NUM[a.type] ?? `TYPE${a.type}`, ttl: typeof a.TTL === 'number' ? a.TTL : 0, data: a.data.slice(0, 8192) }))
      : []
  const out: DohOk = {
    ok: true,
    provider,
    name,
    type,
    rcode: j.Status,
    flags: { tc: j.TC === true, rd: j.RD === true, ra: j.RA === true, ad: j.AD === true, cd: j.CD === true },
    answers: rr(j.Answer),
    authority: rr(j.Authority),
    ms,
  }
  const comment = Array.isArray(j.Comment) ? j.Comment.join(' ') : typeof j.Comment === 'string' ? j.Comment : undefined
  if (comment) out.comment = comment.slice(0, 500)
  if (typeof j.edns_client_subnet === 'string') {
    const [subnet, scope] = j.edns_client_subnet.split('/').length === 3 ? [j.edns_client_subnet.split('/').slice(0, 2).join('/'), Number(j.edns_client_subnet.split('/')[2])] : [j.edns_client_subnet, null]
    out.ecs = { subnet, scope: Number.isFinite(scope) ? (scope as number) : null }
  }
  return out
}

export function buildUrl(provider: Provider, name: string, type: string, o: QueryOpts = {}): string {
  const p = new URLSearchParams({ name, type })
  if (o.dnssec) p.set('do', provider === 'google' ? 'true' : '1')
  if (o.cd) p.set('cd', provider === 'google' ? 'true' : '1')
  if (o.ecs && provider === 'google') p.set('edns_client_subnet', o.ecs)
  return `${PROVIDERS[provider].url}?${p.toString()}`
}

// ---------- polite client: concurrency, cache, pauses ----------

export const MAX_IN_FLIGHT = 6
const CACHE_MS = 60_000
let inFlight = 0
const waiting: (() => void)[] = []
const cache = new Map<string, { at: number; result: Promise<DohResult> }>()

async function slot<T>(fn: () => Promise<T>): Promise<T> {
  if (inFlight >= MAX_IN_FLIGHT) await new Promise<void>((r) => waiting.push(r))
  inFlight++
  try {
    return await fn()
  } finally {
    inFlight--
    waiting.shift()?.()
  }
}

/** For tests. */
export function resetDohState() {
  cache.clear()
  inFlight = 0
  waiting.length = 0
  sessionProvider = null
}

export type Fetcher = (url: string, init: RequestInit) => Promise<Response>

/** One DNS query from the browser, cached for 60 seconds. Never throws. */
export function query(provider: Provider, name: string, type: string, o: QueryOpts = {}, fetcher: Fetcher = (u, i) => fetch(u, i)): Promise<DohResult> {
  const url = buildUrl(provider, name, type, o)
  const hit = cache.get(url)
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.result
  const result = slot(() => fetchOne(provider, name, type, url, o.timeoutMs ?? 8000, fetcher))
  cache.set(url, { at: Date.now(), result })
  result.then((r) => {
    if (!r.ok) cache.delete(url) // don't cache failures
  })
  return result
}

async function fetchOne(provider: Provider, name: string, type: string, url: string, timeoutMs: number, fetcher: Fetcher): Promise<DohResult> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  const t0 = Date.now()
  try {
    const res = await fetcher(url, { headers: { accept: 'application/dns-json' }, signal: ctrl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
    if (res.status === 429) return { ok: false, provider, kind: 'rate-limited', message: `${PROVIDERS[provider].short} is rate-limiting lookups from your network. Wait a minute and try again.` }
    if (!res.ok) return { ok: false, provider, kind: 'http', message: `${PROVIDERS[provider].short} answered HTTP ${res.status}.` }
    const ct = res.headers.get('content-type') ?? ''
    if (!/json/i.test(ct)) return { ok: false, provider, kind: 'intercepted', message: 'Something on your network answered instead of the resolver (often a web filter’s block page).' }
    const text = await res.text()
    if (text.length > MAX_BYTES) return { ok: false, provider, kind: 'http', message: 'The answer was too large to show.' }
    let json: unknown
    try {
      json = JSON.parse(text)
    } catch {
      return { ok: false, provider, kind: 'intercepted', message: 'Something on your network answered instead of the resolver (the reply wasn’t valid JSON).' }
    }
    return parseDoh(provider, name, type, json, Date.now() - t0)
  } catch {
    return { ok: false, provider, kind: 'blocked', message: `Couldn’t reach ${PROVIDERS[provider].short}. Your network, a firewall or a browser extension may be blocking it.` }
  } finally {
    clearTimeout(timer)
  }
}

/** Run many lookups politely: MAX_IN_FLIGHT at a time with a short pause between batches. */
export async function queryMany<T>(items: T[], run: (item: T) => Promise<DohResult>, pauseMs = 150): Promise<DohResult[]> {
  const out: DohResult[] = []
  for (let i = 0; i < items.length; i += MAX_IN_FLIGHT) {
    if (i) await new Promise((r) => setTimeout(r, pauseMs))
    out.push(...(await Promise.all(items.slice(i, i + MAX_IN_FLIGHT).map(run))))
  }
  return out
}

// ---------- network detection (A.6) ----------

export type ProbeState = 'ok' | 'blocked' | 'intercepted' | 'rate-limited' | 'error'
export type NetworkReport = { working: Provider | null; probes: Partial<Record<Provider, ProbeState>> }

let sessionProvider: Provider | null = null
/** The provider that last worked in this page session (memory only, never stored). */
export const workingProvider = () => sessionProvider

export const probeState = (r: DohResult): ProbeState => (r.ok ? 'ok' : r.kind === 'blocked' ? 'blocked' : r.kind === 'intercepted' ? 'intercepted' : r.kind === 'rate-limited' ? 'rate-limited' : 'error')

/**
 * Check the chosen provider answers (4-second timeout); if not, try the other one once.
 * Blocked and intercepted (a block page instead of JSON) both count as unusable.
 */
export async function detectNetwork(preferred: Provider, fetcher?: Fetcher): Promise<NetworkReport> {
  const probes: NetworkReport['probes'] = {}
  for (const p of [preferred, otherProvider(preferred)]) {
    const r = await query(p, 'example.com', 'A', { timeoutMs: 4000 }, fetcher)
    probes[p] = probeState(r)
    if (r.ok) {
      sessionProvider = p
      return { working: p, probes }
    }
  }
  return { working: null, probes }
}

// ---------- names, IPs and helpers ----------

/** Turn user input into a DNS name: strips scheme, path, trailing dot; converts IDNs to punycode. */
export function cleanName(input: string): { name: string; error?: string } {
  let d = input.trim().toLowerCase()
  if (!d) return { name: '', error: 'Enter a domain or host name, such as contoso.com' }
  if (d.length > 300) return { name: '', error: 'That name is too long. DNS names are at most 253 characters.' }
  d = d.replace(/^[a-z][a-z0-9+.-]*:\/\//, '').replace(/[/?#].*$/, '').replace(/:\d+$/, '').replace(/\.$/, '')
  if (d.includes('@')) d = d.split('@').pop()!
  try {
    if (/[^\x00-\x7f]/.test(d)) d = new URL(`http://${d}`).hostname
  } catch {
    return { name: d, error: 'That name has characters DNS can’t use.' }
  }
  if (!/^(?=.{1,253}$)(\*\.)?([a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9])?\.)*[a-z0-9_](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(d)) return { name: d, error: 'That doesn’t look like a valid DNS name. Use letters, digits, hyphens and dots, such as www.contoso.com' }
  return { name: d }
}

export function parseIpv4(s: string): number[] | null {
  const m = s.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (!m) return null
  const o = m.slice(1).map(Number)
  if (o.some((x, i) => x > 255 || (m[i + 1].length > 1 && m[i + 1].startsWith('0')))) return null
  return o
}

/** Expand an IPv6 address to 8 groups of 4 hex digits, or null if it isn't valid. */
export function expandIpv6(s: string): string[] | null {
  let a = s.trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/%.*$/, '')
  if (!/^[0-9a-f:.]+$/.test(a) || !a.includes(':')) return null
  // embedded IPv4 (::ffff:192.0.2.1)
  const v4 = a.match(/(\d+\.\d+\.\d+\.\d+)$/)
  if (v4) {
    const o = parseIpv4(v4[1])
    if (!o) return null
    a = a.slice(0, -v4[1].length) + `${((o[0] << 8) | o[1]).toString(16)}:${((o[2] << 8) | o[3]).toString(16)}`
  }
  const halves = a.split('::')
  if (halves.length > 2) return null
  const head = halves[0] ? halves[0].split(':') : []
  const tail = halves.length === 2 && halves[1] ? halves[1].split(':') : []
  if ([...head, ...tail].some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null
  const missing = 8 - head.length - tail.length
  if (halves.length === 1 ? missing !== 0 : missing < 1) return null
  return [...head, ...Array(halves.length === 2 ? missing : 0).fill('0'), ...tail].map((g) => g.padStart(4, '0'))
}

/** Compressed, lower-case IPv6 (RFC 5952). */
export function compressIpv6(groups: string[]): string {
  const g = groups.map((x) => x.replace(/^0+(?=.)/, ''))
  let best = { i: -1, n: 0 }
  for (let i = 0; i < 8; ) {
    if (g[i] !== '0') { i++; continue }
    let j = i
    while (j < 8 && g[j] === '0') j++
    if (j - i > best.n && j - i > 1) best = { i, n: j - i }
    i = j
  }
  if (best.i < 0) return g.join(':')
  return `${g.slice(0, best.i).join(':')}::${g.slice(best.i + best.n).join(':')}`
}

export type Ip = { family: 4 | 6; text: string; bytes: number[] }
export function parseIp(s: string): Ip | null {
  const v4 = parseIpv4(s)
  if (v4) return { family: 4, text: v4.join('.'), bytes: v4 }
  const v6 = expandIpv6(s)
  if (v6) return { family: 6, text: compressIpv6(v6), bytes: v6.flatMap((h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2), 16)]) }
  return null
}

/** The in-addr.arpa / ip6.arpa name for a reverse (PTR) lookup. */
export function reverseName(ip: Ip): string {
  if (ip.family === 4) return `${[...ip.bytes].reverse().join('.')}.in-addr.arpa`
  return `${ip.bytes.flatMap((b) => [b >> 4, b & 15]).reverse().map((n) => n.toString(16)).join('.')}.ip6.arpa`
}

/** Private, loopback, link-local, CGNAT, ULA and documentation ranges: anything not on the public internet. */
export function ipScope(ip: Ip): 'public' | 'private' | 'loopback' | 'link-local' | 'cgnat' | 'documentation' | 'other' {
  const b = ip.bytes
  if (ip.family === 4) {
    if (b[0] === 10 || (b[0] === 172 && b[1] >= 16 && b[1] <= 31) || (b[0] === 192 && b[1] === 168)) return 'private'
    if (b[0] === 127) return 'loopback'
    if (b[0] === 169 && b[1] === 254) return 'link-local'
    if (b[0] === 100 && b[1] >= 64 && b[1] <= 127) return 'cgnat'
    if ((b[0] === 192 && b[1] === 0 && b[2] === 2) || (b[0] === 198 && b[1] === 51 && b[2] === 100) || (b[0] === 203 && b[1] === 0 && b[2] === 113)) return 'documentation'
    // 198.18.0.0/15 is for benchmarks (RFC 2544); 192.0.0.0/24 is for protocol use (RFC 6890).
    if (b[0] === 0 || b[0] >= 224 || (b[0] === 198 && (b[1] & 0xfe) === 18) || (b[0] === 192 && b[1] === 0 && b[2] === 0)) return 'other'
    return 'public'
  }
  if (b.every((x, i) => (i === 15 ? x === 1 : x === 0))) return 'loopback'
  if ((b[0] & 0xfe) === 0xfc) return 'private'
  if (b[0] === 0xfe && (b[1] & 0xc0) === 0x80) return 'link-local'
  // 2001:db8::/32 (RFC 3849) and 3fff::/20 (RFC 9637).
  if ((b[0] === 0x20 && b[1] === 0x01 && b[2] === 0x0d && b[3] === 0xb8) || (b[0] === 0x3f && b[1] === 0xff && b[2] < 0x10)) return 'documentation'
  if ((b[0] & 0xe0) === 0x20) return 'public'
  return 'other'
}
export const isInternalIp = (s: string) => {
  const ip = parseIp(s)
  return Boolean(ip && ['private', 'loopback', 'link-local', 'cgnat'].includes(ipScope(ip)))
}

/** Join TXT character-strings: "v=spf1 " "-all" → v=spf1 -all. */
export function txtValue(data: string): string {
  const d = data.trim()
  if (!d.startsWith('"')) return d
  return [...d.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1].replace(/\\(.)/g, '$1')).join('')
}

/** Normalise a record's data so values from different sources compare equal. */
export function normValue(type: string, data: string): string {
  const d = data.trim()
  switch (type) {
    case 'A':
    case 'AAAA': {
      const ip = parseIp(d)
      return ip ? ip.text : d.toLowerCase()
    }
    case 'CNAME':
    case 'NS':
    case 'PTR':
      return unDot(d).toLowerCase()
    case 'MX': {
      const [pref, host] = d.split(/\s+/)
      return host ? `${Number(pref)} ${unDot(host).toLowerCase()}` : unDot(d).toLowerCase()
    }
    case 'TXT':
      return txtValue(d)
    case 'SRV': {
      const p = d.split(/\s+/)
      return p.length === 4 ? `${Number(p[0])} ${Number(p[1])} ${Number(p[2])} ${unDot(p[3]).toLowerCase()}` : d.toLowerCase()
    }
    case 'SOA': {
      const p = d.split(/\s+/)
      return p.length >= 7 ? [unDot(p[0]), unDot(p[1]), ...p.slice(2, 7).map(Number)].join(' ').toLowerCase() : d.toLowerCase()
    }
    default:
      return d.replace(/\s+/g, ' ')
  }
}

export function fmtTtl(s: number): string {
  if (s < 60) return `${s}s`
  if (s < 3600) return `${Math.floor(s / 60)}m${s % 60 ? ` ${s % 60}s` : ''}`
  if (s < 86400) return `${Math.floor(s / 3600)}h${Math.floor((s % 3600) / 60) ? ` ${Math.floor((s % 3600) / 60)}m` : ''}`
  return `${Math.floor(s / 86400)}d${Math.floor((s % 86400) / 3600) ? ` ${Math.floor((s % 86400) / 3600)}h` : ''}`
}
