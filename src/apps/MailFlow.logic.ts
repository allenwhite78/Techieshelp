/**
 * Email delivery troubleshooter: DNS checks run through a resolver function so they can be
 * tested offline. In the browser the resolver is a public DNS-over-HTTPS JSON endpoint.
 */
import { checkSpf } from './EmailAuth.logic'
import type { Source } from './kit/sources'

export { parseNdr, decodeCode, WHO_LABEL, SAMPLE_NDR, CODES } from './MailFlow.ndr'
export type { Ndr, Decoded, Who } from './MailFlow.ndr'

export const LAST_CHECKED = 'December 2026'
/** Where the codes, limits and sender requirements come from (checked 15 Dec 2026). */
export const SOURCES: Source[] = [
  { label: 'Email nondelivery reports and SMTP errors in Exchange Online (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/exchange/mail-flow-best-practices/non-delivery-reports-in-exchange-online/non-delivery-reports-in-exchange-online' },
  { label: 'Exchange Online limits: recipient rate limit (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/office365/servicedescriptions/exchange-online-service-description/exchange-online-limits' },
  { label: 'Email sender guidelines (Gmail Help)', url: 'https://support.google.com/a/answer/81126' },
  { label: 'Sender best practices (Yahoo Sender Hub)', url: 'https://senders.yahooinc.com/best-practices/' },
  { label: 'Outlook’s requirements for high-volume senders (Microsoft Tech Community)', url: 'https://techcommunity.microsoft.com/blog/microsoftdefenderforoffice365blog/strengthening-email-ecosystem/4399730' },
  { label: 'RFC 3463: Enhanced mail system status codes', url: 'https://www.rfc-editor.org/rfc/rfc3463' },
  { label: 'RFC 7208: SPF', url: 'https://www.rfc-editor.org/rfc/rfc7208' },
  { label: 'RFC 7489: DMARC', url: 'https://www.rfc-editor.org/rfc/rfc7489' },
  { label: 'RFC 8058: One-click unsubscribe', url: 'https://www.rfc-editor.org/rfc/rfc8058' },
]

// ---------- Resolver ----------

export type RType = 'A' | 'AAAA' | 'MX' | 'TXT' | 'CNAME'
export type Answer = { name: string; type: RType | string; data: string }
export type Lookup = { status: 'ok' | 'nxdomain' | 'error'; answers: Answer[]; secure?: boolean; error?: string }
export type Resolver = (name: string, type: RType) => Promise<Lookup>

export const RESOLVERS = {
  cloudflare: { label: 'Cloudflare (1.1.1.1)', url: 'https://cloudflare-dns.com/dns-query', policy: 'https://developers.cloudflare.com/1.1.1.1/privacy/public-dns-resolver/' },
  google: { label: 'Google Public DNS', url: 'https://dns.google/resolve', policy: 'https://developers.google.com/speed/public-dns/privacy' },
} as const
export type ResolverKey = keyof typeof RESOLVERS

const TYPE_NUM: Record<number, string> = { 1: 'A', 5: 'CNAME', 15: 'MX', 16: 'TXT', 28: 'AAAA' }

/** Parse the JSON form both resolvers return (application/dns-json). */
export function parseDohJson(json: unknown): Lookup {
  const j = json as { Status?: number; AD?: boolean; Answer?: { name: string; type: number; data: string }[] }
  if (typeof j?.Status !== 'number') return { status: 'error', answers: [], error: 'Unexpected response from the resolver' }
  if (j.Status === 3) return { status: 'nxdomain', answers: [], secure: j.AD }
  if (j.Status !== 0) return { status: 'error', answers: [], error: `Resolver returned status ${j.Status} (${j.Status === 2 ? 'SERVFAIL: often broken DNSSEC' : 'error'})` }
  return { status: 'ok', secure: j.AD, answers: (j.Answer ?? []).map((a) => ({ name: a.name.replace(/\.$/, ''), type: TYPE_NUM[a.type] ?? String(a.type), data: a.data })) }
}

export function dohResolver(key: ResolverKey, fetcher: typeof fetch = fetch): Resolver {
  const base = RESOLVERS[key].url
  return async (name, type) => {
    try {
      const res = await fetcher(`${base}?name=${encodeURIComponent(name)}&type=${type}`, { headers: { accept: 'application/dns-json' } })
      if (!res.ok) return { status: 'error', answers: [], error: `Resolver HTTP ${res.status}` }
      return parseDohJson(await res.json())
    } catch {
      return { status: 'error', answers: [], error: 'Couldn’t reach the resolver (offline, or blocked by a firewall or extension)' }
    }
  }
}

/** Join a TXT answer's character-strings: "v=spf1 " "-all" → v=spf1 -all. */
export function txtValue(data: string): string {
  const d = data.trim()
  if (!d.startsWith('"')) return d
  const parts = [...d.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1].replace(/\\(.)/g, '$1'))
  return parts.join('')
}

/** Wraps a resolver: caches answers, counts queries and stops at a safe limit. */
export function cached(resolve: Resolver, limit = 80): Resolver & { count: () => number } {
  const cache = new Map<string, Promise<Lookup>>()
  let n = 0
  const r = ((name: string, type: RType) => {
    const key = `${name.toLowerCase()}|${type}`
    if (!cache.has(key)) {
      n++
      cache.set(key, n > limit ? Promise.resolve({ status: 'error', answers: [], error: 'Query limit reached' } as Lookup) : resolve(name, type))
    }
    return cache.get(key)!
  }) as Resolver & { count: () => number }
  r.count = () => n
  return r
}

const ofType = (l: Lookup, t: string) => l.answers.filter((a) => a.type === t)
const txts = (l: Lookup) => ofType(l, 'TXT').map((a) => txtValue(a.data))

// ---------- Domain validation ----------

export function cleanDomain(input: string): { domain: string; error?: string } {
  let d = input.trim().toLowerCase()
  d = d.replace(/^[a-z]+:\/\//, '').replace(/[/?#].*$/, '')
  if (d.includes('@')) d = d.split('@').pop()!
  d = d.replace(/\.$/, '')
  if (!d) return { domain: '', error: 'Enter a domain, such as contoso.com, or an email address' }
  if (!/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,62}$/.test(d)) return { domain: d, error: 'That doesn’t look like a valid domain name' }
  return { domain: d }
}

const SECOND_LEVEL = /^(co|com|org|net|gov|ac|ltd|plc|sch|nhs|police|me|edu)$/
/** Approximate organisational domain (no public suffix list): contoso.co.uk, contoso.com. */
export function orgDomain(domain: string): string {
  const p = domain.split('.')
  if (p.length <= 2) return domain
  const keep = p.length >= 3 && p[p.length - 1].length === 2 && SECOND_LEVEL.test(p[p.length - 2]) ? 3 : 2
  return p.slice(-keep).join('.')
}

// ---------- Mail providers ----------

export type Provider = { key: string; label: string; mx: RegExp; spf?: string; dkim?: string[]; note?: string }
export const MAIL_PROVIDERS: Provider[] = [
  { key: 'm365', label: 'Microsoft 365 (Exchange Online)', mx: /\.mail\.protection\.outlook\.com$|\.mx\.microsoft$/, spf: 'spf.protection.outlook.com', dkim: ['selector1', 'selector2'] },
  { key: 'google', label: 'Google Workspace', mx: /(^|\.)(google|googlemail)\.com$|^smtp\.google\.com$/, spf: '_spf.google.com', dkim: ['google'] },
  { key: 'mimecast', label: 'Mimecast', mx: /\.mimecast\.com$/, spf: '_netblocks.mimecast.com', note: 'Mimecast is a gateway: mail is delivered on to the real mailbox service.' },
  { key: 'proofpoint', label: 'Proofpoint', mx: /\.pphosted\.com$|\.ppe-hosted\.com$/, note: 'Proofpoint is a gateway: mail is delivered on to the real mailbox service.' },
  { key: 'barracuda', label: 'Barracuda', mx: /\.barracudanetworks\.com$/, spf: '_spf.ess.barracudanetworks.com' },
  { key: 'zoho', label: 'Zoho Mail', mx: /\.zoho\.(com|eu|in)$/, spf: 'zoho.com', dkim: ['zmail'] },
  { key: 'fastmail', label: 'Fastmail', mx: /\.messagingengine\.com$/, spf: 'spf.messagingengine.com', dkim: ['fm1', 'fm2', 'fm3'] },
  { key: 'icloud', label: 'iCloud Mail', mx: /\.mail\.icloud\.com$/, spf: 'icloud.com', dkim: ['sig1'] },
  { key: 'proton', label: 'Proton Mail', mx: /\.protonmail\.ch$/, spf: '_spf.protonmail.ch', dkim: ['protonmail', 'protonmail2', 'protonmail3'] },
]
/** Common selectors for bulk-mail and other services, tried when looking for DKIM. */
export const COMMON_SELECTORS = ['selector1', 'selector2', 'google', 'k1', 'k2', 's1', 's2', 'default', 'dkim', 'mail', 'smtp', 'mandrill', 'mxvault', 'zmail', 'fm1', 'sig1', 'protonmail']

// ---------- Findings ----------

export type Level = 'fail' | 'warn' | 'ok' | 'info'
export type Area = 'MX' | 'SPF' | 'DKIM' | 'DMARC' | 'MTA-STS' | 'TLS-RPT' | 'BIMI' | 'DNS'
export type Finding = { level: Level; area: Area; title: string; detail?: string; fix?: string; record?: { host: string; type: string; value: string } }

// ---------- SPF tree ----------

export type SpfNode = { domain: string; record?: string; error?: string; terms: { term: string; lookup: boolean; void?: boolean; child?: SpfNode; note?: string }[] }
export type SpfResult = { root: SpfNode; lookups: number; voids: number; records: string[]; ip4: number; ip6: number; errors: string[] }

const MACRO = /%\{/
async function spfRecords(resolve: Resolver, domain: string): Promise<{ records: string[]; lookup: Lookup }> {
  const lookup = await resolve(domain, 'TXT')
  return { lookup, records: txts(lookup).filter((t) => /^v=spf1(\s|$)/i.test(t)) }
}

export async function expandSpf(resolve: Resolver, domain: string): Promise<SpfResult> {
  const state = { lookups: 0, voids: 0, ip4: 0, ip6: 0, errors: [] as string[], seen: new Set<string>() }
  const first = await spfRecords(resolve, domain)
  const root = await walk(domain, first.records, 0)
  return { root, lookups: state.lookups, voids: state.voids, records: first.records, ip4: state.ip4, ip6: state.ip6, errors: state.errors }

  async function walk(d: string, records: string[], depth: number): Promise<SpfNode> {
    const node: SpfNode = { domain: d, terms: [] }
    if (records.length === 0) { node.error = 'No SPF record'; return node }
    if (records.length > 1) { node.error = 'More than one SPF record (permerror)'; state.errors.push(`${d} has ${records.length} SPF records, which is a permanent error`) }
    node.record = records[0]
    state.seen.add(d)
    for (const raw of records[0].split(/\s+/).slice(1)) {
      if (!raw) continue
      const body = raw.replace(/^[+\-~?]/, '')
      const name = body.split(/[:=/]/)[0].toLowerCase()
      const target = /^(include:|redirect=|a:|mx:|exists:|ptr:)/i.test(body) ? body.slice(body.search(/[:=]/) + 1).split('/')[0] : ''
      const isLookup = ['include', 'a', 'mx', 'exists', 'redirect', 'ptr'].includes(name)
      const t: SpfNode['terms'][number] = { term: raw, lookup: isLookup }
      if (name === 'ip4') state.ip4++
      if (name === 'ip6') state.ip6++
      if (isLookup) state.lookups++
      if ((name === 'include' || name === 'redirect') && target) {
        if (MACRO.test(target)) t.note = 'Uses a macro, so it can’t be expanded here'
        else if (state.seen.has(target)) { t.note = 'Already counted (loop or duplicate include)'; if (state.lookups > 10) state.errors.push('Too many DNS lookups') }
        else if (depth >= 10 || state.lookups > 30) t.note = 'Not expanded: too deep'
        else {
          const sub = await spfRecords(resolve, target)
          if (sub.records.length === 0) {
            t.void = sub.lookup.status === 'nxdomain' || sub.lookup.answers.length === 0
            if (t.void) state.voids++
            t.note = sub.lookup.status === 'error' ? 'Lookup failed' : `${target} has no SPF record: permanent error for ${name}`
            state.errors.push(`${name}:${target} has no SPF record (permerror)`)
          }
          t.child = await walk(target, sub.records, depth + 1)
        }
      } else if ((name === 'a' || name === 'mx') && !MACRO.test(body)) {
        const host = target || d
        if (name === 'mx') {
          const mx = await resolve(host, 'MX')
          const n = ofType(mx, 'MX').length
          if (n === 0) { t.void = true; state.voids++; t.note = 'No MX records (void lookup)' }
          else { t.note = `${n} MX host${n === 1 ? '' : 's'}`; if (n > 10) state.errors.push(`mx at ${host} returns more than 10 hosts (permerror)`) }
        } else {
          const [a, aaaa] = await Promise.all([resolve(host, 'A'), resolve(host, 'AAAA')])
          const n = ofType(a, 'A').length + ofType(aaaa, 'AAAA').length
          if (n === 0) { t.void = true; state.voids++; t.note = 'No A/AAAA records (void lookup)' }
          else t.note = `${n} address${n === 1 ? '' : 'es'}`
        }
      }
      node.terms.push(t)
    }
    return node
  }
}

/** Flatten the tree into indented lines for display or export. */
export function spfLines(node: SpfNode, depth = 0): { depth: number; text: string; note?: string; bad?: boolean }[] {
  const out: { depth: number; text: string; note?: string; bad?: boolean }[] = []
  for (const t of node.terms) {
    out.push({ depth, text: t.term, note: t.note, bad: t.void || /permanent|no spf/i.test(t.note ?? '') })
    if (t.child?.record) out.push(...spfLines(t.child, depth + 1))
  }
  return out
}

// ---------- DMARC ----------

export type Dmarc = { record: string; tags: Record<string, string>; at: string; inherited: boolean }
export function parseTags(record: string): Record<string, string> {
  const tags: Record<string, string> = {}
  for (const part of record.split(';')) {
    const i = part.indexOf('=')
    if (i > 0) tags[part.slice(0, i).trim().toLowerCase()] = part.slice(i + 1).trim()
  }
  return tags
}
const mailtos = (v = '') => v.split(',').map((s) => s.trim().replace(/^mailto:/i, '').replace(/!.*$/, '')).filter(Boolean)

// ---------- Report ----------

export type DkimResult = { selector: string; host: string; status: 'found' | 'missing' | 'revoked' | 'cname-only' | 'error'; bits?: number; keyType?: string; target?: string; testing?: boolean }
export type Report = {
  domain: string
  mx: { host: string; pref: number; resolves: boolean | null }[]
  nullMx: boolean
  provider?: Provider
  providers: Provider[]
  spf?: SpfResult
  dmarc?: Dmarc
  dmarcAll: string[]
  dkim: DkimResult[]
  mtaSts?: string
  tlsRpt?: string
  bimi?: string
  dnssec: boolean
  findings: Finding[]
  queries: number
}

function rsaBits(p: string): number | undefined {
  const b = p.replace(/\s/g, '')
  if (!b) return undefined
  const bytes = Math.floor((b.length * 3) / 4)
  return bytes > 520 ? 4096 : bytes > 390 ? 3072 : bytes > 260 ? 2048 : bytes > 130 ? 1024 : 512
}

export async function checkDkim(resolve: Resolver, domain: string, selector: string): Promise<DkimResult> {
  const host = `${selector}._domainkey.${domain}`
  const l = await resolve(host, 'TXT')
  if (l.status === 'error') return { selector, host, status: 'error' }
  const rec = txts(l).find((t) => /(^|;)\s*(v=DKIM1|p=|k=)/i.test(t))
  const cname = ofType(l, 'CNAME')[0]?.data.replace(/\.$/, '')
  if (!rec) return cname ? { selector, host, status: 'cname-only', target: cname } : { selector, host, status: 'missing' }
  const tags = parseTags(rec)
  const keyType = (tags.k ?? 'rsa').toLowerCase()
  if (!tags.p) return { selector, host, status: 'revoked', keyType, target: cname }
  return { selector, host, status: 'found', keyType, bits: keyType === 'rsa' ? rsaBits(tags.p) : undefined, target: cname, testing: /(^|:)y(:|$)/.test(tags.t ?? '') }
}

export async function checkDomain(base: Resolver, domain: string, extraSelectors: string[] = [], onStep?: (s: string) => void): Promise<Report> {
  const resolve = cached(base)
  const findings: Finding[] = []
  const f = (x: Finding) => findings.push(x)
  const org = orgDomain(domain)

  // MX
  onStep?.('Mail servers (MX)')
  const mxL = await resolve(domain, 'MX')
  let dnssec = Boolean(mxL.secure)
  if (mxL.status === 'error') f({ level: 'warn', area: 'DNS', title: 'Couldn’t look up the domain', detail: mxL.error })
  if (mxL.status === 'nxdomain') f({ level: 'fail', area: 'DNS', title: `${domain} doesn’t exist in DNS`, detail: 'The resolver returned NXDOMAIN. Check the spelling, and that the domain is registered and its name servers are working.' })
  const mxRaw = ofType(mxL, 'MX').map((a) => { const [pref, host] = a.data.split(/\s+/); return { pref: Number(pref), host: (host ?? '').replace(/\.$/, '') } }).sort((a, b) => a.pref - b.pref)
  const nullMx = mxRaw.length === 1 && (mxRaw[0].host === '' || mxRaw[0].host === '.')
  const mx = await Promise.all(mxRaw.filter((m) => m.host && m.host !== '.').slice(0, 8).map(async (m) => {
    if (/^\d+\.\d+\.\d+\.\d+$/.test(m.host)) return { ...m, resolves: false }
    const [a, aaaa] = await Promise.all([resolve(m.host, 'A'), resolve(m.host, 'AAAA')])
    return { ...m, resolves: a.status === 'error' && aaaa.status === 'error' ? null : ofType(a, 'A').length + ofType(aaaa, 'AAAA').length > 0 }
  }))
  const providers = MAIL_PROVIDERS.filter((p) => mx.some((m) => p.mx.test(m.host)))
  const provider = providers.find((p) => p.dkim) ?? providers[0]
  if (mxL.status === 'ok') {
    if (nullMx) f({ level: 'info', area: 'MX', title: 'Null MX: this domain says it doesn’t receive email', detail: 'RFC 7505. Mail sent to it bounces immediately with 5.1.10. That’s correct for a domain that only sends, or never uses email.' })
    else if (!mx.length) {
      f({ level: 'fail', area: 'MX', title: 'No MX records', detail: 'Senders will fall back to the domain’s A record, which usually isn’t a mail server. Mail will be delayed and then bounce.', fix: 'Add the MX records your mail provider gives you. If the domain never receives email, publish a null MX instead.', record: { host: domain, type: 'MX', value: '0 .' } })
    } else {
      f({ level: 'ok', area: 'MX', title: `${mx.length} mail server${mx.length === 1 ? '' : 's'}${provider ? `: ${provider.label}` : ''}` })
      for (const m of mx) {
        if (/^\d+\.\d+\.\d+\.\d+$/.test(m.host)) f({ level: 'fail', area: 'MX', title: `MX points at an IP address (${m.host})`, detail: 'An MX must be a host name, not an IP. Many senders will reject it.', fix: 'Point the MX at a host name with an A record.' })
        else if (m.resolves === false) f({ level: 'fail', area: 'MX', title: `${m.host} has no IP address`, detail: 'The mail server named in the MX record doesn’t resolve, so senders can’t connect to it.', fix: 'Fix or remove this MX record.' })
      }
      if (providers.length > 1) f({ level: 'info', area: 'MX', title: `MX records point at more than one service (${providers.map((p) => p.label).join(', ')})`, detail: 'Normal during a migration or with a gateway in front. Make sure the lowest preference value is the service that should receive mail first.' })
      const gateway = providers.find((p) => p.note)
      if (gateway) f({ level: 'info', area: 'MX', title: `${gateway.label} gateway in front`, detail: `${gateway.note} If the mailbox service is Microsoft 365, set up Enhanced Filtering for Connectors so it sees the original sender’s IP for SPF.` })
    }
  }

  // SPF
  onStep?.('SPF')
  const spf = await expandSpf(resolve, domain)
  if (!spf.records.length) {
    f({ level: nullMx ? 'warn' : 'fail', area: 'SPF', title: 'No SPF record', detail: 'Receivers can’t tell which servers may send as this domain. Gmail, Yahoo and Microsoft require SPF or DKIM for all senders, and both for bulk senders.', fix: nullMx ? 'If the domain never sends email, publish v=spf1 -all.' : 'Publish one SPF TXT record listing every service that sends as this domain.', record: { host: domain, type: 'TXT', value: nullMx || !provider?.spf ? 'v=spf1 -all' : `v=spf1 include:${provider.spf} -all` } })
  } else {
    const rec = spf.records[0]
    const lint = checkSpf(rec)
    if (spf.records.length > 1) f({ level: 'fail', area: 'SPF', title: `${spf.records.length} SPF records`, detail: 'A domain must have exactly one. With two, SPF fails with a permanent error for every message.', fix: 'Merge them into one record.' })
    for (const p of lint.problems.filter((p) => !/DNS lookups/.test(p))) f({ level: /\+all|\?all|must start|invalid|Unknown/.test(p) ? 'fail' : 'warn', area: 'SPF', title: p })
    const lvl: Level = spf.lookups > 10 ? 'fail' : spf.lookups >= 9 ? 'warn' : 'ok'
    f({ level: lvl, area: 'SPF', title: `${spf.lookups} of 10 DNS lookups${lvl === 'ok' ? '' : spf.lookups > 10 ? ': over the limit' : ': close to the limit'}`, detail: lvl === 'fail' ? 'Over 10 lookups, receivers return permerror and SPF fails for every message, even from legitimate servers.' : lvl === 'warn' ? 'One more include will break SPF. Providers sometimes add includes inside their own records without notice.' : 'Counted through every nested include, as receivers do.', fix: lvl === 'ok' ? undefined : 'Remove services you no longer use, replace a, mx and ptr with ip4/ip6, or move some senders to a subdomain with its own SPF record.' })
    if (spf.voids > 2) f({ level: 'fail', area: 'SPF', title: `${spf.voids} void lookups (limit is 2)`, detail: 'Lookups that return nothing count towards a separate limit of 2 (RFC 7208 section 4.6.4). Over it, SPF fails.', fix: 'Remove includes or a/mx mechanisms that point at names with no records.' })
    else if (spf.voids) f({ level: 'warn', area: 'SPF', title: `${spf.voids} void lookup${spf.voids === 1 ? '' : 's'}`, detail: 'A mechanism points at a name with no records. It’s wasted, and more than 2 cause a permanent error.' })
    for (const e of spf.errors.filter((e) => /no SPF record/.test(e))) f({ level: 'fail', area: 'SPF', title: e, detail: 'An include that has no SPF record makes the whole check fail with permerror.', fix: 'Fix the include’s spelling or remove it.' })
    if (provider?.spf && !new RegExp(`include:${provider.spf.replace(/\./g, '\\.')}`, 'i').test(JSON.stringify(spf.root))) f({ level: 'warn', area: 'SPF', title: `SPF doesn’t include ${provider.spf}`, detail: `Mail is hosted by ${provider.label}, but its SPF include isn’t in the record. Mail your users send will fail SPF.`, fix: `Add include:${provider.spf} to the record.` })
    if (/~all\s*$/.test(rec) || /-all\s*$/.test(rec)) f({ level: 'ok', area: 'SPF', title: `Ends with ${rec.trim().split(/\s+/).pop()}`, detail: /~all$/.test(rec.trim()) ? 'Soft fail is fine when DMARC is enforced: DMARC decides what happens to failing mail.' : undefined })
  }

  // DMARC
  onStep?.('DMARC')
  let dmarc: Dmarc | undefined
  let dmarcAll: string[] = []
  for (const at of org !== domain ? [domain, org] : [domain]) {
    const l = await resolve(`_dmarc.${at}`, 'TXT')
    const recs = txts(l).filter((t) => /^v=DMARC1\s*(;|$)/i.test(t))
    if (recs.length) { dmarcAll = recs; dmarc = { record: recs[0], tags: parseTags(recs[0]), at, inherited: at !== domain }; break }
    const wrong = txts(l).find((t) => /v=dmarc/i.test(t))
    if (wrong) f({ level: 'fail', area: 'DMARC', title: `The DMARC record at _dmarc.${at} isn’t valid`, detail: `It must start with exactly v=DMARC1; (found “${wrong.slice(0, 40)}…”).` })
  }
  if (!dmarc) {
    f({ level: 'fail', area: 'DMARC', title: 'No DMARC record', detail: 'Without DMARC, anyone can send mail that appears to come from this domain, and Gmail, Yahoo and Microsoft reject or junk bulk mail from it.', fix: 'Start with p=none and reports so you can see who sends as you, then move to quarantine and reject.', record: { host: `_dmarc.${domain}`, type: 'TXT', value: `v=DMARC1; p=none; rua=mailto:dmarc-reports@${domain}; fo=1` } })
  } else {
    const t = dmarc.tags
    if (dmarcAll.length > 1) f({ level: 'fail', area: 'DMARC', title: 'More than one DMARC record', detail: 'Receivers ignore DMARC entirely when there are two records.', fix: 'Delete all but one.' })
    if (dmarc.inherited) f({ level: 'info', area: 'DMARC', title: `Uses the DMARC record of ${dmarc.at}`, detail: `There’s no record at _dmarc.${domain}, so the organisational domain’s policy applies${t.sp ? ` (sp=${t.sp} for subdomains)` : ''}.` })
    const p = (dmarc.inherited && t.sp ? t.sp : t.p ?? '').toLowerCase()
    if (!['none', 'quarantine', 'reject'].includes(p)) f({ level: 'fail', area: 'DMARC', title: 'Missing or invalid p= tag', detail: 'p= must be none, quarantine or reject, and it must come straight after v=DMARC1.' })
    else if (p === 'none') f({ level: 'warn', area: 'DMARC', title: 'Policy is p=none (monitoring only)', detail: 'Spoofed mail is still delivered. This meets the Gmail and Yahoo bulk-sender minimum, but doesn’t protect the domain.', fix: 'Once reports show all real mail passing, move to p=quarantine, then p=reject.' })
    else f({ level: 'ok', area: 'DMARC', title: `Policy is p=${p}`, detail: p === 'reject' ? 'Strongest protection: mail failing DMARC is refused.' : 'Mail failing DMARC goes to junk.' })
    const pct = t.pct ? Number(t.pct) : 100
    if (pct < 100 && p !== 'none') f({ level: 'warn', area: 'DMARC', title: `pct=${pct}: the policy applies to only ${pct}% of failing mail`, detail: 'The rest is treated one step lower (quarantine becomes none). Note that DMARCbis drops pct in favour of t=y.', fix: 'Move to pct=100 when you’re confident.' })
    if (t.sp === 'none' && p !== 'none' && !dmarc.inherited) f({ level: 'warn', area: 'DMARC', title: 'Subdomains are not protected (sp=none)', detail: 'Attackers can spoof anything.' + domain + ' even though the main domain is protected.', fix: 'Remove sp= or set it to quarantine or reject.' })
    const rua = mailtos(t.rua)
    if (!rua.length) f({ level: 'warn', area: 'DMARC', title: 'No aggregate reports (rua)', detail: 'You can’t see who is sending as your domain, or whether legitimate mail is failing.', fix: 'Add rua=mailto:<address> (a mailbox or a DMARC reporting service).' })
    else {
      f({ level: 'ok', area: 'DMARC', title: `Reports go to ${rua.join(', ')}` })
      for (const addr of rua) {
        const rd = addr.split('@')[1]?.toLowerCase()
        if (rd && orgDomain(rd) !== orgDomain(dmarc.at)) {
          const auth = await resolve(`${dmarc.at}._report._dmarc.${rd}`, 'TXT')
          if (!txts(auth).some((x) => /^v=DMARC1/i.test(x))) f({ level: 'warn', area: 'DMARC', title: `${rd} hasn’t authorised reports for ${dmarc.at}`, detail: `Reports to another domain need a record at ${dmarc.at}._report._dmarc.${rd} (RFC 7489 section 7.1). Without it, many receivers won’t send them.`, fix: 'Reporting services usually publish a wildcard for this; check the address is right.' })
        }
      }
    }
    if (t.adkim === 's' || t.aspf === 's') f({ level: 'info', area: 'DMARC', title: `Strict alignment (${[t.adkim === 's' && 'adkim=s', t.aspf === 's' && 'aspf=s'].filter(Boolean).join(', ')})`, detail: 'Subdomains won’t align with the main domain. Mail from bounce.' + domain + ' or similar will fail DMARC unless DKIM signs with the exact From domain.' })
  }

  // DKIM
  onStep?.('DKIM')
  const selectors = [...new Set([...extraSelectors.map((s) => s.trim().toLowerCase()).filter(Boolean), ...(provider?.dkim ?? []), ...COMMON_SELECTORS])].slice(0, 22)
  const dkimAll = await Promise.all(selectors.map((s) => checkDkim(resolve, domain, s)))
  const dkim = dkimAll.filter((d) => d.status !== 'missing' || extraSelectors.includes(d.selector) || provider?.dkim?.includes(d.selector))
  const found = dkim.filter((d) => d.status === 'found')
  if (found.length) f({ level: 'ok', area: 'DKIM', title: `DKIM key${found.length === 1 ? '' : 's'} found: ${found.map((d) => d.selector).join(', ')}` })
  for (const d of found) {
    if (d.bits && d.bits <= 1024) f({ level: 'warn', area: 'DKIM', title: `Selector ${d.selector} uses a ${d.bits}-bit key`, detail: 'Gmail and others treat keys under 2048 bits as weak.', fix: 'Rotate to a 2048-bit key (in Microsoft 365: Rotate DKIM keys, choosing 2048-bit).' })
    if (d.testing) f({ level: 'warn', area: 'DKIM', title: `Selector ${d.selector} is in testing mode (t=y)`, detail: 'Some receivers ignore signatures from keys in testing mode.' })
  }
  for (const d of dkim.filter((d) => d.status === 'revoked')) f({ level: 'info', area: 'DKIM', title: `Selector ${d.selector} is revoked (empty p=)`, detail: 'Fine if it’s an old key you’ve rotated away from.' })
  if (provider?.key === 'm365') {
    const missing = dkim.filter((d) => (d.selector === 'selector1' || d.selector === 'selector2') && d.status !== 'found')
    if (missing.length) f({ level: missing.length === 2 ? 'fail' : 'warn', area: 'DKIM', title: `Microsoft 365 DKIM ${missing.map((d) => d.selector).join(' and ')} not published`, detail: 'Without these CNAMEs, Exchange Online signs with the onmicrosoft.com domain, which doesn’t align with DMARC for your domain.', fix: 'Defender portal > Email authentication settings > DKIM: copy the two CNAME values, publish them, then enable signing.', record: { host: `${missing[0].selector}._domainkey.${domain}`, type: 'CNAME', value: `${missing[0].selector}-${domain.replace(/\./g, '-')}._domainkey.<tenant>.onmicrosoft.com` } })
  }
  if (provider?.key === 'google' && !found.some((d) => d.selector === 'google')) f({ level: 'warn', area: 'DKIM', title: 'Google Workspace DKIM key (selector google) not found', detail: 'Google signs with a d=*.gappssmtp.com key until you set up your own, which doesn’t align with DMARC.', fix: 'Admin console > Apps > Google Workspace > Gmail > Authenticate email: generate a 2048-bit key, publish it, then start authentication.' })
  if (!found.length && provider?.key !== 'm365' && provider?.key !== 'google') f({ level: 'warn', area: 'DKIM', title: 'No DKIM key found on common selectors', detail: 'DKIM keys can only be found if you know the selector. Look in a received message’s DKIM-Signature header for s= and add it under Extra selectors.' })

  // MTA-STS, TLS-RPT, BIMI
  onStep?.('MTA-STS, TLS-RPT and BIMI')
  const [sts, rpt, bimiL] = await Promise.all([resolve(`_mta-sts.${domain}`, 'TXT'), resolve(`_smtp._tls.${domain}`, 'TXT'), resolve(`default._bimi.${domain}`, 'TXT')])
  const mtaSts = txts(sts).find((x) => /^v=STSv1/i.test(x))
  const tlsRpt = txts(rpt).find((x) => /^v=TLSRPTv1/i.test(x))
  const bimi = txts(bimiL).find((x) => /^v=BIMI1/i.test(x))
  if (!nullMx && mx.length) {
    if (mtaSts) {
      const id = parseTags(mtaSts).id
      f({ level: id ? 'ok' : 'fail', area: 'MTA-STS', title: id ? 'MTA-STS is published' : 'MTA-STS record has no id', detail: `The policy itself is a file at https://mta-sts.${domain}/.well-known/mta-sts.txt. Check that it’s reachable over HTTPS with a valid certificate and that its mx: lines match your MX records.${id ? '' : ' Without id= senders ignore it.'}` })
    } else f({ level: 'info', area: 'MTA-STS', title: 'No MTA-STS', detail: 'MTA-STS tells senders to require TLS when delivering to you, which stops downgrade attacks. Exchange Online supports it for inbound mail.', fix: `Host a policy at https://mta-sts.${domain}/.well-known/mta-sts.txt starting in mode: testing, then publish the TXT record.`, record: { host: `_mta-sts.${domain}`, type: 'TXT', value: `v=STSv1; id=${new Date().toISOString().slice(0, 10).replace(/-/g, '')}01` } })
    if (tlsRpt) f({ level: /rua=/i.test(tlsRpt) ? 'ok' : 'warn', area: 'TLS-RPT', title: /rua=/i.test(tlsRpt) ? 'TLS reporting is on' : 'TLS-RPT record has no rua=' })
    else f({ level: 'info', area: 'TLS-RPT', title: 'No TLS reporting', detail: 'TLS-RPT sends you daily reports of TLS failures when others deliver to you. Useful alongside MTA-STS.', record: { host: `_smtp._tls.${domain}`, type: 'TXT', value: `v=TLSRPTv1; rua=mailto:tls-reports@${domain}` } })
  }
  if (bimi) {
    const tags = parseTags(bimi)
    const enforced = dmarc && ['quarantine', 'reject'].includes((dmarc.tags.p ?? '').toLowerCase()) && (dmarc.tags.pct ?? '100') === '100'
    f({ level: enforced ? 'ok' : 'warn', area: 'BIMI', title: 'BIMI logo published', detail: `${enforced ? '' : 'BIMI only works with DMARC at quarantine or reject and pct=100. '}${tags.a ? 'Has a certificate (a=), needed by Gmail and Apple.' : 'No certificate (a=): Gmail and Apple Mail need a VMC or CMC to show the logo.'}` })
  }

  if (mxL.secure) f({ level: 'ok', area: 'DNS', title: 'DNSSEC validated', detail: 'The resolver validated these answers with DNSSEC.' })
  dnssec = dnssec || Boolean(sts.secure)
  return { domain, mx, nullMx, provider, providers, spf, dmarc, dmarcAll, dkim, mtaSts, tlsRpt, bimi, dnssec, findings, queries: resolve.count() }
}

// ---------- Bulk sender requirements ----------

export type Req = { id: string; text: string; state: 'pass' | 'fail' | 'check'; note?: string }
/** Gmail and Yahoo (Feb 2024) and Outlook.com (May 2025) requirements for senders of over 5,000 messages a day. */
export function bulkSender(r: Report): Req[] {
  const spfOk = Boolean(r.spf?.records.length === 1 && r.spf.lookups <= 10 && !r.spf.errors.length)
  const dkimOk = r.dkim.some((d) => d.status === 'found')
  const dmarcOk = Boolean(r.dmarc && ['none', 'quarantine', 'reject'].includes((r.dmarc.tags.p ?? '').toLowerCase()))
  return [
    { id: 'spf', text: 'SPF published and valid for the sending domain', state: spfOk ? 'pass' : 'fail' },
    { id: 'dkim', text: 'DKIM signing with the From domain (2048-bit key recommended)', state: dkimOk ? 'pass' : 'check', note: dkimOk ? undefined : 'No key found on common selectors. Check a sent message’s DKIM-Signature d= and s= values.' },
    { id: 'dmarc', text: 'DMARC published, at least p=none', state: dmarcOk ? 'pass' : 'fail' },
    { id: 'align', text: 'From domain aligned with SPF or DKIM', state: 'check', note: 'Check in a received message’s headers with the Email Header Analyzer.' },
    { id: 'ptr', text: 'Sending IPs have matching forward and reverse DNS', state: 'check', note: 'Your provider usually handles this. 5.7.25 bounces mean it’s missing.' },
    { id: 'tls', text: 'Send over TLS', state: 'check' },
    { id: 'unsub', text: 'One-click unsubscribe (RFC 8058 List-Unsubscribe-Post) for marketing mail, honoured within 2 days', state: 'check' },
    { id: 'spam', text: 'Spam complaint rate below 0.3% (aim for under 0.1%) in Postmaster Tools', state: 'check' },
  ]
}

// ---------- Symptom triage ----------

export type Symptom = 'bounce' | 'junk' | 'spoof' | 'delay' | 'not-arriving'
export const SYMPTOMS: { key: Symptom; label: string; hint: string }[] = [
  { key: 'bounce', label: 'Mail bounces back', hint: 'You got a non-delivery report' },
  { key: 'junk', label: 'Mail lands in junk', hint: 'Delivered, but to spam' },
  { key: 'not-arriving', label: 'Mail never arrives', hint: 'No bounce, no message' },
  { key: 'delay', label: 'Mail is delayed', hint: 'Arrives minutes or hours late' },
  { key: 'spoof', label: 'Someone is spoofing us', hint: 'Fake mail using our domain' },
]

export type Step = { text: string; tool?: { slug: string; label: string }; tab?: 'ndr' | 'domain' }
export const TRIAGE: Record<Symptom, Step[]> = {
  bounce: [
    { text: 'Paste the bounce message into the decoder. The status code (such as 5.7.509) says what failed and who needs to fix it.', tab: 'ndr' },
    { text: 'If the code starts with 4, it’s temporary: the sending server keeps retrying for up to two days.' },
    { text: 'For 5.7.x authentication failures (SPF, DKIM, DMARC), run the domain check on the sender’s domain.', tab: 'domain' },
    { text: 'For 5.1.x address errors, check the spelling and clear the address from Outlook’s autocomplete list.' },
    { text: 'Build or fix the records with the generator.', tool: { slug: 'email-auth-record-generator', label: 'SPF, DKIM & DMARC generator' } },
  ],
  junk: [
    { text: 'Open the junked message, copy its headers and paste them into the header analyser. Look at Authentication-Results and the spam verdict (SCL, X-Forefront-Antispam-Report or X-Gm-Spam).', tool: { slug: 'email-header-analyzer', label: 'Email Header Analyzer' } },
    { text: 'Run the domain check on the sender’s domain: missing DKIM or DMARC is the most common cause.', tab: 'domain' },
    { text: 'If SPF passes but DMARC fails, the service is sending with its own bounce domain. Set up DKIM with your domain on that service so it aligns.' },
    { text: 'In Microsoft 365, check whether the message hit a transport rule or anti-spam policy using Message trace in the Exchange admin centre.' },
    { text: 'For bulk mail, check the requirements list below, and Google Postmaster Tools for spam rate and reputation.' },
  ],
  'not-arriving': [
    { text: 'Run a message trace: Exchange admin centre > Mail flow > Message trace (Microsoft 365), or Email Log Search (Google Workspace). It shows whether the message arrived and what happened.' },
    { text: 'Check quarantine (Defender portal > Review > Quarantine) and the recipient’s junk folder and inbox rules.' },
    { text: 'Run the domain check on the recipient’s domain: wrong or missing MX records send mail elsewhere.', tab: 'domain' },
    { text: 'If the sender is an app or device, check it’s authenticating (SMTP AUTH or a relay connector). Silent failures often show as 5.7.57 or 5.7.64 in its logs.' },
  ],
  delay: [
    { text: 'Paste the message headers into the header analyser to see which hop added the delay.', tool: { slug: 'email-header-analyzer', label: 'Email Header Analyzer' } },
    { text: 'A 4.x.x delay notice means the receiving server is refusing temporarily (greylisting, throttling or an outage). Paste it into the decoder.', tab: 'ndr' },
    { text: 'Check the recipient domain’s MX records: an MX that doesn’t resolve, or a dead backup MX, causes retries.', tab: 'domain' },
    { text: 'New sending IPs and tenants are throttled while they build reputation (4.7.500–699 in Exchange Online).' },
  ],
  spoof: [
    { text: 'Run the domain check on your domain. A DMARC policy of quarantine or reject is what stops spoofed mail being delivered.', tab: 'domain' },
    { text: 'Start with p=none and rua reports, fix every legitimate sender that fails, then move to quarantine and reject.' },
    { text: 'Protect unused domains too: v=spf1 -all, a null MX, and DMARC p=reject.' },
    { text: 'Check a spoofed message’s headers: if it’s from a look-alike domain, DMARC can’t help; use impersonation protection instead.', tool: { slug: 'email-header-analyzer', label: 'Email Header Analyzer' } },
  ],
}

// ---------- Outputs ----------

const ICON: Record<Level, string> = { fail: '✗', warn: '!', ok: '✓', info: 'i' }
export function counts(findings: Finding[]) {
  return { fail: findings.filter((x) => x.level === 'fail').length, warn: findings.filter((x) => x.level === 'warn').length, ok: findings.filter((x) => x.level === 'ok').length }
}

export function fixRecords(r: Report) {
  return r.findings.filter((x) => x.record && (x.level === 'fail' || x.level === 'warn' || x.level === 'info')).map((x) => ({ ...x.record!, why: x.title }))
}

export function reportMarkdown(r: Report): string {
  const c = counts(r.findings)
  const out = [`# Email delivery check: ${r.domain}`, '', `${c.fail} problems, ${c.warn} warnings, ${c.ok} passing. Checked ${new Date().toISOString().slice(0, 10)}.`, '']
  if (r.provider) out.push(`Mail provider: ${r.provider.label}`, '')
  const areas = [...new Set(r.findings.map((x) => x.area))]
  for (const a of areas) {
    out.push(`## ${a}`, '')
    for (const x of r.findings.filter((y) => y.area === a)) {
      out.push(`- ${ICON[x.level]} **${x.title}**${x.detail ? `. ${x.detail}` : ''}${x.fix ? ` Fix: ${x.fix}` : ''}`)
    }
    out.push('')
  }
  if (r.spf?.records[0]) out.push('## SPF record', '', '```', r.spf.records[0], '```', '')
  if (r.dmarc) out.push('## DMARC record', '', '```', r.dmarc.record, '```', '')
  const fixes = fixRecords(r)
  if (fixes.length) {
    out.push('## Suggested records', '', '| Host | Type | Value |', '|---|---|---|')
    for (const x of fixes) out.push(`| ${x.host} | ${x.type} | \`${x.value}\` |`)
    out.push('')
  }
  return out.join('\n')
}

export function ndrMarkdown(n: import('./MailFlow.ndr').Ndr): string {
  const out = ['# Bounce message decoded', '']
  if (n.recipient) out.push(`Recipient: ${n.recipient}`)
  if (n.reportingMta) out.push(`Reported by: ${n.reportingMta}`)
  out.push('')
  for (const d of n.codes) {
    out.push(`## ${d.smtp && d.smtp !== d.status ? `${d.smtp} ` : ''}${d.status}: ${d.specific?.title ?? d.generic}`, '')
    out.push(`${d.permanent ? 'Permanent failure' : 'Temporary failure'}. ${d.subject}: ${d.generic}.`, '')
    if (d.specific) out.push(d.specific.meaning, '', `Fix: ${d.specific.fix}`, '')
    if (d.text) out.push(`Server text: ${d.text}`, '')
  }
  return out.join('\n')
}

// ---------- Offline sample ----------

/** A fictional domain served from memory, so Load sample works without any network request. */
export const SAMPLE_DOMAIN = 'contoso.example'
const SAMPLE_ZONE: Record<string, Answer[]> = {
  'contoso.example|MX': [{ name: 'contoso.example', type: 'MX', data: '0 contoso-example.mail.protection.outlook.com.' }],
  'contoso-example.mail.protection.outlook.com|A': [{ name: 'contoso-example.mail.protection.outlook.com', type: 'A', data: '192.0.2.10' }],
  'contoso.example|TXT': [
    { name: 'contoso.example', type: 'TXT', data: '"v=spf1 include:spf.protection.outlook.com include:mail.fabrikam-mailer.example include:_spf.crm.example a mx ~all"' },
    { name: 'contoso.example', type: 'TXT', data: '"ms-domain-verification=00000000-0000-0000-0000-000000000000"' },
  ],
  'spf.protection.outlook.com|TXT': [{ name: 'spf.protection.outlook.com', type: 'TXT', data: '"v=spf1 ip4:40.92.0.0/15 ip4:40.107.0.0/16 ip4:52.100.0.0/15 ip4:104.47.0.0/17 ip6:2a01:111:f400::/48 ip6:2a01:111:f403::/49 include:spf2.outlook.com -all"' }],
  'spf2.outlook.com|TXT': [{ name: 'spf2.outlook.com', type: 'TXT', data: '"v=spf1 ip4:52.102.0.0/16 ip4:52.103.0.0/17 -all"' }],
  'mail.fabrikam-mailer.example|TXT': [{ name: 'mail.fabrikam-mailer.example', type: 'TXT', data: '"v=spf1 include:_spf1.fabrikam-mailer.example include:_spf2.fabrikam-mailer.example include:_spf3.fabrikam-mailer.example ~all"' }],
  '_spf1.fabrikam-mailer.example|TXT': [{ name: '_spf1.fabrikam-mailer.example', type: 'TXT', data: '"v=spf1 ip4:198.51.100.0/24 ~all"' }],
  '_spf2.fabrikam-mailer.example|TXT': [{ name: '_spf2.fabrikam-mailer.example', type: 'TXT', data: '"v=spf1 ip4:203.0.113.0/24 include:_spf4.fabrikam-mailer.example ~all"' }],
  '_spf3.fabrikam-mailer.example|TXT': [{ name: '_spf3.fabrikam-mailer.example', type: 'TXT', data: '"v=spf1 ip4:198.51.100.128/25 ~all"' }],
  '_spf4.fabrikam-mailer.example|TXT': [{ name: '_spf4.fabrikam-mailer.example', type: 'TXT', data: '"v=spf1 ip6:2001:db8::/32 ~all"' }],
  'contoso.example|A': [{ name: 'contoso.example', type: 'A', data: '192.0.2.80' }],
  '_dmarc.contoso.example|TXT': [{ name: '_dmarc.contoso.example', type: 'TXT', data: '"v=DMARC1; p=quarantine; pct=50; rua=mailto:dmarc@contoso.example,mailto:reports@dmarc-vendor.example"' }],
  'selector1._domainkey.contoso.example|TXT': [
    { name: 'selector1._domainkey.contoso.example', type: 'CNAME', data: 'selector1-contoso-example._domainkey.contoso.onmicrosoft.com.' },
    { name: 'selector1-contoso-example._domainkey.contoso.onmicrosoft.com', type: 'TXT', data: '"v=DKIM1; k=rsa; p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC1TaNgLlSyQMNWVLNLvyY/neDgaL2oqQE8T5illKqCgDtFHc8eHVAU+nlcaGmrKmDMw9dbgiGk1ocgZ56NR4ycfUHwQhvQPMUZw0cveel/8EAGoi/UyPmqfcPibytH81NFtTMAxUeM4Op8A6iHkvAMj5qLf4YRNsTkKAV" "QIDAQAB"' },
  ],
  'selector2._domainkey.contoso.example|TXT': [],
}
export const sampleResolver: Resolver = async (name, type) => {
  const key = `${name.toLowerCase()}|${type}`
  if (key in SAMPLE_ZONE) return { status: 'ok', answers: SAMPLE_ZONE[key] }
  return { status: name.endsWith('.example') && type !== 'TXT' ? 'ok' : 'nxdomain', answers: [] }
}
