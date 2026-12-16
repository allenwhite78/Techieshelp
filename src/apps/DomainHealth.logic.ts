import type { Source } from './kit/sources'
/**
 * Domain Health Check (build-handoff-network-tools.md A.1 no. 8, with competitive improvements §3).
 *
 * Everything runs in the visitor's browser. Techies Help's server is never involved and never proxies
 * (A.0 rule 1). The checks are pure functions over an injected query function, so they're tested offline.
 *
 * Endpoints, CORS and terms (A.0 rules 1 and 4):
 * - DNS: the shared DoH client (src/apps/kit/doh.ts): Cloudflare or Google, chosen by the visitor.
 *   Mail checks reuse the Email Delivery Troubleshooter's logic (MailFlow.logic.ts) through an adapter.
 * - RPKI: RIPEstat Data API, `https://stat.ripe.net/data/network-info/data.json` and
 *   `https://stat.ripe.net/data/rpki-validation/data.json`, with sourceapp=techieshelp.
 *   Terms: https://stat.ripe.net/docs/data_api (no request limit, but register above 1,000 requests a day;
 *   at most 8 concurrent requests per IP). The docs don't state CORS support and the build environment can't
 *   reach RIPEstat, so CORS is unconfirmed: if the browser request fails, RPKI is reported as "couldn't
 *   check", left out of the grade, and the visitor gets a link to RIPEstat instead. No proxying.
 * - security.txt: one https GET from the browser to https://<domain>/.well-known/security.txt (RFC 9116).
 *   Most sites don't send CORS headers, so this usually fails; the visitor then gets a link and a paste box.
 *   Pasted text stays in memory (APP_PRINCIPLES 1.4–1.5).
 *
 * Polite client: DNS limits come from the DoH kit (6 in flight, 60 s cache). RIPEstat: at most 6 IPs, 2
 * requests each, 3 at a time.
 */
import { RCODES, ipScope, parseIp, txtValue, type DohOk, type DohResult, type QueryOpts } from './kit/doh'
import { checkDomain, orgDomain, parseTags, type Finding as MailFinding, type Lookup, type Report as MailReport, type Resolver as MailResolver } from './MailFlow.logic'
import { localCommand, type Os } from './kit/local-compare/parse'

export const LAST_CHECKED = 'December 2026'

/** Official sources for the dated facts (APP_PRINCIPLES 4.3), shown with the "last checked" note. */
export const SOURCES: Source[] = [
  { label: 'RFC 2182: selection and operation of secondary DNS servers', url: 'https://www.rfc-editor.org/rfc/rfc2182' },
  { label: 'RFC 8659: DNS Certification Authority Authorization (CAA)', url: 'https://www.rfc-editor.org/rfc/rfc8659' },
  { label: 'RFC 6811: BGP prefix origin validation (RPKI)', url: 'https://www.rfc-editor.org/rfc/rfc6811' },
  { label: 'RFC 9116: security.txt', url: 'https://www.rfc-editor.org/rfc/rfc9116' },
  { label: 'RIPEstat Data API (RIPE NCC)', url: 'https://stat.ripe.net/docs/data_api' },
  { label: 'Email security and anti-spoofing (NCSC)', url: 'https://www.ncsc.gov.uk/collection/email-security-and-anti-spoofing' },
]


// ---------- query function ----------

/** A DNS query bound to one resolver. In the browser: (n, t, o) => query(provider, n, t, o). */
export type Q = (name: string, type: string, o?: QueryOpts) => Promise<DohResult>

/** Adapt the DoH kit to the Email Delivery Troubleshooter's resolver shape, so its mail checks can be reused. */
export function mailResolver(q: Q): MailResolver {
  return async (name, type): Promise<Lookup> => {
    const r = await q(name, type)
    if (!r.ok) return { status: 'error', answers: [], error: r.message }
    if (r.rcode === 3) return { status: 'nxdomain', answers: [], secure: r.flags.ad }
    if (r.rcode !== 0) return { status: 'error', answers: [], error: `Resolver returned ${RCODES[r.rcode]?.code ?? r.rcode}${r.rcode === 2 ? ' (often broken DNSSEC)' : ''}` }
    return { status: 'ok', secure: r.flags.ad, answers: r.answers.map((a) => ({ name: a.name, type: a.type, data: a.data })) }
  }
}

// ---------- categories and findings ----------

export type Level = 'fail' | 'warn' | 'ok' | 'info'
export type Cat = 'ns' | 'dnssec' | 'caa' | 'dangling' | 'mx' | 'spf' | 'dmarc' | 'dkim' | 'transport' | 'bimi' | 'ipv6' | 'rpki' | 'securitytxt'
export type ToolLink = { href: string; label: string }
export type Finding = { cat: Cat; level: Level; title: string; detail?: string; fix?: string; record?: { host: string; type: string; value: string } }

/** Weights add up to 100. A weight of 0 is shown but not graded. Documented on the page ("How the grade works"). */
export const CATEGORIES: Record<Cat, { label: string; weight: number; what: string; tools: ToolLink[] }> = {
  dmarc: { label: 'DMARC', weight: 20, what: 'Tells receivers what to do with mail that fails SPF and DKIM, and sends you reports.', tools: [{ href: '/apps/email-auth-record-generator', label: 'SPF, DKIM & DMARC Record Generator' }, { href: '/guides/exchange-online-spf-dkim-dmarc', label: 'Exchange Online SPF, DKIM and DMARC guide' }] },
  spf: { label: 'SPF', weight: 15, what: 'Lists the servers allowed to send mail as the domain.', tools: [{ href: '/apps/email-auth-record-generator', label: 'SPF, DKIM & DMARC Record Generator' }] },
  dkim: { label: 'DKIM', weight: 10, what: 'Public keys receivers use to check mail was signed by the domain.', tools: [{ href: '/apps/mail-flow-troubleshooter', label: 'Email Delivery Troubleshooter' }] },
  ns: { label: 'Name servers and SOA', weight: 10, what: 'The servers that answer for the zone, and its start-of-authority record.', tools: [{ href: '/apps/dns-lookup', label: 'DNS Lookup' }] },
  dnssec: { label: 'DNSSEC', weight: 10, what: 'Signatures that let resolvers prove answers weren’t tampered with.', tools: [{ href: '/apps/dns-lookup', label: 'DNS Lookup' }] },
  mx: { label: 'Mail servers (MX)', weight: 5, what: 'Where mail for the domain is delivered.', tools: [{ href: '/apps/mail-flow-troubleshooter', label: 'Email Delivery Troubleshooter' }] },
  caa: { label: 'CAA', weight: 5, what: 'Which certificate authorities may issue certificates for the domain.', tools: [{ href: '/apps/dns-record-generator', label: 'DNS Record & Zone File Generator' }] },
  transport: { label: 'MTA-STS and TLS-RPT', weight: 5, what: 'Makes senders use TLS when delivering to you, and reports when they can’t.', tools: [{ href: '/apps/dns-record-generator', label: 'DNS Record & Zone File Generator' }] },
  ipv6: { label: 'IPv6', weight: 5, what: 'Whether the website and mail servers have IPv6 (AAAA) addresses.', tools: [{ href: '/apps/whats-my-ip', label: 'What’s My IP & IPv6 Test' }] },
  rpki: { label: 'RPKI', weight: 5, what: 'Whether the routes to the web and mail servers are protected by signed route origins (ROAs).', tools: [] },
  securitytxt: { label: 'security.txt', weight: 5, what: 'A file that tells researchers how to report a security problem to you.', tools: [] },
  dangling: { label: 'Dangling CNAMEs', weight: 5, what: 'Common host names whose alias points at something that no longer exists.', tools: [{ href: '/apps/dns-lookup', label: 'DNS Lookup' }] },
  bimi: { label: 'BIMI (not graded)', weight: 0, what: 'Brand logo shown next to your mail in some inboxes.', tools: [] },
}
export const CAT_ORDER: Cat[] = ['dmarc', 'spf', 'dkim', 'mx', 'transport', 'ns', 'dnssec', 'caa', 'dangling', 'ipv6', 'rpki', 'securitytxt', 'bimi']

const AREA_CAT: Record<MailFinding['area'], Cat | null> = { MX: 'mx', SPF: 'spf', DKIM: 'dkim', DMARC: 'dmarc', 'MTA-STS': null, 'TLS-RPT': null, BIMI: 'bimi', DNS: 'ns' }

/** Turn the troubleshooter's findings into health-check findings. Transport is rebuilt here (it's graded); its DNSSEC line is replaced by ours. */
export function fromMail(r: MailReport): Finding[] {
  const out: Finding[] = []
  for (const f of r.findings) {
    const cat = AREA_CAT[f.area]
    if (!cat) continue
    if (f.area === 'DNS' && /DNSSEC/.test(f.title)) continue
    out.push({ cat, level: f.level, title: f.title, detail: f.detail, fix: f.fix, record: f.record })
  }
  if (r.nullMx || !r.mx.length) return out
  const d = r.domain
  if (r.mtaSts) {
    const id = parseTags(r.mtaSts).id
    out.push({ cat: 'transport', level: id ? 'ok' : 'fail', title: id ? 'MTA-STS is published' : 'The MTA-STS record has no id=', detail: `The policy itself is a file at https://mta-sts.${d}/.well-known/mta-sts.txt. Check it’s reachable over HTTPS with a valid certificate and its mx: lines match your MX records.` })
  } else {
    out.push({ cat: 'transport', level: 'warn', title: 'No MTA-STS', detail: 'Without MTA-STS, a sender can be tricked into delivering to you without encryption. The NCSC recommends it for receiving mail.', fix: `Host a policy at https://mta-sts.${d}/.well-known/mta-sts.txt in mode: testing, then publish the TXT record. Move to mode: enforce once TLS reports look clean.`, record: { host: `_mta-sts.${d}`, type: 'TXT', value: 'v=STSv1; id=2026121101' } })
  }
  if (r.tlsRpt) out.push({ cat: 'transport', level: /rua=/i.test(r.tlsRpt) ? 'ok' : 'warn', title: /rua=/i.test(r.tlsRpt) ? 'TLS reporting is on' : 'The TLS-RPT record has no rua=' })
  else out.push({ cat: 'transport', level: 'warn', title: 'No TLS reporting (TLS-RPT)', detail: 'TLS-RPT sends you daily reports when other servers can’t deliver to you securely.', record: { host: `_smtp._tls.${d}`, type: 'TXT', value: `v=TLSRPTv1; rua=mailto:tls-reports@${d}` } })
  return out
}

// ---------- zone, name servers and SOA ----------

const unDot = (s: string) => s.replace(/\.$/, '').toLowerCase()
const ofType = (r: DohResult, t: string) => (r.ok ? r.answers.filter((a) => a.type === t) : [])

/** The zone a name belongs to: the owner of the SOA in the answer, or in the authority section for a non-apex name. */
export function zoneOf(name: string, soa: DohResult): string {
  if (!soa.ok) return name
  const a = soa.answers.find((x) => x.type === 'SOA') ?? soa.authority.find((x) => x.type === 'SOA')
  return a ? unDot(a.name) : name
}

export type Soa = { mname: string; rname: string; serial: number; refresh: number; retry: number; expire: number; minimum: number }
export function parseSoa(data: string): Soa | null {
  const p = data.trim().split(/\s+/)
  if (p.length < 7) return null
  const n = p.slice(2, 7).map(Number)
  if (n.some((x) => !Number.isFinite(x))) return null
  return { mname: unDot(p[0]), rname: unDot(p[1]), serial: n[0], refresh: n[1], retry: n[2], expire: n[3], minimum: n[4] }
}

export async function checkNameServers(q: Q, zone: string): Promise<{ findings: Finding[]; ns: { host: string; ips: string[] }[]; soa: Soa | null; exists: boolean }> {
  const f: Finding[] = []
  const [nsR, soaR] = await Promise.all([q(zone, 'NS'), q(zone, 'SOA')])
  if (nsR.ok && nsR.rcode === 3) {
    return { findings: [{ cat: 'ns', level: 'fail', title: `${zone} doesn’t exist in DNS`, detail: 'The resolver returned NXDOMAIN. Check the spelling, and that the domain is registered and delegated to working name servers.' }], ns: [], soa: null, exists: false }
  }
  if (!nsR.ok || !soaR.ok) return { findings: [{ cat: 'ns', level: 'warn', title: 'Couldn’t look up the name servers', detail: (!nsR.ok ? nsR.message : !soaR.ok ? soaR.message : '') || undefined }], ns: [], soa: null, exists: true }
  if (nsR.rcode === 2) f.push({ cat: 'ns', level: 'fail', title: 'The resolver couldn’t get an answer for the zone (SERVFAIL)', detail: 'Usually broken DNSSEC, or name servers that don’t answer.' })
  const hosts = [...new Set(ofType(nsR, 'NS').map((a) => unDot(a.data)))].slice(0, 8)
  const ns = await Promise.all(hosts.map(async (host) => {
    const [a, aaaa] = await Promise.all([q(host, 'A'), q(host, 'AAAA')])
    return { host, ips: [...ofType(a, 'A'), ...ofType(aaaa, 'AAAA')].map((x) => x.data.trim()) }
  }))
  if (!hosts.length) f.push({ cat: 'ns', level: 'fail', title: 'No NS records returned', detail: 'Every zone needs name servers listed at its apex.' })
  else if (hosts.length < 2) f.push({ cat: 'ns', level: 'fail', title: 'Only one name server', detail: 'RFC 1034 (section 4.1) requires every zone to be available from at least two servers, so one outage doesn’t take the domain offline.', fix: 'Add a second name server, ideally on a different network.' })
  else f.push({ cat: 'ns', level: 'ok', title: `${hosts.length} name servers: ${hosts.join(', ')}` })
  for (const n of ns) if (!n.ips.length) f.push({ cat: 'ns', level: 'fail', title: `${n.host} has no IP address`, detail: 'A name server that doesn’t resolve can’t answer queries. Resolvers waste time trying it.', fix: 'Remove it from the NS records at your registrar and in the zone, or fix its address records.' })
  const v4 = ns.flatMap((n) => n.ips.map((ip) => parseIp(ip)).filter((ip) => ip?.family === 4)).map((ip) => ip!.bytes.slice(0, 3).join('.'))
  if (hosts.length >= 2 && v4.length >= 2 && new Set(v4).size === 1) f.push({ cat: 'ns', level: 'warn', title: 'All name servers are in the same /24 network', detail: 'RFC 2182 (section 3.1) advises placing secondary servers on different networks, so one network problem can’t take every server offline.' })
  const soaA = ofType(soaR, 'SOA')[0]
  const soa = soaA ? parseSoa(soaA.data) : null
  if (!soaA) f.push({ cat: 'ns', level: 'fail', title: 'No SOA record at the zone apex', detail: 'Every zone has exactly one SOA record. Without it, resolvers can’t tell how long to cache “no such name” answers.' })
  else if (soa) {
    f.push({ cat: 'ns', level: 'ok', title: `SOA serial ${soa.serial}, primary ${soa.mname}` })
    if (soa.minimum > 86400) f.push({ cat: 'ns', level: 'info', title: `Negative caching time is ${Math.round(soa.minimum / 3600)} hours`, detail: 'Resolvers remember that a name doesn’t exist for this long, so a new record can take that long to appear for anyone who looked before it existed. RFC 2308 (section 5) suggests one to three hours.' })
  }
  return { findings: f, ns, soa, exists: true }
}

// ---------- DNSSEC ----------

export async function checkDnssec(q: Q, zone: string): Promise<Finding[]> {
  const [soa, ds, key] = await Promise.all([q(zone, 'SOA', { dnssec: true }), q(zone, 'DS'), q(zone, 'DNSKEY')])
  if (!soa.ok || !ds.ok) return [{ cat: 'dnssec', level: 'warn', title: 'Couldn’t check DNSSEC', detail: (!soa.ok ? soa.message : !ds.ok ? ds.message : '') || undefined }]
  const hasDs = ofType(ds, 'DS').length > 0
  const hasKey = key.ok && ofType(key, 'DNSKEY').length > 0
  if (soa.rcode === 2) return [{ cat: 'dnssec', level: 'fail', title: 'DNSSEC is broken (SERVFAIL)', detail: 'Validating resolvers can’t verify the zone’s signatures, so they refuse to answer at all. Everyone using a validating resolver (including Google and Cloudflare) sees the domain as down.', fix: 'Check the DS record at your registrar matches the zone’s current key, and that signatures haven’t expired. If you can’t fix it quickly, remove the DS record at the registrar to turn DNSSEC off safely.' }]
  if (hasDs && soa.flags.ad) return [{ cat: 'dnssec', level: 'ok', title: 'Signed and validated', detail: 'The parent zone has a DS record and the resolver validated the signatures (AD flag).' }]
  if (hasDs) return [{ cat: 'dnssec', level: 'warn', title: 'A DS record exists but the answer wasn’t validated', detail: 'The resolver didn’t set the AD flag. Check the chain with the DNS Lookup (DNSSEC signatures on).' }]
  if (hasKey) return [{ cat: 'dnssec', level: 'warn', title: 'The zone is signed but not linked to its parent', detail: 'DNSKEY records exist, but there’s no DS record at the registrar, so resolvers can’t validate the signatures.', fix: 'Add the DS record (from your DNS host) at your registrar.' }]
  return [{ cat: 'dnssec', level: 'warn', title: 'Not signed with DNSSEC', detail: 'Resolvers can’t prove answers for this domain are genuine. The NCSC advises considering DNSSEC for public domains; check your DNS host and registrar both support it before you start.', fix: 'Turn on DNSSEC at your DNS host, then publish the DS record it gives you at your registrar.' }]
}

// ---------- CAA (RFC 8659) ----------

export type CaaRecord = { flags: number; tag: string; value: string }

/** Parse CAA data in presentation format (0 issue "ca.example") or RFC 3597 generic form (\# 22 00 05 69…), which Cloudflare's JSON API used until mid-2026. */
export function parseCaa(data: string): CaaRecord | null {
  const d = data.trim()
  const generic = d.match(/^\\#\s+(\d+)\s+([0-9a-f\s]+)$/i)
  if (generic) {
    const bytes = (generic[2].replace(/\s/g, '').match(/../g) ?? []).map((h) => parseInt(h, 16))
    if (bytes.length < 2 || bytes.length !== Number(generic[1])) return null
    const len = bytes[1]
    if (2 + len > bytes.length) return null
    const ascii = (b: number[]) => String.fromCharCode(...b)
    return { flags: bytes[0], tag: ascii(bytes.slice(2, 2 + len)).toLowerCase(), value: ascii(bytes.slice(2 + len)) }
  }
  const m = d.match(/^(\d{1,3})\s+([a-z0-9]+)\s+(.*)$/i)
  if (!m || Number(m[1]) > 255) return null
  return { flags: Number(m[1]), tag: m[2].toLowerCase(), value: m[3].replace(/^"(.*)"$/s, '$1').replace(/\\(.)/g, '$1') }
}

const KNOWN_CAA = new Set(['issue', 'issuewild', 'iodef', 'issuemail', 'issuevmc', 'contactemail', 'contactphone'])

/** CAA applies from the closest name upwards (RFC 8659 section 3): check the name, then each parent up to the zone. */
export async function checkCaa(q: Q, name: string, zone: string): Promise<{ findings: Finding[]; records: CaaRecord[]; at: string | null }> {
  const chain: string[] = []
  for (let n = name; n.endsWith(zone) && chain.length < 6; n = n.slice(n.indexOf('.') + 1)) {
    chain.push(n)
    if (n === zone || !n.includes('.')) break
  }
  for (const at of chain) {
    const r = await q(at, 'CAA')
    if (!r.ok) return { findings: [{ cat: 'caa', level: 'warn', title: 'Couldn’t look up CAA records', detail: r.message }], records: [], at: null }
    const recs = ofType(r, 'CAA').map((a) => parseCaa(a.data)).filter((x): x is CaaRecord => Boolean(x))
    if (!recs.length) continue
    const f: Finding[] = []
    const issuers = recs.filter((x) => x.tag === 'issue').map((x) => x.value.split(';')[0].trim())
    const none = issuers.length > 0 && issuers.every((x) => x === '')
    f.push({ cat: 'caa', level: 'ok', title: none ? 'CAA forbids every CA from issuing certificates' : issuers.length ? `CAA allows: ${[...new Set(issuers)].join(', ')}` : 'CAA records published', detail: at !== name ? `Inherited from ${at}.` : undefined })
    if (!issuers.length && recs.some((x) => x.tag === 'issuewild')) f.push({ cat: 'caa', level: 'info', title: 'Only issuewild is set', detail: 'Without an issue property, any CA may issue ordinary (non-wildcard) certificates.' })
    for (const x of recs) {
      if (x.flags & 128 && !KNOWN_CAA.has(x.tag)) f.push({ cat: 'caa', level: 'fail', title: `Critical CAA property “${x.tag}” isn’t one CAs understand`, detail: 'A CA must refuse to issue when it sees a critical property it doesn’t recognise (RFC 8659 section 4.5), so no certificate can be issued.' })
    }
    if (!recs.some((x) => x.tag === 'iodef')) f.push({ cat: 'caa', level: 'info', title: 'No iodef contact', detail: 'Optional: an iodef property gives CAs an address to report refused certificate requests to.' })
    return { findings: f, records: recs, at }
  }
  return {
    findings: [{ cat: 'caa', level: 'warn', title: 'No CAA record', detail: 'Any public certificate authority may issue certificates for this domain. The NCSC recommends a CAA record on all your domains.', fix: 'Publish a CAA record naming only the CAs you use.', record: { host: zone, type: 'CAA', value: '0 issue "letsencrypt.org"' } }],
    records: [],
    at: null,
  }
}

// ---------- dangling CNAMEs on common host names ----------

export const COMMON_HOSTS = ['www', 'mail', 'webmail', 'autodiscover', 'remote', 'vpn', 'portal', 'blog', 'shop', 'status', 'cdn', 'dev']

export async function checkDangling(q: Q, domain: string): Promise<{ findings: Finding[]; aliases: { host: string; target: string; dangling: boolean }[] }> {
  const res = await Promise.all(COMMON_HOSTS.map(async (h) => ({ host: `${h}.${domain}`, r: await q(`${h}.${domain}`, 'A') })))
  const aliases: { host: string; target: string; dangling: boolean }[] = []
  for (const { host, r } of res) {
    if (!r.ok) continue
    const cnames = ofType(r, 'CNAME')
    if (!cnames.length) continue
    const target = unDot(cnames[cnames.length - 1].data)
    // Only NXDOMAIN at the end of the chain counts: a target with no A record may still have AAAA or be fine.
    aliases.push({ host, target, dangling: r.rcode === 3 })
  }
  const dangling = aliases.filter((a) => a.dangling)
  const f: Finding[] = dangling.map((a) => ({ cat: 'dangling', level: 'warn', title: `${a.host} points at ${a.target}, which doesn’t exist`, detail: 'A dangling alias can let someone else claim the target (for example a deleted cloud app name) and serve content on your host name. This is called subdomain takeover.', fix: `If ${a.host} is no longer used, delete the CNAME. If it is, recreate the target resource.` }))
  if (!dangling.length) f.push({ cat: 'dangling', level: 'ok', title: aliases.length ? `${aliases.length} alias${aliases.length === 1 ? '' : 'es'} checked, all resolve` : 'No aliases on the common host names checked', detail: `Checked ${COMMON_HOSTS.length} common names (${COMMON_HOSTS.join(', ')}). Only these are checked; other host names in your zone aren’t visible from outside.` })
  return { findings: f, aliases }
}

// ---------- IPv6 ----------

export type Addrs = { host: string; v4: string[]; v6: string[] }

export async function addresses(q: Q, host: string): Promise<Addrs> {
  const [a, aaaa] = await Promise.all([q(host, 'A'), q(host, 'AAAA')])
  return { host, v4: ofType(a, 'A').map((x) => x.data.trim()), v6: ofType(aaaa, 'AAAA').map((x) => x.data.trim()) }
}

export function ipv6Findings(web: Addrs[], mail: Addrs[]): Finding[] {
  const f: Finding[] = []
  const webAny = web.filter((w) => w.v4.length || w.v6.length)
  const web6 = webAny.filter((w) => w.v6.length)
  const mail6 = mail.filter((m) => m.v6.length)
  if (webAny.length) {
    if (web6.length) f.push({ cat: 'ipv6', level: 'ok', title: `Website has IPv6: ${web6.map((w) => w.host).join(', ')}` })
    else f.push({ cat: 'ipv6', level: 'warn', title: 'Website has no IPv6 address (no AAAA record)', detail: 'People on IPv6-only networks, common on mobile, reach it only through translation. This is a signal from DNS, not a test that the site answers over IPv6.', fix: 'Ask your hosting provider or CDN whether IPv6 can be turned on, then publish the AAAA record.' })
  }
  if (mail.length) {
    if (mail6.length === mail.length) f.push({ cat: 'ipv6', level: 'ok', title: 'All mail servers have IPv6' })
    else if (mail6.length) f.push({ cat: 'ipv6', level: 'info', title: `${mail6.length} of ${mail.length} mail servers have IPv6` })
    else f.push({ cat: 'ipv6', level: 'warn', title: 'No mail server has an IPv6 address', detail: 'Senders on IPv6-only networks can’t deliver directly. Most hosted mail services handle this for you if they support it.' })
  }
  return f
}

// ---------- RPKI (RIPEstat) ----------

export const RIPESTAT = 'https://stat.ripe.net/data'
export const ripestatUi = (ip: string) => `https://stat.ripe.net/${encodeURIComponent(ip)}`
export type RpkiStatus = 'valid' | 'invalid_asn' | 'invalid_length' | 'unknown' | 'unrouted' | 'error'
export type RpkiRow = { ip: string; role: string; prefix?: string; asn?: number; status: RpkiStatus }
export type Fetcher = (url: string, init: RequestInit) => Promise<Response>

async function ripeJson(url: string, fetcher: Fetcher): Promise<Record<string, unknown> | null> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 8000)
  try {
    const res = await fetcher(url, { signal: ctrl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
    if (!res.ok) return null
    const text = await res.text()
    if (text.length > 256 * 1024) return null
    const j = JSON.parse(text) as { status?: string; data?: Record<string, unknown> }
    return j?.status === 'ok' && j.data && typeof j.data === 'object' ? j.data : null
  } catch {
    return null
  } finally {
    clearTimeout(t)
  }
}

/** Look up each public IP's announced prefix and origin AS, then whether the route is RPKI-valid. At most 6 IPs. */
export async function checkRpki(ips: { ip: string; role: string }[], fetcher: Fetcher = (u, i) => fetch(u, i), sample = false): Promise<{ rows: RpkiRow[]; reachable: boolean }> {
  // The offline sample uses documentation ranges (192.0.2.0/24 and friends); real checks send public IPs only.
  const list = ips.filter((x) => { const p = parseIp(x.ip); return p && (ipScope(p) === 'public' || (sample && ipScope(p) === 'documentation')) }).slice(0, 6)
  const rows: RpkiRow[] = []
  let anyAnswer = false
  for (let i = 0; i < list.length; i += 3) {
    rows.push(...(await Promise.all(list.slice(i, i + 3).map(async ({ ip, role }): Promise<RpkiRow> => {
      const info = await ripeJson(`${RIPESTAT}/network-info/data.json?resource=${encodeURIComponent(ip)}&sourceapp=techieshelp`, fetcher)
      if (!info) return { ip, role, status: 'error' }
      anyAnswer = true
      const prefix = typeof info.prefix === 'string' ? info.prefix : ''
      const asns = Array.isArray(info.asns) ? info.asns.map(Number).filter(Number.isFinite) : []
      if (!prefix || !asns.length) return { ip, role, status: 'unrouted' }
      const v = await ripeJson(`${RIPESTAT}/rpki-validation/data.json?resource=AS${asns[0]}&prefix=${encodeURIComponent(prefix)}&sourceapp=techieshelp`, fetcher)
      const s = typeof v?.status === 'string' ? v.status.toLowerCase() : ''
      const status: RpkiStatus = s === 'valid' || s === 'invalid_asn' || s === 'invalid_length' || s === 'unknown' ? s : 'error'
      return { ip, role, prefix, asn: asns[0], status }
    }))))
  }
  return { rows, reachable: anyAnswer }
}

export const RPKI_LABEL: Record<RpkiStatus, string> = {
  valid: 'Valid: a signed ROA matches this route',
  invalid_asn: 'Invalid: a ROA exists, but for a different AS',
  invalid_length: 'Invalid: the route is more specific than the ROA allows',
  unknown: 'Not found: no ROA covers this route',
  unrouted: 'Not routed (no announced prefix)',
  error: 'Couldn’t check',
}

export function rpkiFindings(rows: RpkiRow[]): Finding[] {
  const checked = rows.filter((r) => r.status !== 'error' && r.status !== 'unrouted')
  if (!checked.length) return []
  const bad = checked.filter((r) => r.status === 'invalid_asn' || r.status === 'invalid_length')
  const unknown = checked.filter((r) => r.status === 'unknown')
  const f: Finding[] = []
  for (const r of bad) f.push({ cat: 'rpki', level: 'fail', title: `${r.ip} (${r.role}): route ${r.prefix} from AS${r.asn} is RPKI-invalid`, detail: 'Networks that validate RPKI drop invalid routes, so some people can’t reach this server at all.', fix: 'Ask the network that hosts this IP to fix its ROA, or its announcement.' })
  if (unknown.length) f.push({ cat: 'rpki', level: 'warn', title: `${unknown.length} of ${checked.length} route${checked.length === 1 ? ' isn’t' : 's aren’t'} covered by a ROA`, detail: `${unknown.map((r) => `${r.ip} (${r.role}, ${r.prefix})`).join('; ')}. Without a ROA, a mistaken or malicious announcement of the prefix can’t be filtered. ROAs are created by whoever holds the IP range, usually your hosting provider.` })
  if (!bad.length && !unknown.length) f.push({ cat: 'rpki', level: 'ok', title: `All ${checked.length} route${checked.length === 1 ? ' is' : 's are'} RPKI-valid` })
  return f
}

// ---------- security.txt (RFC 9116) ----------

export const MAX_SECURITY_TXT = 32 * 1024
export type SecurityTxt = { contacts: string[]; expires: string[]; canonical: string[]; policy: string[]; signed: boolean; fields: number }

export function parseSecurityTxt(text: string): SecurityTxt {
  const out: SecurityTxt = { contacts: [], expires: [], canonical: [], policy: [], signed: /-----BEGIN PGP SIGNED MESSAGE-----/.test(text), fields: 0 }
  for (const raw of text.slice(0, MAX_SECURITY_TXT).split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#') || line.startsWith('-----') || /^Hash:/i.test(line)) continue
    const m = line.match(/^([A-Za-z-]+):\s*(.+)$/)
    if (!m) continue
    out.fields++
    const k = m[1].toLowerCase()
    if (k === 'contact') out.contacts.push(m[2])
    else if (k === 'expires') out.expires.push(m[2])
    else if (k === 'canonical') out.canonical.push(m[2])
    else if (k === 'policy') out.policy.push(m[2])
  }
  return out
}

export function securityTxtFindings(s: SecurityTxt, domain: string, now = new Date()): Finding[] {
  const f: Finding[] = []
  const url = `https://${domain}/.well-known/security.txt`
  if (!s.fields) return [{ cat: 'securitytxt', level: 'fail', title: 'That doesn’t look like a security.txt file', detail: 'No “Field: value” lines were found.' }]
  if (!s.contacts.length) f.push({ cat: 'securitytxt', level: 'fail', title: 'No Contact field', detail: 'RFC 9116 requires at least one Contact (an email address, phone number or web page).' })
  else f.push({ cat: 'securitytxt', level: 'ok', title: `Contact: ${s.contacts.slice(0, 3).join(', ')}` })
  if (s.expires.length !== 1) f.push({ cat: 'securitytxt', level: 'fail', title: s.expires.length ? 'More than one Expires field' : 'No Expires field', detail: 'RFC 9116 requires exactly one Expires field, so a forgotten file eventually stops being trusted.' })
  else {
    const t = Date.parse(s.expires[0])
    if (!Number.isFinite(t)) f.push({ cat: 'securitytxt', level: 'fail', title: `Expires isn’t a valid date (${s.expires[0].slice(0, 40)})`, detail: 'Use the ISO 8601 format, such as 2027-12-31T23:59:59Z.' })
    else if (t < now.getTime()) f.push({ cat: 'securitytxt', level: 'fail', title: `Expired on ${new Date(t).toISOString().slice(0, 10)}`, detail: 'Researchers should treat an expired file as out of date.', fix: 'Review the contacts and publish a new Expires date.' })
    else if (t - now.getTime() > 366 * 86400_000) f.push({ cat: 'securitytxt', level: 'warn', title: 'Expires is more than a year away', detail: 'RFC 9116 recommends less than a year, so the file is reviewed regularly.' })
    else f.push({ cat: 'securitytxt', level: 'ok', title: `Expires ${new Date(t).toISOString().slice(0, 10)}` })
  }
  if (s.canonical.length && !s.canonical.some((c) => c.toLowerCase() === url)) f.push({ cat: 'securitytxt', level: 'info', title: 'Canonical doesn’t list this location', detail: `The file names ${s.canonical[0]} as its canonical URL. That’s fine if this file is a copy.` })
  if (!s.policy.length) f.push({ cat: 'securitytxt', level: 'info', title: 'No Policy link', detail: 'Optional: link to your vulnerability disclosure policy, so researchers know what you expect.' })
  return f
}

export type SecurityTxtFetch = { state: 'found'; text: string } | { state: 'missing' } | { state: 'unreachable' }

/** Try the file from the browser. Most sites don't allow it (no CORS headers): that's "unreachable", not "missing". */
export async function fetchSecurityTxt(domain: string, fetcher: Fetcher = (u, i) => fetch(u, i)): Promise<SecurityTxtFetch> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 6000)
  try {
    const res = await fetcher(`https://${domain}/.well-known/security.txt`, { signal: ctrl.signal, credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'follow' })
    if (res.status === 404 || res.status === 410) return { state: 'missing' }
    if (!res.ok) return { state: 'unreachable' }
    const text = (await res.text()).slice(0, MAX_SECURITY_TXT)
    if (/<html|<!doctype/i.test(text.slice(0, 500))) return { state: 'missing' }
    return { state: 'found', text }
  } catch {
    return { state: 'unreachable' }
  } finally {
    clearTimeout(t)
  }
}

// ---------- grading ----------

export type GradeLetter = 'A' | 'B' | 'C' | 'D' | 'F'
export type CatScore = { cat: Cat; score: number | null; worst: Level | null }
export type Grade = { letter: GradeLetter; score: number; cats: CatScore[]; caps: string[] }

const RANK: Record<Level, number> = { fail: 0, warn: 1, info: 2, ok: 3 }
const BANDS: [number, GradeLetter][] = [[90, 'A'], [80, 'B'], [70, 'C'], [60, 'D'], [0, 'F']]
const ORDER: GradeLetter[] = ['A', 'B', 'C', 'D', 'F']
const capAt = (l: GradeLetter, max: GradeLetter) => (ORDER.indexOf(l) < ORDER.indexOf(max) ? max : l)

/**
 * Each graded category scores 1 (no problems), 0.5 (a warning) or 0 (a failure), times its weight.
 * Categories that couldn't be checked, or don't apply (DKIM and MTA-STS for a domain that never receives
 * mail), are left out of the total. Then two caps: DMARC must be enforcing for an A, and a domain with no
 * SPF or no DMARC record can't score better than D.
 */
export function grade(findings: Finding[], skip: Set<Cat>, ctx: { exists: boolean; dmarcPolicy: string | null; hasSpf: boolean }): Grade {
  const cats: CatScore[] = CAT_ORDER.map((cat) => {
    if (skip.has(cat) || CATEGORIES[cat].weight === 0) return { cat, score: null, worst: null }
    const fs = findings.filter((f) => f.cat === cat)
    const worst = fs.length ? fs.reduce<Level>((w, f) => (RANK[f.level] < RANK[w] ? f.level : w), 'ok') : null
    return { cat, score: worst === 'fail' ? 0 : worst === 'warn' ? 0.5 : 1, worst }
  })
  const graded = cats.filter((c) => c.score !== null)
  const total = graded.reduce((s, c) => s + CATEGORIES[c.cat].weight, 0)
  const got = graded.reduce((s, c) => s + CATEGORIES[c.cat].weight * (c.score ?? 0), 0)
  const score = total ? Math.round((got / total) * 100) : 0
  let letter = BANDS.find(([min]) => score >= min)![1]
  const caps: string[] = []
  if (!ctx.exists) return { letter: 'F', score: 0, cats, caps: ['The domain doesn’t exist in DNS.'] }
  if (!ctx.hasSpf || !ctx.dmarcPolicy) {
    if (ORDER.indexOf(letter) < ORDER.indexOf('D')) caps.push(`Capped at D: there’s no ${!ctx.hasSpf && !ctx.dmarcPolicy ? 'SPF or DMARC' : !ctx.hasSpf ? 'SPF' : 'DMARC'} record, so anyone can send mail as this domain.`)
    letter = capAt(letter, 'D')
  } else if (!['quarantine', 'reject'].includes(ctx.dmarcPolicy)) {
    if (letter === 'A') caps.push('Capped at B: DMARC is at p=none, so spoofed mail is still delivered.')
    letter = capAt(letter, 'B')
  }
  return { letter, score, cats, caps }
}

// ---------- the whole check ----------

export type Report = {
  domain: string
  zone: string
  checkedAt: string
  exists: boolean
  mail: MailReport | null
  ns: { host: string; ips: string[] }[]
  soa: Soa | null
  caa: CaaRecord[]
  caaAt: string | null
  aliases: { host: string; target: string; dangling: boolean }[]
  web: Addrs[]
  mailHosts: Addrs[]
  rpki: RpkiRow[] | null
  rpkiReachable: boolean
  securityTxt: SecurityTxtFetch | null
  findings: Finding[]
  /** Public answers for the "What you see" comparison. */
  pub: Record<string, DohOk>
  grade: Grade
}

export type Options = { rpki: boolean; securityTxt: boolean; fetcher?: Fetcher; now?: Date; onStep?: (s: string) => void; sample?: boolean }

export async function runCheck(q: Q, domain: string, o: Options): Promise<Report> {
  const now = o.now ?? new Date()
  const step = o.onStep ?? (() => {})
  step('Zone and name servers')
  const soaR = await q(domain, 'SOA')
  const zone = soaR.ok && soaR.rcode === 0 ? zoneOf(domain, soaR) : domain
  const nsRes = await checkNameServers(q, zone)
  const base: Omit<Report, 'grade'> = { domain, zone, checkedAt: now.toISOString(), exists: nsRes.exists, mail: null, ns: nsRes.ns, soa: nsRes.soa, caa: [], caaAt: null, aliases: [], web: [], mailHosts: [], rpki: null, rpkiReachable: false, securityTxt: null, findings: [...nsRes.findings], pub: {} }
  if (!nsRes.exists) return { ...base, grade: grade(base.findings, new Set(), { exists: false, dmarcPolicy: null, hasSpf: false }) }

  step('DNSSEC')
  const dnssec = await checkDnssec(q, zone)
  step('Mail: MX, SPF, DMARC, DKIM, MTA-STS')
  const mail = await checkDomain(mailResolver(q), domain, [], undefined)
  step('CAA and common host names')
  const [caa, dangling] = await Promise.all([checkCaa(q, domain, zone), checkDangling(q, domain)])
  step('IPv6')
  const web = await Promise.all([domain, `www.${domain}`].map((h) => addresses(q, h)))
  const mailHosts = mail.nullMx ? [] : await Promise.all(mail.mx.slice(0, 4).map((m) => addresses(q, m.host)))
  const findings: Finding[] = [...nsRes.findings, ...dnssec, ...fromMail(mail), ...caa.findings, ...dangling.findings, ...ipv6Findings(web, mailHosts)]

  let rpki: RpkiRow[] | null = null
  let rpkiReachable = false
  if (o.rpki) {
    step('RPKI (RIPEstat)')
    const ips = [
      ...web.flatMap((w) => [...w.v4.slice(0, 1), ...w.v6.slice(0, 1)].map((ip) => ({ ip, role: w.host === domain ? 'website' : w.host }))),
      ...mailHosts.flatMap((m) => m.v4.slice(0, 1).map((ip) => ({ ip, role: `mail ${m.host}` }))),
    ]
    const seen = new Set<string>()
    const r = await checkRpki(ips.filter((x) => !seen.has(x.ip) && seen.add(x.ip)), o.fetcher, o.sample)
    rpki = r.rows
    rpkiReachable = r.reachable
    findings.push(...rpkiFindings(r.rows))
  }
  let securityTxt: SecurityTxtFetch | null = null
  if (o.securityTxt) {
    step('security.txt')
    securityTxt = await fetchSecurityTxt(domain, o.fetcher)
    if (securityTxt.state === 'found') findings.push(...securityTxtFindings(parseSecurityTxt(securityTxt.text), domain, now))
    else if (securityTxt.state === 'missing') findings.push({ cat: 'securitytxt', level: 'warn', title: 'No security.txt file', detail: `Nothing at https://${domain}/.well-known/security.txt, so researchers have no published way to report a problem to you. The NCSC recommends publishing one.`, fix: 'Publish a file with at least Contact and Expires (RFC 9116).', record: { host: `https://${domain}/.well-known/security.txt`, type: 'file', value: `Contact: mailto:security@${domain}\nExpires: ${new Date(now.getTime() + 300 * 86400_000).toISOString().slice(0, 10)}T00:00:00Z` } })
  }

  const pubTypes: [string, string][] = [[domain, 'MX'], [domain, 'TXT'], [`_dmarc.${domain}`, 'TXT'], [zone, 'NS']]
  const pub: Record<string, DohOk> = {}
  for (const [n, t] of pubTypes) {
    const r = await q(n, t)
    if (r.ok) pub[`${t} ${n}`] = r
  }

  const skip = new Set<Cat>()
  if (mail.nullMx || !mail.mx.length) skip.add('transport')
  if (mail.nullMx) skip.add('dkim')
  if (!rpki || !rpki.some((r) => r.status !== 'error' && r.status !== 'unrouted')) skip.add('rpki')
  if (!securityTxt || securityTxt.state === 'unreachable') skip.add('securitytxt')
  if (!web.some((w) => w.v4.length || w.v6.length) && !mailHosts.length) skip.add('ipv6')
  const policy = mail.dmarc ? ((mail.dmarc.inherited && mail.dmarc.tags.sp ? mail.dmarc.tags.sp : mail.dmarc.tags.p) ?? '').toLowerCase() || null : null
  const g = grade(findings, skip, { exists: true, dmarcPolicy: policy, hasSpf: Boolean(mail.spf?.records.length) })
  return { ...base, mail, caa: caa.records, caaAt: caa.at, aliases: dangling.aliases, web, mailHosts, rpki, rpkiReachable, securityTxt, findings, pub, grade: g }
}

/** Re-grade after the visitor pastes a security.txt the browser couldn't fetch. */
export function withSecurityTxt(r: Report, text: string, now = new Date()): Report {
  const findings = [...r.findings.filter((f) => f.cat !== 'securitytxt'), ...securityTxtFindings(parseSecurityTxt(text), r.domain, now)]
  const skip = new Set<Cat>(r.grade.cats.filter((c) => c.score === null && c.cat !== 'securitytxt').map((c) => c.cat))
  const policy = r.mail?.dmarc ? ((r.mail.dmarc.inherited && r.mail.dmarc.tags.sp ? r.mail.dmarc.tags.sp : r.mail.dmarc.tags.p) ?? '').toLowerCase() || null : null
  return { ...r, findings, grade: grade(findings, skip, { exists: r.exists, dmarcPolicy: policy, hasSpf: Boolean(r.mail?.spf?.records.length) }) }
}

// ---------- UK NCSC guidance view ----------

const NCSC_EMAIL = 'https://www.ncsc.gov.uk/collection/email-security-and-anti-spoofing'
const NCSC_DOMAINS = 'https://www.ncsc.gov.uk/guidance/managing-public-domain-names'
export type NcscRef = { title: string; url: string }
/** Each check mapped to public NCSC guidance, in our own words. "Aligned with", never "certified by". */
export const NCSC: Record<Cat, { refs: NcscRef[]; note: string }> = {
  dmarc: { refs: [{ title: 'Implement a DMARC policy of “none”', url: `${NCSC_EMAIL}/implement-a-dmarc-policy-of-none` }, { title: 'Reject spoof emails', url: `${NCSC_EMAIL}/reject-spoof-emails` }], note: 'The NCSC’s plan starts at p=none with reporting, then moves to quarantine and finally reject on every domain.' },
  spf: { refs: [{ title: 'Create and iterate an SPF record', url: `${NCSC_EMAIL}/create-and-iterate-an-spf-record` }], note: 'One SPF record listing every service that sends as you, kept up to date as senders change.' },
  dkim: { refs: [{ title: 'Create and manage a DKIM record', url: `${NCSC_EMAIL}/configure-anti-spoofing-controls-/create-and-manage-a-dkim-record` }], note: 'Sign mail from every sending service with your own domain’s keys.' },
  mx: { refs: [{ title: 'Email security and anti-spoofing', url: NCSC_EMAIL }], note: 'The NCSC guidance assumes working MX records; the MX check here is a basic delivery check rather than a specific NCSC recommendation.' },
  transport: { refs: [{ title: 'Protect email in transit', url: `${NCSC_EMAIL}/protect-email-in-transit` }, { title: 'Using MTA-STS to protect the privacy of your emails', url: `${NCSC_EMAIL}/using-mta-sts-to-protect-the-privacy-of-your-emails` }], note: 'Send and receive mail over TLS, and publish MTA-STS so senders must use it.' },
  ns: { refs: [{ title: 'Managing public domain names: securing access and choosing DNS hosting', url: `${NCSC_DOMAINS}#section_2` }], note: 'Choose DNS hosting that gives resilience against outages and denial of service.' },
  dnssec: { refs: [{ title: 'Managing public domain names: DNSSEC', url: `${NCSC_DOMAINS}#section_6` }], note: 'DNSSEC protects the integrity of your DNS answers; the guidance covers what to consider before turning it on.' },
  caa: { refs: [{ title: 'Provisioning and managing certificates in the Web PKI (1.5 Use CAA DNS records)', url: 'https://www.ncsc.gov.uk/guidance/provisioning-and-managing-certificates-in-the-web-pki' }], note: 'The NCSC recommends a CAA record on all your domains, naming only the CAs you use.' },
  dangling: { refs: [{ title: 'Managing public domain names: managing DNS records', url: `${NCSC_DOMAINS}#section_4` }], note: 'Remove CNAMEs and delegations once the service they point at is no longer used.' },
  securitytxt: { refs: [{ title: 'Vulnerability Disclosure Toolkit', url: 'https://www.ncsc.gov.uk/blog-post/helping-to-manage-vulnerability-disclosure' }, { title: 'Vulnerability Disclosure Toolkit (PDF)', url: 'https://www.ncsc.gov.uk/files/NCSC-Vulnerability-disclosure-Toolkit-v2.pdf' }], note: 'Publish a way for people to report vulnerabilities, with security.txt as one of the toolkit’s three parts.' },
  ipv6: { refs: [], note: 'No NCSC page covers this. It’s included as a readiness signal.' },
  rpki: { refs: [], note: 'No NCSC page covers this. RPKI origin validation is defined in RFC 6811; route origins are signed by whoever holds the IP range.' },
  bimi: { refs: [], note: 'Not covered by the NCSC guidance, and not graded here.' },
}
export const NCSC_CATS: Cat[] = ['dmarc', 'spf', 'dkim', 'transport', 'caa', 'dnssec', 'ns', 'dangling', 'securitytxt', 'mx', 'ipv6', 'rpki']

// ---------- badge ----------

export const SITE = 'https://techieshelp.com'
export const checkUrl = (domain: string) => `${SITE}/apps/domain-health-check?d=${encodeURIComponent(domain)}`
export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const GRADE_COLOUR: Record<GradeLetter, string> = { A: '#1f7a3a', B: '#4d7c0f', C: '#a16207', D: '#c2410c', F: '#b91c1c' }

/** A self-contained SVG badge: "Domain health | A · checked 11 Dec 2026 · techieshelp.com". Self-reported; the link re-runs the check. */
export function badgeSvg(letter: GradeLetter, checkedAt: string): string {
  const left = 'Domain health'
  const right = `${letter} · checked ${fmtDate(checkedAt)} · techieshelp.com`
  const w = (s: string) => Math.round(s.length * 6.4 + 14)
  const lw = w(left)
  const rw = w(right)
  const label = `${left}: ${right}`
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${lw + rw}" height="20" role="img" aria-label="${esc(label)}">`,
    `<title>${esc(label)}</title>`,
    `<rect width="${lw}" height="20" rx="3" fill="#3f4652"/>`,
    `<rect x="${lw}" width="${rw}" height="20" rx="3" fill="${GRADE_COLOUR[letter]}"/>`,
    `<rect x="${lw}" width="4" height="20" fill="${GRADE_COLOUR[letter]}"/>`,
    `<g fill="#fff" font-family="Verdana,DejaVu Sans,sans-serif" font-size="11">`,
    `<text x="7" y="14">${esc(left)}</text>`,
    `<text x="${lw + 7}" y="14">${esc(right)}</text>`,
    `</g></svg>`,
  ].join('')
}

export function badgeSnippets(domain: string, letter: GradeLetter, checkedAt: string, file = 'domain-health.svg') {
  const alt = `Domain health: ${letter}, checked ${fmtDate(checkedAt)}`
  const url = checkUrl(domain)
  return {
    html: `<a href="${esc(url)}"><img src="${esc(file)}" alt="${esc(alt)}" height="20"></a>`,
    markdown: `[![${alt}](${file})](${url})`,
  }
}

// ---------- "What you see": one combined script ----------

export const MARK = '### TH'
export type Section = { type: string; name: string }
export const combinedSections = (domain: string, zone: string): Section[] => [{ type: 'MX', name: domain }, { type: 'TXT', name: domain }, { type: 'TXT', name: `_dmarc.${domain}` }, { type: 'NS', name: zone }]

/** One script per OS, with a marker line before each command so the pasted output can be split back up. */
export function combinedScript(os: Os, domain: string, zone: string, server?: string): string {
  return combinedSections(domain, zone)
    .map((s) => {
      const marker = `${MARK} ${s.type} ${s.name}`
      const cmd = localCommand(os, s.name, s.type, server)
      if (os === 'powershell') return `Write-Output '${marker}'; ${cmd}`
      if (os === 'cmd') return `echo ${marker}\n${cmd}`
      return `echo '${marker}'; ${cmd}`
    })
    .join('\n')
}

/** Split pasted output on the marker lines. Text before the first marker is ignored. */
export function splitCombined(text: string): { section: Section; body: string }[] {
  const out: { section: Section; body: string }[] = []
  const re = /^\s*### TH ([A-Z]+) (\S+)\s*$/gm
  const marks = [...text.matchAll(re)]
  marks.forEach((m, i) => {
    const end = i + 1 < marks.length ? marks[i + 1].index! : text.length
    out.push({ section: { type: m[1], name: m[2].toLowerCase() }, body: text.slice(m.index! + m[0].length, end) })
  })
  return out
}

// ---------- Markdown report ----------

const ICON: Record<Level, string> = { fail: '✗', warn: '⚠', ok: '✓', info: 'ⓘ' }
export function reportMarkdown(r: Report): string {
  const lines = [`# Domain health: ${r.domain}`, '', `Grade **${r.grade.letter}** (${r.grade.score}/100), checked ${fmtDate(r.checkedAt)} from public DNS.`, ...r.grade.caps.map((c) => `- ${c}`), '']
  for (const cat of CAT_ORDER) {
    const fs = r.findings.filter((f) => f.cat === cat)
    if (!fs.length) continue
    lines.push(`## ${CATEGORIES[cat].label}`, '')
    for (const f of fs) {
      lines.push(`- ${ICON[f.level]} ${f.title}`)
      if (f.fix) lines.push(`  - Fix: ${f.fix}`)
      if (f.record) lines.push(`  - Record: \`${f.record.host} ${f.record.type} ${f.record.value.replace(/\n/g, ' / ')}\``)
    }
    lines.push('')
  }
  lines.push(`Re-run the check: ${checkUrl(r.domain)}`)
  return lines.join('\n')
}

export { orgDomain, txtValue }

// ---------- offline sample (Load sample: no network) ----------

/** An in-memory DNS: "TYPE name" → data, or [type, data] for chained answers. Names listed anywhere exist. */
export function memoryQ(zone: Record<string, (string | [string, string])[]>, ad: string[] = []): Q {
  const names = new Set(Object.keys(zone).map((k) => k.split(' ')[1]))
  return async (name, type) => {
    const key = `${type} ${name}`
    const answers = (zone[key] ?? []).map((d) => (Array.isArray(d) ? { name, type: d[0], ttl: 300, data: d[1] } : { name, type, ttl: 300, data: d }))
    const exists = names.has(name) || [...names].some((n) => n.endsWith(`.${name}`))
    return { ok: true, provider: 'cloudflare', name, type, rcode: exists ? 0 : 3, flags: { tc: false, rd: true, ra: true, ad: ad.includes(key), cd: false }, answers, authority: [], ms: 0 }
  }
}

export const SAMPLE_DOMAIN = 'contoso.example'
/** A typical half-finished setup: Microsoft 365 mail, DMARC still at p=none, no CAA or MTA-STS, unsigned, one dangling alias. */
export const SAMPLE_ZONE: Record<string, (string | [string, string])[]> = {
  'SOA contoso.example': ['ns1.dnshost.example. hostmaster.contoso.example. 2026121101 3600 900 1209600 3600'],
  'NS contoso.example': ['ns1.dnshost.example.', 'ns2.dnshost.example.'],
  'A ns1.dnshost.example': ['192.0.2.53'],
  'A ns2.dnshost.example': ['198.51.100.53'],
  'MX contoso.example': ['0 contoso-example.mail.protection.outlook.com.'],
  'A contoso-example.mail.protection.outlook.com': ['203.0.113.25'],
  'TXT contoso.example': ['"v=spf1 include:spf.protection.outlook.com -all"', '"MS=ms00000000"'],
  'TXT spf.protection.outlook.com': ['"v=spf1 ip4:203.0.113.0/24 -all"'],
  'TXT _dmarc.contoso.example': ['"v=DMARC1; p=none; rua=mailto:dmarc@contoso.example"'],
  'TXT selector1._domainkey.contoso.example': [['CNAME', 'selector1-contoso-example._domainkey.contoso.onmicrosoft.com.'], ['TXT', `"v=DKIM1; k=rsa; p=${'M'.repeat(392)}"`]],
  'TXT selector2._domainkey.contoso.example': [['CNAME', 'selector2-contoso-example._domainkey.contoso.onmicrosoft.com.'], ['TXT', `"v=DKIM1; k=rsa; p=${'M'.repeat(392)}"`]],
  'A contoso.example': ['192.0.2.10'],
  'A www.contoso.example': [['CNAME', 'contoso.example.'], ['A', '192.0.2.10']],
  'A autodiscover.contoso.example': [['CNAME', 'autodiscover.outlook.com.'], ['A', '203.0.113.40']],
  'A blog.contoso.example': [['CNAME', 'contoso-blog.azurewebsites.example.']],
}
/** Sample-only: these lookups return NXDOMAIN (the dangling alias). */
export const SAMPLE_NX = ['A blog.contoso.example']
export function sampleQ(): Q {
  const base = memoryQ(SAMPLE_ZONE)
  return async (name, type, o) => {
    const r = await base(name, type, o)
    return r.ok && SAMPLE_NX.includes(`${type} ${name}`) ? { ...r, rcode: 3 } : r
  }
}
/** RIPEstat stand-in for the sample: the website's route has no ROA, the mail route is valid. */
export const sampleFetcher: Fetcher = async (url) => {
  if (url.includes('security.txt')) throw new TypeError('sample: blocked by CORS')
  const ip = decodeURIComponent(url.match(/resource=([^&]+)/)?.[1] ?? '')
  const body = url.includes('network-info')
    ? { status: 'ok', data: { asns: [ip.startsWith('203.') ? '64501' : '64500'], prefix: ip.startsWith('203.') ? '203.0.113.0/24' : '192.0.2.0/24' } }
    : { status: 'ok', data: { status: url.includes('AS64501') ? 'valid' : 'unknown' } }
  return new Response(JSON.stringify(body), { status: 200 })
}
