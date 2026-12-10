/**
 * RDAP Domain, IP & ASN Lookup: the modern, structured replacement for WHOIS
 * (build-handoff-network-tools.md A.1 no. 9).
 *
 * Endpoints (all fetched from the visitor's browser; never proxied by our server, A.0 rule 1):
 * - IANA RDAP bootstrap registry: https://data.iana.org/rdap/{dns,ipv4,ipv6,asn}.json (RFC 9224).
 * - The registry's own RDAP server named there (e.g. Verisign for .com, Nominet for .uk, the five RIRs for
 *   IPs and ASNs). RFC 7480 §5.6 asks RDAP servers to allow browser requests (CORS); not all do. When a
 *   request is blocked we show a link to open the record instead of proxying it.
 * CORS: couldn't be confirmed from the build environment (no outbound network); the tool handles a block on
 * any of these requests and falls back to links. Terms: RDAP data is published for lookups of individual
 * records; we make one request per lookup, no bulk queries.
 */
import { parseIp, type Ip } from './kit/doh'

export const BOOTSTRAP = 'https://data.iana.org/rdap/'
export const MAX_BYTES = 512 * 1024
export const WEB_CLIENT = (kind: Kind, q: string) => `https://client.rdap.org/?type=${kind === 'ip' ? 'ip' : kind === 'asn' ? 'autnum' : 'domain'}&object=${encodeURIComponent(q)}`

export type Kind = 'domain' | 'ip' | 'asn'
export type Target = { kind: Kind; query: string; ip?: Ip; asn?: number; tld?: string }

export function parseTarget(input: string): { target?: Target; error?: string } {
  const t = input.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/?#].*$/, '').replace(/\.$/, '')
  if (!t) return { error: 'Enter a domain, IP address or AS number.' }
  const asn = t.match(/^as(\d{1,10})$/) ?? (/^\d{1,10}$/.test(t) ? [t, t] : null)
  if (asn) {
    const n = Number(asn[1])
    if (n > 4294967295) return { error: 'AS numbers go up to 4294967295.' }
    return { target: { kind: 'asn', query: String(n), asn: n } }
  }
  const ipText = t.replace(/\/\d{1,3}$/, '')
  const ip = parseIp(ipText)
  if (ip) return { target: { kind: 'ip', query: ip.text, ip } }
  let d = t
  try {
    if (/[^\x00-\x7f]/.test(d)) d = new URL(`http://${d}`).hostname
  } catch {
    return { error: 'That name has characters DNS can’t use.' }
  }
  if (!/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/.test(d)) return { error: 'Enter a registered domain (contoso.com), an IP address or an AS number (AS64500).' }
  return { target: { kind: 'domain', query: d, tld: d.split('.').pop() } }
}

type Services = [string[], string[]][]
export type Bootstrap = { services: Services }

/** Pick the RDAP base URL for a target from the bootstrap file (https only). */
export function findServer(t: Target, boot: Bootstrap): string | null {
  const https = (urls: string[]) => urls.find((u) => u.startsWith('https://')) ?? null
  if (t.kind === 'domain') {
    const labels = t.query.split('.')
    for (let i = 0; i < labels.length; i++) {
      const suffix = labels.slice(i).join('.')
      const hit = boot.services.find(([tlds]) => tlds.map((x) => x.toLowerCase()).includes(suffix))
      if (hit) return https(hit[1])
    }
    return null
  }
  if (t.kind === 'asn') {
    for (const [ranges, urls] of boot.services) {
      for (const r of ranges) {
        const [a, b] = r.split('-').map(Number)
        if (t.asn! >= a && t.asn! <= (b ?? a)) return https(urls)
      }
    }
    return null
  }
  let best: { len: number; url: string | null } = { len: -1, url: null }
  for (const [cidrs, urls] of boot.services) {
    for (const c of cidrs) {
      const [base, lenS] = c.split('/')
      const net = parseIp(base)
      const len = Number(lenS)
      if (!net || net.family !== t.ip!.family || !(len >= 0)) continue
      if (inPrefix(t.ip!.bytes, net.bytes, len) && len > best.len) best = { len, url: https(urls) }
    }
  }
  return best.url
}

export function inPrefix(ip: number[], net: number[], len: number): boolean {
  for (let i = 0; i < len; i++) {
    const byte = i >> 3
    const bit = 7 - (i & 7)
    if (((ip[byte] >> bit) & 1) !== ((net[byte] >> bit) & 1)) return false
  }
  return true
}

export const bootstrapFile = (k: Kind, ip?: Ip) => `${BOOTSTRAP}${k === 'domain' ? 'dns' : k === 'asn' ? 'asn' : ip?.family === 6 ? 'ipv6' : 'ipv4'}.json`
export const objectUrl = (base: string, t: Target) => `${base.replace(/\/?$/, '/')}${t.kind === 'domain' ? 'domain' : t.kind === 'ip' ? 'ip' : 'autnum'}/${encodeURIComponent(t.query)}`

// ---------- reading RDAP JSON ----------

export const STATUS_HELP: Record<string, string> = {
  active: 'Registered and working normally.',
  'client transfer prohibited': 'Locked by the registrar against transfer to another registrar. Normal and recommended.',
  'server transfer prohibited': 'Locked by the registry against transfer.',
  'client delete prohibited': 'The registrar has blocked deletion. Normal protection.',
  'server delete prohibited': 'The registry has blocked deletion.',
  'client update prohibited': 'The registrar has blocked changes (contacts, nameservers). Unlock it before making changes.',
  'server update prohibited': 'The registry has blocked changes.',
  'client renew prohibited': 'The registrar has blocked renewal: often a dispute or unpaid account.',
  'server renew prohibited': 'The registry has blocked renewal.',
  'client hold': 'The registrar has taken the domain out of DNS, so it doesn’t resolve. Often unpaid, unverified contact details or abuse.',
  'server hold': 'The registry has taken the domain out of DNS, so it doesn’t resolve.',
  'pending delete': 'Being deleted; it will soon be available to register again.',
  'redemption period': 'Expired and deleted; the owner can still restore it through the registrar for a fee.',
  'pending restore': 'A restore from the redemption period is in progress.',
  'pending transfer': 'A transfer to another registrar is in progress.',
  'pending renew': 'A renewal is being processed.',
  'pending create': 'Registration is being processed.',
  'pending update': 'A change is being processed.',
  'auto renew period': 'Just renewed automatically; it can still be cancelled for a short time.',
  'add period': 'Newly registered (grace period).',
  'renew period': 'Recently renewed (grace period).',
  'transfer period': 'Recently transferred (grace period).',
  inactive: 'Registered but has no nameservers, so it doesn’t resolve.',
  locked: 'Locked against changes.',
  'associated': 'Linked to other objects.',
  'removed': 'Some data was removed from this response.',
  'obscured': 'Some data is hidden in this response.',
  'private': 'Contact details are private.',
  'proxy': 'Contact details are a privacy or proxy service.',
}

type Entity = { roles?: string[]; vcardArray?: [string, [string, Record<string, unknown>, string, unknown][]]; entities?: Entity[]; publicIds?: { type: string; identifier: string }[] }
type Rdap = Record<string, unknown> & { entities?: Entity[]; events?: { eventAction: string; eventDate: string }[]; status?: string[]; nameservers?: { ldhName?: string }[]; links?: { rel?: string; href?: string; type?: string }[] }

const vcard = (e: Entity, prop: string): string | undefined => {
  const v = e.vcardArray?.[1]?.find((x) => x[0] === prop)?.[3]
  if (Array.isArray(v)) return v.filter((x) => typeof x === 'string' && x).join(' ') || undefined
  return typeof v === 'string' ? v.replace(/^mailto:|^tel:/, '') : undefined
}
const allEntities = (list: Entity[] = [], depth = 0): Entity[] => (depth > 3 ? [] : list.flatMap((e) => [e, ...allEntities(e.entities, depth + 1)]))
const clip = (s: unknown, n = 300) => (typeof s === 'string' ? s.slice(0, n) : undefined)

export type Report = {
  kind: Kind
  name: string
  handle?: string
  status: { code: string; help?: string }[]
  events: { action: string; date: string }[]
  registered?: string
  expires?: string
  updated?: string
  registrar?: string
  ianaId?: string
  abuse?: { email?: string; phone?: string }
  nameservers: string[]
  dnssec?: boolean
  org?: string
  country?: string
  range?: string
  type?: string
  related?: string
  notices: string[]
}

export function readRdap(kind: Kind, json: unknown): Report | null {
  const j = json as Rdap
  if (!j || typeof j !== 'object' || typeof j.objectClassName !== 'string') return null
  const ents = allEntities(j.entities)
  const byRole = (r: string) => ents.find((e) => e.roles?.includes(r))
  const registrar = byRole('registrar')
  const abuse = byRole('abuse')
  const registrant = byRole('registrant')
  const events = (Array.isArray(j.events) ? j.events : []).filter((e) => typeof e?.eventAction === 'string' && typeof e.eventDate === 'string').slice(0, 30).map((e) => ({ action: e.eventAction.slice(0, 60), date: e.eventDate.slice(0, 40) }))
  const ev = (a: string) => events.find((e) => e.action === a)?.date
  const status = (Array.isArray(j.status) ? j.status : []).filter((x) => typeof x === 'string').slice(0, 20).map((code) => ({ code: code.slice(0, 60), help: STATUS_HELP[code.toLowerCase()] }))
  const r: Report = {
    kind,
    name: clip(j.ldhName ?? j.name ?? j.handle, 253) ?? '',
    handle: clip(j.handle, 100),
    status,
    events,
    registered: ev('registration'),
    expires: ev('expiration'),
    updated: ev('last changed') ?? ev('last update of RDAP database'),
    registrar: registrar ? vcard(registrar, 'fn') : undefined,
    ianaId: registrar?.publicIds?.find((p) => /iana/i.test(p.type))?.identifier?.slice(0, 20),
    abuse: abuse ? { email: vcard(abuse, 'email'), phone: vcard(abuse, 'tel') } : undefined,
    nameservers: (Array.isArray(j.nameservers) ? j.nameservers : []).map((n) => clip(n?.ldhName, 253)?.toLowerCase()).filter((x): x is string => Boolean(x)).slice(0, 20),
    dnssec: typeof (j.secureDNS as { delegationSigned?: unknown })?.delegationSigned === 'boolean' ? Boolean((j.secureDNS as { delegationSigned: boolean }).delegationSigned) : undefined,
    notices: [],
  }
  if (kind !== 'domain') {
    const owner = registrant ?? byRole('administrative') ?? ents[0]
    r.org = owner ? vcard(owner, 'fn') : undefined
    r.country = clip(j.country, 10)
    r.type = clip(j.type, 60)
    if (kind === 'ip' && typeof j.startAddress === 'string') r.range = `${clip(j.startAddress, 60)} – ${clip(j.endAddress, 60)}`
    if (kind === 'asn' && typeof j.startAutnum === 'number') r.range = j.startAutnum === j.endAutnum ? `AS${j.startAutnum}` : `AS${j.startAutnum} – AS${j.endAutnum}`
    if (kind === 'ip' && Array.isArray(j.cidr0_cidrs)) {
      const c = (j.cidr0_cidrs as { v4prefix?: string; v6prefix?: string; length?: number }[]).map((x) => `${x.v4prefix ?? x.v6prefix}/${x.length}`).slice(0, 5)
      if (c.length) r.range = c.join(', ')
    }
  }
  const related = j.links?.find((l) => l.rel === 'related' && typeof l.href === 'string' && l.href.startsWith('https://'))?.href
  if (related) r.related = related.slice(0, 500)
  return r
}

/** Whole days from now until an ISO date (negative if past). */
export function daysUntil(iso: string | undefined, now = Date.now()): number | null {
  if (!iso) return null
  const t = Date.parse(iso)
  return Number.isFinite(t) ? Math.floor((t - now) / 86_400_000) : null
}

export function expiryNote(days: number | null): { level: 'ok' | 'warn' | 'bad'; text: string } | null {
  if (days === null) return null
  if (days < 0) return { level: 'bad', text: `Expired ${-days} day${days === -1 ? '' : 's'} ago` }
  if (days <= 30) return { level: 'bad', text: `Expires in ${days} day${days === 1 ? '' : 's'}` }
  if (days <= 90) return { level: 'warn', text: `Expires in ${days} days` }
  return { level: 'ok', text: `Expires in ${days} days (about ${Math.round(days / 30.4)} months)` }
}

// ---------- offline sample ----------

export const SAMPLE_RDAP = {
  objectClassName: 'domain',
  handle: '2336799_DOMAIN_COM-VRSN',
  ldhName: 'CONTOSO.COM',
  status: ['client delete prohibited', 'client transfer prohibited', 'client update prohibited'],
  events: [
    { eventAction: 'registration', eventDate: '1999-03-24T05:00:00Z' },
    { eventAction: 'expiration', eventDate: '2027-03-24T04:00:00Z' },
    { eventAction: 'last changed', eventDate: '2026-02-20T10:12:00Z' },
  ],
  entities: [
    {
      objectClassName: 'entity',
      roles: ['registrar'],
      publicIds: [{ type: 'IANA Registrar ID', identifier: '9999' }],
      vcardArray: ['vcard', [['version', {}, 'text', '4.0'], ['fn', {}, 'text', 'Example Registrar, Inc.']]],
      entities: [{ objectClassName: 'entity', roles: ['abuse'], vcardArray: ['vcard', [['version', {}, 'text', '4.0'], ['fn', {}, 'text', ''], ['tel', { type: 'voice' }, 'uri', 'tel:+1.5555550100'], ['email', {}, 'text', 'abuse@registrar.example']]] }],
    },
  ],
  nameservers: [{ objectClassName: 'nameserver', ldhName: 'NS1.CONTOSO.COM' }, { objectClassName: 'nameserver', ldhName: 'NS2.CONTOSO.COM' }],
  secureDNS: { delegationSigned: true },
}
