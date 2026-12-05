/**
 * DNS records for a zone: validated, and output as a BIND zone file, Azure CLI, Windows DNS PowerShell and a table.
 */

export type RecordType = 'A' | 'AAAA' | 'CNAME' | 'MX' | 'TXT' | 'SRV' | 'CAA' | 'NS' | 'PTR'
export const TYPES: RecordType[] = ['A', 'AAAA', 'CNAME', 'MX', 'TXT', 'SRV', 'CAA', 'NS', 'PTR']
export type Rec = { type: RecordType; name: string; value: string; ttl: number; priority?: number; weight?: number; port?: number; caaFlag?: number; caaTag?: 'issue' | 'issuewild' | 'iodef' }

export const TYPE_HELP: Record<RecordType, string> = {
  A: 'Points a name at an IPv4 address.',
  AAAA: 'Points a name at an IPv6 address.',
  CNAME: 'An alias for another name. Can’t be used at the zone apex or alongside other records with the same name.',
  MX: 'Mail server for the domain, with a priority (lower is tried first).',
  TXT: 'Free text: SPF, DMARC, domain verification codes. Long values are split into 255-character strings automatically.',
  SRV: 'Service location: _service._protocol name, with priority, weight, port and target.',
  CAA: 'Which certificate authorities may issue certificates for the domain.',
  NS: 'Delegates a subdomain to other name servers.',
  PTR: 'Reverse DNS: an IP address back to a name (in a reverse zone).',
}

// ------------------------------------------------------------ presets

const dash = (domain: string) => domain.replace(/\./g, '-')
export type Preset = { key: string; label: string; build: (domain: string, tenant?: string) => Rec[] }
export const PRESETS: Preset[] = [
  { key: 'm365', label: 'Microsoft 365 mail', build: (d) => [
    { type: 'MX', name: '@', value: `${dash(d)}.mail.protection.outlook.com`, ttl: 3600, priority: 0 },
    { type: 'CNAME', name: 'autodiscover', value: 'autodiscover.outlook.com', ttl: 3600 },
    { type: 'TXT', name: '@', value: 'v=spf1 include:spf.protection.outlook.com -all', ttl: 3600 },
    { type: 'TXT', name: '_dmarc', value: `v=DMARC1; p=none; rua=mailto:dmarc@${d}`, ttl: 3600 },
  ] },
  { key: 'm365-dkim', label: 'Microsoft 365 DKIM', build: (d, t = 'contoso') => [
    { type: 'CNAME', name: 'selector1._domainkey', value: `selector1-${dash(d)}._domainkey.${t}.onmicrosoft.com`, ttl: 3600 },
    { type: 'CNAME', name: 'selector2._domainkey', value: `selector2-${dash(d)}._domainkey.${t}.onmicrosoft.com`, ttl: 3600 },
  ] },
  { key: 'intune', label: 'Intune enrolment', build: () => [
    { type: 'CNAME', name: 'enterpriseregistration', value: 'enterpriseregistration.windows.net', ttl: 3600 },
    { type: 'CNAME', name: 'enterpriseenrollment', value: 'enterpriseenrollment-s.manage.microsoft.com', ttl: 3600 },
  ] },
  { key: 'google', label: 'Google Workspace mail', build: (d) => [
    { type: 'MX', name: '@', value: 'smtp.google.com', ttl: 3600, priority: 1 },
    { type: 'TXT', name: '@', value: 'v=spf1 include:_spf.google.com -all', ttl: 3600 },
    { type: 'TXT', name: '_dmarc', value: `v=DMARC1; p=none; rua=mailto:dmarc@${d}`, ttl: 3600 },
  ] },
  { key: 'caa-le', label: 'CAA: Let’s Encrypt only', build: (d) => [
    { type: 'CAA', name: '@', value: 'letsencrypt.org', ttl: 3600, caaFlag: 0, caaTag: 'issue' },
    { type: 'CAA', name: '@', value: ';', ttl: 3600, caaFlag: 0, caaTag: 'issuewild' },
    { type: 'CAA', name: '@', value: `mailto:security@${d}`, ttl: 3600, caaFlag: 0, caaTag: 'iodef' },
  ] },
  { key: 'caa-digicert', label: 'CAA: DigiCert and Let’s Encrypt', build: () => [
    { type: 'CAA', name: '@', value: 'digicert.com', ttl: 3600, caaFlag: 0, caaTag: 'issue' },
    { type: 'CAA', name: '@', value: 'letsencrypt.org', ttl: 3600, caaFlag: 0, caaTag: 'issue' },
  ] },
  { key: 'no-mail', label: 'Domain that never sends mail', build: () => [
    { type: 'TXT', name: '@', value: 'v=spf1 -all', ttl: 3600 },
    { type: 'TXT', name: '_dmarc', value: 'v=DMARC1; p=reject;', ttl: 3600 },
    { type: 'MX', name: '@', value: '.', ttl: 3600, priority: 0 },
  ] },
  { key: 'web', label: 'Website (apex + www)', build: () => [
    { type: 'A', name: '@', value: '203.0.113.10', ttl: 3600 },
    { type: 'CNAME', name: 'www', value: '@', ttl: 3600 },
  ] },
]

// ------------------------------------------------------------ validation

const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/
const IPV6 = /^(([0-9a-f]{1,4}:){7}[0-9a-f]{1,4}|(([0-9a-f]{1,4}:){0,7}[0-9a-f]{0,4})?::(([0-9a-f]{1,4}:){0,7}[0-9a-f]{0,4})?)$/i
const LABEL = /^(\*|[a-z0-9_]([a-z0-9_-]{0,61}[a-z0-9_])?)$/i
const HOST = /^(@|\.|([a-z0-9_]([a-z0-9_-]{0,61}[a-z0-9])?\.)*[a-z0-9_]([a-z0-9_-]{0,61}[a-z0-9])?\.?)$/i
export const DOMAIN_RE = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i

export type Issue = { level: 'error' | 'warn'; index?: number; msg: string }

export function check(domain: string, recs: Rec[]): Issue[] {
  const out: Issue[] = []
  if (!DOMAIN_RE.test(domain)) out.push({ level: 'error', msg: 'Enter the zone name, e.g. contoso.com.' })
  recs.forEach((r, i) => {
    const e = (msg: string) => out.push({ level: 'error', index: i, msg })
    const w = (msg: string) => out.push({ level: 'warn', index: i, msg })
    const name = r.name.trim() || '@'
    if (name !== '@' && !name.split('.').every((l) => LABEL.test(l))) e(`“${name}” isn’t a valid record name. Use @ for the domain itself, or a name like www.`)
    if (name.toLowerCase().endsWith(domain.toLowerCase()) && domain) w(`Names are relative to ${domain}: “${name}” would become ${name}.${domain}. Use the part before the domain.`)
    if (!(r.ttl >= 30 && r.ttl <= 604800)) e('TTL between 30 seconds and 7 days (604800).')
    const v = r.value.trim()
    switch (r.type) {
      case 'A': if (!IPV4.test(v)) e('An A record needs an IPv4 address.'); else if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(v)) w('Private IP address: only use it in an internal zone.'); break
      case 'AAAA': if (!IPV6.test(v)) e('An AAAA record needs an IPv6 address.'); break
      case 'CNAME':
        if (name === '@') e('A CNAME can’t be at the zone apex (@). Use an A record, or your DNS host’s ALIAS/ANAME or alias record.')
        if (IPV4.test(v) || IPV6.test(v)) e('A CNAME points to a name, not an IP address. Use an A or AAAA record.')
        else if (!HOST.test(v)) e('Target must be a host name.')
        if (recs.some((o, j) => j !== i && (o.name.trim() || '@').toLowerCase() === name.toLowerCase())) e(`Another record also uses the name “${name}”: a CNAME must be the only record at its name.`)
        break
      case 'MX':
        if (!(r.priority! >= 0 && r.priority! <= 65535)) e('Priority 0–65535.')
        if (IPV4.test(v) || IPV6.test(v)) e('MX records point to a host name, never an IP address.')
        else if (!HOST.test(v)) e('Mail server must be a host name.')
        if (v !== '.' && recs.some((o) => o.type === 'CNAME' && (o.name || '@') === v.replace(/\.$/, ''))) w('MX targets shouldn’t be CNAMEs (RFC 2181).')
        break
      case 'TXT':
        if (!v) e('TXT value is empty.')
        if (/^v=spf1/i.test(v) && recs.filter((o) => o.type === 'TXT' && (o.name || '@') === name && /^v=spf1/i.test(o.value.trim())).length > 1) e('Only one SPF (v=spf1) record is allowed per name: merge them.')
        if (/^v=DMARC1/i.test(v) && name !== '_dmarc' && !name.startsWith('_dmarc.')) e('DMARC records go at _dmarc.')
        if (/["\\]/.test(v)) w('Quotes and backslashes are escaped for you in the zone file; don’t add your own.')
        break
      case 'SRV':
        if (!/^_[a-z0-9-]+\._(tcp|udp|tls)(\.|$)/i.test(name)) e('SRV names look like _service._tcp or _sip._tls.')
        for (const [k, n, max] of [['Priority', r.priority, 65535], ['Weight', r.weight, 65535], ['Port', r.port, 65535]] as const) if (!(Number(n) >= 0 && Number(n) <= max)) e(`${k} 0–${max}.`)
        if (!HOST.test(v) || IPV4.test(v)) e('Target must be a host name.')
        break
      case 'CAA':
        if (r.caaTag === 'iodef' ? !/^(mailto:\S+@\S+|https?:\/\/\S+)$/.test(v) : !(v === ';' || /^[a-z0-9.-]+(\s*;.*)?$/i.test(v))) e(r.caaTag === 'iodef' ? 'iodef is mailto:address or an https:// URL.' : 'Use the CA’s domain, e.g. letsencrypt.org, or ; to allow none.')
        break
      case 'NS': if (!HOST.test(v) || IPV4.test(v)) e('Name server must be a host name.'); if (name === '@') w('Apex NS records are managed by your DNS host; this is normally for delegating a subdomain.'); break
      case 'PTR': if (!HOST.test(v)) e('PTR points to a host name.'); break
    }
  })
  const spf = recs.find((r) => r.type === 'TXT' && /^v=spf1/i.test(r.value.trim()))
  if (spf) {
    const lookups = (spf.value.match(/\b(include:|a\b|a:|mx\b|mx:|ptr|exists:|redirect=)/gi) ?? []).length
    if (lookups > 10) out.push({ level: 'error', msg: `SPF uses ${lookups} DNS lookups directly (limit 10, counting nested includes). Use the Email Authentication Record Generator to check it.` })
  }
  return out
}

// ------------------------------------------------------------ output

const fqdn = (v: string, domain: string) => (v === '@' ? `${domain}.` : v === '.' ? '.' : v.endsWith('.') ? v : v.includes('.') ? `${v}.` : `${v}.${domain}.`)
/** Split long TXT values into quoted 255-character strings. */
export const txtChunks = (v: string) => (v.match(/[\s\S]{1,255}/g) ?? ['']).map((c) => `"${c.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`)

export function zoneFile(domain: string, recs: Rec[], defaultTtl = 3600): string {
  const pad = (s: string, n: number) => s.padEnd(n)
  const L = [`$ORIGIN ${domain}.`, `$TTL ${defaultTtl}`, '; SOA and apex NS records are normally provided by your DNS host', '']
  for (const r of recs) {
    const name = pad(r.name.trim() || '@', 28)
    const ttl = pad(String(r.ttl), 7)
    const v = r.value.trim()
    const data = r.type === 'MX' ? `${r.priority} ${fqdn(v, domain)}`
      : r.type === 'SRV' ? `${r.priority} ${r.weight} ${r.port} ${fqdn(v, domain)}`
      : r.type === 'CAA' ? `${r.caaFlag ?? 0} ${r.caaTag ?? 'issue'} "${v}"`
      : r.type === 'TXT' ? txtChunks(v).join(' ')
      : r.type === 'CNAME' || r.type === 'NS' || r.type === 'PTR' ? fqdn(v, domain)
      : v
    L.push(`${name} ${ttl} IN ${pad(r.type, 6)} ${data}`)
  }
  return L.join('\n')
}

const ps = (s: string) => `'${s.replace(/'/g, "''")}'`
export function azureCli(domain: string, recs: Rec[], rg = 'rg-dns'): string {
  const L = [`# Azure DNS (az login first). Resource group: ${rg}`, `az network dns zone create -g ${rg} -n ${domain}`]
  for (const r of recs) {
    const n = r.name.trim() || '@', v = r.value.trim()
    const base = `-g ${rg} -z ${domain} -n "${n}"`
    const ttlFlag = ` --ttl ${r.ttl}`
    switch (r.type) {
      case 'A': L.push(`az network dns record-set a add-record ${base} -a ${v}${ttlFlag}`); break
      case 'AAAA': L.push(`az network dns record-set aaaa add-record ${base} -a ${v}${ttlFlag}`); break
      case 'CNAME': L.push(`az network dns record-set cname set-record ${base} -c ${fqdn(v, domain).replace(/\.$/, '')}${ttlFlag}`); break
      case 'MX': L.push(`az network dns record-set mx add-record ${base} -e ${v === '.' ? '.' : fqdn(v, domain).replace(/\.$/, '')} -p ${r.priority}${ttlFlag}`); break
      case 'TXT': L.push(`az network dns record-set txt add-record ${base} -v "${v.replace(/(["\\$`])/g, '\\$1')}"${ttlFlag}`); break
      case 'SRV': L.push(`az network dns record-set srv add-record ${base} -t ${fqdn(v, domain).replace(/\.$/, '')} -r ${r.port} -p ${r.priority} -w ${r.weight}${ttlFlag}`); break
      case 'CAA': L.push(`az network dns record-set caa add-record ${base} --flags ${r.caaFlag ?? 0} --tag ${r.caaTag ?? 'issue'} --value "${v}"${ttlFlag}`); break
      case 'NS': L.push(`az network dns record-set ns add-record ${base} -d ${fqdn(v, domain).replace(/\.$/, '')}${ttlFlag}`); break
      case 'PTR': L.push(`az network dns record-set ptr add-record ${base} -d ${fqdn(v, domain).replace(/\.$/, '')}${ttlFlag}`); break
    }
  }
  return L.join('\n')
}

export function windowsDns(domain: string, recs: Rec[]): string {
  const L = ['# Windows Server DNS (DnsServer module, run on or against the DNS server)', `$zone = ${ps(domain)}`]
  for (const r of recs) {
    const n = r.name.trim() || '@', v = r.value.trim()
    const ttl = `-TimeToLive ([TimeSpan]::FromSeconds(${r.ttl}))`
    const base = `Add-DnsServerResourceRecord -ZoneName $zone -Name ${ps(n)} ${ttl}`
    switch (r.type) {
      case 'A': L.push(`${base} -A -IPv4Address ${ps(v)}`); break
      case 'AAAA': L.push(`${base} -AAAA -IPv6Address ${ps(v)}`); break
      case 'CNAME': L.push(`${base} -CName -HostNameAlias ${ps(fqdn(v, domain))}`); break
      case 'MX': L.push(`${base} -MX -MailExchange ${ps(fqdn(v, domain))} -Preference ${r.priority}`); break
      case 'TXT': L.push(`${base} -Txt -DescriptiveText ${ps(v)}`); break
      case 'SRV': L.push(`${base} -Srv -DomainName ${ps(fqdn(v, domain))} -Priority ${r.priority} -Weight ${r.weight} -Port ${r.port}`); break
      case 'NS': L.push(`${base} -NS -NameServer ${ps(fqdn(v, domain))}`); break
      case 'PTR': L.push(`${base} -Ptr -PtrDomainName ${ps(fqdn(v, domain))}`); break
      case 'CAA': L.push(`# CAA ${n}: not supported by Add-DnsServerResourceRecord's named switches; add it with -RecordData on Windows Server 2016+ or at your public DNS host`); break
    }
  }
  return L.join('\n')
}

export function lookupCommands(domain: string, recs: Rec[]): string {
  const seen = new Set<string>()
  const L = ['# Check what the world sees (after the TTL has passed)']
  for (const r of recs) {
    const n = r.name.trim() || '@'
    const host = n === '@' ? domain : `${n}.${domain}`
    const k = `${r.type} ${host}`
    if (seen.has(k)) continue
    seen.add(k)
    L.push(`dig +short ${r.type} ${host} @1.1.1.1          # Resolve-DnsName ${host} -Type ${r.type} -Server 1.1.1.1`)
  }
  return L.join('\n')
}
