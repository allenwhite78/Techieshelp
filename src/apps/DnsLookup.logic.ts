/**
 * DNS Lookup: plain-English explanations of DNS records (build-handoff-network-tools.md A.1 no. 1).
 * Lookups use the shared browser DoH client in ./kit/doh.ts (Cloudflare or Google; see that file's header
 * for endpoints, CORS and terms). Nothing here touches the network.
 */
import { fmtTtl, ipScope, parseIp, txtValue, type DohOk, type Rr } from './kit/doh'

export const COMMON = ['A', 'AAAA', 'CNAME', 'MX', 'NS', 'TXT', 'CAA', 'SOA'] as const

export const TYPE_HELP: Record<string, string> = {
  A: 'IPv4 address',
  AAAA: 'IPv6 address',
  CNAME: 'Alias to another name',
  MX: 'Mail servers',
  NS: 'Nameservers for the zone',
  SOA: 'Zone settings',
  TXT: 'Text: SPF, DMARC, verification',
  CAA: 'Which CAs may issue certificates',
  SRV: 'Service location',
  PTR: 'Reverse DNS',
  DS: 'DNSSEC link from the parent zone',
  DNSKEY: 'DNSSEC public keys',
  HTTPS: 'HTTPS connection hints',
  SVCB: 'Service binding',
}

export const DNSSEC_ALGS: Record<number, { name: string; ok: boolean }> = {
  1: { name: 'RSA/MD5', ok: false },
  3: { name: 'DSA/SHA-1', ok: false },
  5: { name: 'RSA/SHA-1', ok: false },
  6: { name: 'DSA-NSEC3-SHA1', ok: false },
  7: { name: 'RSASHA1-NSEC3-SHA1', ok: false },
  8: { name: 'RSA/SHA-256', ok: true },
  10: { name: 'RSA/SHA-512', ok: true },
  12: { name: 'GOST R 34.10-2001', ok: false },
  13: { name: 'ECDSA P-256/SHA-256', ok: true },
  14: { name: 'ECDSA P-384/SHA-384', ok: true },
  15: { name: 'Ed25519', ok: true },
  16: { name: 'Ed448', ok: true },
}
const alg = (n: number) => DNSSEC_ALGS[n]?.name ?? `algorithm ${n}`

const TXT_KINDS: [RegExp, string][] = [
  [/^v=spf1(\s|$)/i, 'SPF: lists the servers allowed to send email for this domain.'],
  [/^v=DMARC1/i, 'DMARC: tells receivers what to do with email that fails SPF and DKIM checks, and where to send reports.'],
  [/^v=DKIM1/i, 'DKIM public key: receivers use it to check the signature on email from this domain.'],
  [/^v=STSv1/i, 'MTA-STS: says this domain publishes a policy requiring encrypted (TLS) mail delivery.'],
  [/^v=TLSRPTv1/i, 'TLS-RPT: where to send reports about failed encrypted mail delivery.'],
  [/^v=BIMI1/i, 'BIMI: points to the logo mail apps can show next to this domain’s email.'],
  [/^MS=/i, 'Microsoft 365 domain verification: proves the domain owner added it to a Microsoft 365 tenant.'],
  [/^google-site-verification=/i, 'Google domain verification (Search Console or Google Workspace).'],
  [/^apple-domain-verification=/i, 'Apple domain verification.'],
  [/^facebook-domain-verification=/i, 'Meta (Facebook) domain verification.'],
  [/^atlassian-domain-verification=/i, 'Atlassian domain verification.'],
  [/^docusign=/i, 'DocuSign domain verification.'],
  [/^adobe-idp-site-verification=/i, 'Adobe domain verification.'],
  [/^_?globalsign-domain-verification=/i, 'GlobalSign certificate domain validation.'],
]

/** One sentence on what a record means. Untrusted data: returned as plain text for React text nodes. */
export function explain(r: Pick<Rr, 'type' | 'data' | 'name'>): string {
  const d = r.data.trim()
  const p = d.split(/\s+/)
  switch (r.type) {
    case 'A':
    case 'AAAA': {
      const ip = parseIp(d)
      const scope = ip ? ipScope(ip) : 'other'
      const where = scope === 'private' ? ' It’s a private address, only reachable inside a network: often a sign of split DNS or a mistake in public DNS.' : scope === 'documentation' ? ' It’s a documentation (example) address.' : ''
      return `Browsers and apps connect to ${d} for this name.${where}`
    }
    case 'CNAME':
      return `An alias: this name is another name for ${unDot(p[0])}, so lookups continue there.`
    case 'MX':
      if (p[1] === '.' && p[0] === '0') return 'Null MX: this domain says it doesn’t receive email.'
      return `Email for this domain is delivered to ${unDot(p[1] ?? '')}. Preference ${p[0]}: lower numbers are tried first.`
    case 'NS':
      return `${unDot(p[0])} is one of the authoritative nameservers that holds this zone.`
    case 'SOA':
      if (p.length < 7) return 'Zone settings.'
      return `Primary nameserver ${unDot(p[0])}, contact ${soaMail(p[1])}, serial ${p[2]}. Failed lookups are cached for ${fmtTtl(Number(p[6]))}.`
    case 'TXT': {
      const v = txtValue(d)
      const hit = TXT_KINDS.find(([re]) => re.test(v))
      return hit ? hit[1] : 'A free-text record, usually proof of domain ownership for a service.'
    }
    case 'CAA': {
      const m = d.match(/^(\d+)\s+(\w+)\s+"?([^"]*)"?$/)
      if (!m) return 'Certificate authority authorisation.'
      const critical = Number(m[1]) & 128 ? ' Marked critical.' : ''
      const ca = m[3].split(';')[0].trim()
      if (m[2] === 'issue') return ca ? `${ca} may issue certificates for this name.${critical}` : `No certificate authority may issue certificates for this name.${critical}`
      if (m[2] === 'issuewild') return ca ? `${ca} may issue wildcard certificates.${critical}` : `No one may issue wildcard certificates.${critical}`
      if (m[2] === 'iodef') return `Report certificate requests that break this policy to ${m[3]}.${critical}`
      return `CAA property ${m[2]}.${critical}`
    }
    case 'SRV':
      return p.length === 4 ? `The service runs on ${unDot(p[3])}, port ${p[2]} (priority ${p[0]}, weight ${p[1]}).` : 'Service location.'
    case 'PTR':
      return `Reverse DNS: this address points back to the name ${unDot(p[0])}.`
    case 'DS':
      return p.length >= 4 ? `The parent zone vouches for this zone’s DNSSEC key with tag ${p[0]} (${alg(Number(p[1]))}, digest type ${p[2] === '2' ? 'SHA-256' : p[2] === '4' ? 'SHA-384' : p[2] === '1' ? 'SHA-1 (weak)' : p[2]}).` : 'DNSSEC delegation signer.'
    case 'DNSKEY': {
      if (p.length < 4) return 'DNSSEC public key.'
      const role = p[0] === '257' ? 'Key-signing key (KSK)' : p[0] === '256' ? 'Zone-signing key (ZSK)' : `Key with flags ${p[0]}`
      const bits = rsaBits(Number(p[2]), p.slice(3).join(''))
      return `${role}, ${alg(Number(p[2]))}${bits ? `, ${bits}-bit` : ''}.${DNSSEC_ALGS[Number(p[2])]?.ok === false ? ' This algorithm is deprecated.' : ''}`
    }
    case 'HTTPS':
    case 'SVCB': {
      const alpn = d.match(/alpn="?([^"\s]+)"?/)?.[1]
      return `Tells clients how to connect before they try${alpn ? `: protocols ${alpn.split(',').join(', ')}` : ''}${/ech=/.test(d) ? ', with Encrypted Client Hello' : ''}.`
    }
    case 'RRSIG':
      return 'A DNSSEC signature over the records above.'
    default:
      return ''
  }
}

const unDot = (s: string) => s.replace(/\.$/, '')
/** The SOA contact: first dot is the @ (hostmaster.contoso.com → hostmaster@contoso.com). */
export const soaMail = (s: string) => unDot(s).replace(/^((?:[^.\\]|\\.)+)\./, '$1@').replace(/\\\./g, '.')

/** Approximate RSA modulus size from a DNSKEY's base64 key (RFC 3110). */
export function rsaBits(algorithm: number, b64: string): number | null {
  if (![5, 7, 8, 10].includes(algorithm)) return algorithm === 13 ? 256 : algorithm === 14 ? 384 : null
  try {
    const bin = atob(b64)
    let expLen = bin.charCodeAt(0)
    let off = 1
    if (expLen === 0) {
      expLen = (bin.charCodeAt(1) << 8) | bin.charCodeAt(2)
      off = 3
    }
    const mod = bin.length - off - expLen
    return mod > 0 ? Math.round((mod * 8) / 256) * 256 : null
  } catch {
    return null
  }
}

/** dig-style text of a result, for Copy and Download. */
export function asText(res: DohOk[], providerLabel: string): string {
  const lines: string[] = [`; What the internet sees (via ${providerLabel}), ${new Date().toISOString()}`]
  for (const r of res) {
    const f = r.flags
    lines.push('', `; ${r.name} ${r.type}: ${rcodeName(r.rcode)}, flags:${f.rd ? ' rd' : ''}${f.ra ? ' ra' : ''}${f.ad ? ' ad' : ''}${f.cd ? ' cd' : ''}${f.tc ? ' tc' : ''}`)
    for (const a of r.answers) lines.push(`${a.name}.\t${a.ttl}\tIN\t${a.type}\t${a.data}`)
    if (!r.answers.length) for (const a of r.authority) lines.push(`; authority: ${a.name}.\t${a.ttl}\tIN\t${a.type}\t${a.data}`)
  }
  return lines.join('\n')
}

export const rcodeName = (n: number) => ['NOERROR', 'FORMERR', 'SERVFAIL', 'NXDOMAIN', 'NOTIMP', 'REFUSED'][n] ?? `RCODE ${n}`

/** A one-line summary of a whole answer. */
export function summary(r: DohOk): string {
  if (r.rcode === 3) return 'This name doesn’t exist (NXDOMAIN).'
  if (r.rcode === 2) return 'The resolver couldn’t get an answer (SERVFAIL). That’s often broken DNSSEC or nameservers that don’t respond.'
  if (r.rcode !== 0) return `The resolver answered ${rcodeName(r.rcode)}.`
  const own = r.answers.filter((a) => a.type === r.type)
  if (!own.length) return r.answers.some((a) => a.type === 'CNAME') ? `This name is an alias, and the name it points to has no ${r.type} record.` : `The name exists but has no ${r.type} record.`
  return `${own.length} ${r.type} record${own.length === 1 ? '' : 's'}${r.flags.ad ? ', DNSSEC-validated' : ''}.`
}

// ---------- offline sample (Load sample shows the tool working without any network) ----------

const ok = (name: string, type: string, answers: [string, string, number, string][], ad = false, rcode = 0, authority: [string, string, number, string][] = []): DohOk => ({
  ok: true,
  provider: 'cloudflare',
  name,
  type,
  rcode,
  ms: 12,
  flags: { tc: false, rd: true, ra: true, ad, cd: false },
  answers: answers.map(([n, t, ttl, data]) => ({ name: n, type: t, ttl, data })),
  authority: authority.map(([n, t, ttl, data]) => ({ name: n, type: t, ttl, data })),
})
export const SAMPLE_NAME = 'contoso.com'
export const SAMPLE: Record<string, DohOk> = {
  A: ok('contoso.com', 'A', [['contoso.com', 'A', 300, '192.0.2.10'], ['contoso.com', 'A', 300, '192.0.2.11']], true),
  AAAA: ok('contoso.com', 'AAAA', [['contoso.com', 'AAAA', 300, '2001:db8::10']], true),
  CNAME: ok('contoso.com', 'CNAME', [], true, 0, [['contoso.com', 'SOA', 900, 'ns1.contoso.com. hostmaster.contoso.com. 2026121001 3600 600 1209600 300']]),
  MX: ok('contoso.com', 'MX', [['contoso.com', 'MX', 3600, '0 contoso-com.mail.protection.outlook.com.']], true),
  NS: ok('contoso.com', 'NS', [['contoso.com', 'NS', 86400, 'ns1.contoso.com.'], ['contoso.com', 'NS', 86400, 'ns2.contoso.com.']], true),
  TXT: ok('contoso.com', 'TXT', [['contoso.com', 'TXT', 3600, '"v=spf1 include:spf.protection.outlook.com -all"'], ['contoso.com', 'TXT', 3600, '"MS=ms12345678"']], true),
  CAA: ok('contoso.com', 'CAA', [['contoso.com', 'CAA', 3600, '0 issue "letsencrypt.org"'], ['contoso.com', 'CAA', 3600, '0 iodef "mailto:security@contoso.com"']], true),
  SOA: ok('contoso.com', 'SOA', [['contoso.com', 'SOA', 900, 'ns1.contoso.com. hostmaster.contoso.com. 2026121001 3600 600 1209600 300']], true),
}
