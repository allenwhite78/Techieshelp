import type { Source } from './kit/sources'
/** Standards the tool implements, for the About panel. */
export const STANDARDS = ['RFC 7208 (SPF)', 'RFC 7489 (DMARC)']
/** SPF, DKIM & DMARC Record Generator — pure logic. */

export const LAST_CHECKED = 'December 2026'

/** Official sources for the dated facts (APP_PRINCIPLES 4.3), shown with the "last checked" note. */
export const SOURCES: Source[] = [
  { label: 'Set up SPF for your Microsoft 365 domain (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/defender-office-365/email-authentication-spf-configure' },
  { label: 'Set up SPF (Google Workspace Help)', url: 'https://knowledge.workspace.google.com/admin/security/set-up-spf' },
  { label: 'Using a custom MAIL FROM domain (Amazon SES)', url: 'https://docs.aws.amazon.com/ses/latest/dg/mail-from.html' },
  { label: 'RFC 7208: Sender Policy Framework (SPF)', url: 'https://www.rfc-editor.org/rfc/rfc7208' },
  { label: 'RFC 7489: DMARC', url: 'https://www.rfc-editor.org/rfc/rfc7489' },
]

/** Common senders' SPF includes. Providers change these occasionally: confirm in their docs. */
export const PROVIDERS: { key: string; label: string; include: string }[] = [
  { key: 'm365', label: 'Microsoft 365 / Exchange Online', include: 'spf.protection.outlook.com' },
  { key: 'google', label: 'Google Workspace', include: '_spf.google.com' },
  { key: 'ses', label: 'Amazon SES', include: 'amazonses.com' },
  { key: 'sendgrid', label: 'SendGrid', include: 'sendgrid.net' },
  { key: 'mailgun', label: 'Mailgun', include: 'mailgun.org' },
  { key: 'mailchimp', label: 'Mailchimp / Mandrill', include: 'servers.mcsv.net' },
  { key: 'postmark', label: 'Postmark', include: 'spf.mtasv.net' },
  { key: 'salesforce', label: 'Salesforce', include: '_spf.salesforce.com' },
  { key: 'zendesk', label: 'Zendesk', include: 'mail.zendesk.com' },
]

const list = (s: string) => s.split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean)
const IPV4_CIDR = /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\/(\d|[12]\d|3[0-2]))?$/
const IPV6_CIDR = /^[0-9a-f:]+(\/\d{1,3})?$/i
const DOMAIN = /^(?=.{1,253}$)([a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i

export type SpfInput = { providers: string[]; includes: string; ip4: string; ip6: string; a: boolean; mx: boolean; all: '-all' | '~all' | '?all' }
export type Built = { host: string; type: 'TXT' | 'CNAME'; value: string; warnings: string[]; lookups?: number }

/** DNS TXT strings are limited to 255 characters each; longer records are split into quoted chunks. */
export function splitTxt(value: string): string {
  const chunks = value.match(/.{1,255}/g) ?? ['']
  return chunks.map((c) => `"${c}"`).join(' ')
}

export function buildSpf(domain: string, i: SpfInput): Built {
  const warnings: string[] = []
  const inc = [...PROVIDERS.filter((p) => i.providers.includes(p.key)).map((p) => p.include), ...list(i.includes).map((x) => x.replace(/^include:/, ''))]
  const uniqueInc = [...new Set(inc)]
  const ip4 = list(i.ip4).map((x) => x.replace(/^ip4:/, ''))
  const ip6 = list(i.ip6).map((x) => x.replace(/^ip6:/, ''))
  ip4.filter((x) => !IPV4_CIDR.test(x)).forEach((x) => warnings.push(`“${x}” isn’t a valid IPv4 address or range`))
  ip6.filter((x) => !IPV6_CIDR.test(x) || !x.includes(':')).forEach((x) => warnings.push(`“${x}” isn’t a valid IPv6 address or range`))
  uniqueInc.filter((x) => !DOMAIN.test(x)).forEach((x) => warnings.push(`“${x}” doesn’t look like a domain name`))
  const parts = ['v=spf1', ...(i.a ? ['a'] : []), ...(i.mx ? ['mx'] : []), ...ip4.map((x) => `ip4:${x}`), ...ip6.map((x) => `ip6:${x}`), ...uniqueInc.map((x) => `include:${x}`), i.all]
  const lookups = uniqueInc.length + (i.a ? 1 : 0) + (i.mx ? 1 : 0)
  if (lookups > 10) warnings.push(`${lookups} DNS lookups: SPF allows at most 10, so receivers will treat this as a permanent error`)
  else if (uniqueInc.length) warnings.push(`${lookups} direct lookup${lookups === 1 ? '' : 's'}. Each include may add more of its own (Microsoft 365 and Google use 1–4), and the total must stay at 10 or fewer`)
  if (i.all === '?all') warnings.push('?all (neutral) gives no protection. Use ~all while testing, then -all')
  if (!uniqueInc.length && !ip4.length && !ip6.length && !i.a && !i.mx) warnings.push(i.all === '-all' ? 'No senders listed: “v=spf1 -all” means this domain sends no email at all (good for parked domains)' : 'No senders listed yet')
  if (i.providers.length > 1 && i.providers.includes('m365') && i.providers.includes('google')) warnings.push('Both Microsoft 365 and Google Workspace are listed. That’s only right if both really send as this domain')
  return { host: domain || '@', type: 'TXT', value: parts.join(' '), warnings, lookups }
}

export type SpfCheck = { ok: boolean; mechanisms: { term: string; note: string; lookup: boolean }[]; problems: string[]; lookups: number }

/** Lint an existing SPF record. */
export function checkSpf(record: string): SpfCheck {
  const r = record.trim().replace(/^"|"$/g, '').replace(/"\s*"/g, '')
  const problems: string[] = []
  const terms = r.split(/\s+/).filter(Boolean)
  if (!terms.length) return { ok: false, mechanisms: [], problems: ['Paste an SPF record to check it'], lookups: 0 }
  if (terms[0].toLowerCase() !== 'v=spf1') problems.push('An SPF record must start with v=spf1')
  if ((r.match(/v=spf1/gi) ?? []).length > 1) problems.push('v=spf1 appears more than once. A domain must have exactly one SPF record')
  const mechanisms: SpfCheck['mechanisms'] = []
  let lookups = 0
  let seenAll = false
  for (const t of terms.slice(1)) {
    const q = /^[+\-~?]/.test(t) ? t[0] : '+'
    const body = t.replace(/^[+\-~?]/, '')
    const name = body.split(/[:=/]/)[0].toLowerCase()
    const isLookup = ['include', 'a', 'mx', 'exists', 'redirect', 'ptr'].includes(name)
    if (isLookup) lookups++
    if (seenAll) problems.push(`“${t}” comes after “all” and will be ignored`)
    let note = ''
    switch (name) {
      case 'include': note = `Allow servers authorised by ${body.slice(8)}`; break
      case 'a': note = 'Allow the IP addresses in this domain’s A/AAAA records'; break
      case 'mx': note = 'Allow this domain’s mail servers (MX records)'; break
      case 'ip4': case 'ip6': note = `Allow ${body.slice(4)}`; if (!(name === 'ip4' ? IPV4_CIDR : IPV6_CIDR).test(body.slice(4))) problems.push(`“${t}” has an invalid address`); break
      case 'exists': note = 'Allow if this DNS name exists (advanced)'; break
      case 'redirect': note = `Use ${body.slice(9)}’s SPF record instead`; break
      case 'ptr': note = 'Reverse-DNS check (deprecated by RFC 7208: slow and unreliable)'; problems.push('ptr is deprecated (RFC 7208). Replace it with ip4/ip6 or include'); break
      case 'all':
        seenAll = true
        note = q === '-' ? 'Fail everything else (strict)' : q === '~' ? 'Soft-fail everything else' : q === '?' ? 'Neutral: no protection' : 'Pass EVERYTHING: anyone can send as you'
        if (q === '+') problems.push('+all lets any server on the internet send as your domain. Use -all or ~all')
        if (q === '?') problems.push('?all gives no protection. Use ~all or -all')
        break
      case 'exp': note = 'Explanation text for rejections'; break
      default: problems.push(`Unknown term “${t}”`); note = 'Not a valid SPF mechanism'
    }
    mechanisms.push({ term: t, note, lookup: isLookup })
  }
  if (!seenAll && !/redirect=/i.test(r)) problems.push('No “all” at the end. Without it, unlisted senders are treated as neutral')
  if (lookups > 10) problems.push(`${lookups} DNS lookups: the limit is 10 (counting nested includes too)`)
  if (r.length > 450) problems.push('Over 450 characters: large records can exceed DNS UDP limits. Consider consolidating')
  return { ok: problems.length === 0, mechanisms, problems, lookups }
}

/** Normalise a DKIM public key (PEM or bare base64) and build the TXT record. */
export function buildDkim(domain: string, selector: string, key: string, keyType: 'rsa' | 'ed25519'): Built & { bits?: number } {
  const warnings: string[] = []
  const b64 = key.replace(/-----(BEGIN|END)[A-Z ]+-----/g, '').replace(/^p=/, '').replace(/[\s"]/g, '')
  if (/PRIVATE/i.test(key)) return { host: '', type: 'TXT', value: '', warnings: ['That’s a PRIVATE key. Never publish it. Paste the public key instead'] }
  if (b64 && !/^[A-Za-z0-9+/]+=*$/.test(b64)) warnings.push('The key contains characters that aren’t valid base64')
  let bits: number | undefined
  if (b64 && keyType === 'rsa') {
    const bytes = Math.floor((b64.length * 3) / 4)
    bits = bytes > 520 ? 4096 : bytes > 390 ? 3072 : bytes > 260 ? 2048 : bytes > 130 ? 1024 : 512
    if (bits <= 1024) warnings.push(`This looks like a ${bits}-bit RSA key. Use 2048-bit: many receivers treat 1024-bit keys as weak`)
  }
  if (!selector.trim()) warnings.push('Enter the selector your mail system uses (e.g. s1, google, selector1)')
  const sel = selector.trim() || 'selector'
  return { host: `${sel}._domainkey${domain ? `.${domain}` : ''}`, type: 'TXT', value: `v=DKIM1; k=${keyType}; p=${b64}`, warnings, bits }
}

export type DmarcInput = { p: 'none' | 'quarantine' | 'reject'; sp: '' | 'none' | 'quarantine' | 'reject'; pct: number; rua: string; ruf: string; adkim: 'r' | 's'; aspf: 'r' | 's'; fo: '0' | '1' }

export function buildDmarc(domain: string, d: DmarcInput): Built {
  const warnings: string[] = []
  const mailto = (s: string) => list(s).map((e) => (e.startsWith('mailto:') ? e : `mailto:${e}`)).join(',')
  const parts = [`v=DMARC1`, `p=${d.p}`]
  if (d.sp) parts.push(`sp=${d.sp}`)
  if (d.pct < 100) parts.push(`pct=${Math.max(0, Math.min(100, d.pct))}`)
  if (d.rua.trim()) parts.push(`rua=${mailto(d.rua)}`)
  if (d.ruf.trim()) parts.push(`ruf=${mailto(d.ruf)}`)
  if (d.adkim === 's') parts.push('adkim=s')
  if (d.aspf === 's') parts.push('aspf=s')
  if (d.fo === '1') parts.push('fo=1')
  if (!d.rua.trim()) warnings.push('Add a rua address: without aggregate reports you can’t see who is sending as your domain')
  if (d.p === 'none') warnings.push('p=none only monitors. Once reports show all legitimate mail passing, move to quarantine, then reject')
  if (d.p !== 'none' && d.pct < 100) warnings.push(`pct=${d.pct} applies the policy to only part of failing mail. Raise it to 100 once you’re confident`)
  const external = list(d.rua).map((e) => e.replace(/^mailto:/, '').split('@')[1]).filter((x) => x && domain && !x.toLowerCase().endsWith(domain.toLowerCase()))
  if (external.length) warnings.push(`Reports go to another domain (${[...new Set(external)].join(', ')}). That domain must publish ${domain}._report._dmarc.${external[0]} TXT "v=DMARC1" (reporting services do this for you)`)
  if (d.ruf.trim()) warnings.push('Few receivers send forensic (ruf) reports, and they can contain personal data. Many organisations leave ruf out')
  return { host: `_dmarc${domain ? `.${domain}` : ''}`, type: 'TXT', value: parts.join('; '), warnings }
}
