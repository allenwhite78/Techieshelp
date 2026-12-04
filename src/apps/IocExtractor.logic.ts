/**
 * Extract indicators of compromise from free text, and defang or refang them for safe sharing.
 * Pure functions; the component runs them on the input as you type.
 */

export type IocType = 'url' | 'domain' | 'ipv4' | 'ipv6' | 'email' | 'md5' | 'sha1' | 'sha256' | 'sha512' | 'cve' | 'mitre'
export const TYPE_LABEL: Record<IocType, string> = {
  url: 'URLs', domain: 'Domains', ipv4: 'IPv4 addresses', ipv6: 'IPv6 addresses', email: 'Email addresses',
  md5: 'MD5 hashes', sha1: 'SHA-1 hashes', sha256: 'SHA-256 hashes', sha512: 'SHA-512 hashes', cve: 'CVEs', mitre: 'MITRE ATT&CK techniques',
}
export const TYPE_ORDER: IocType[] = ['url', 'domain', 'ipv4', 'ipv6', 'email', 'sha256', 'sha1', 'md5', 'sha512', 'cve', 'mitre']

export type Options = { excludePrivate: boolean; excludeAllow: string; includeSubdomainsOfUrls: boolean }
export type Ioc = { type: IocType; value: string; note?: string }

export const MAX_INPUT = 2_000_000

/** Undo common defanging: hxxp, [.], (.), {.}, [dot], [:], [at], [@]. */
export function refang(s: string): string {
  return s
    .replace(/\bhxxp(s?)\b/gi, 'http$1').replace(/\bfxp\b/gi, 'ftp').replace(/\bh\*\*p(s?)\b/gi, 'http$1')
    .replace(/\s?[[({]\s?(?:\.|dot)\s?[\])}]\s?/gi, '.')
    .replace(/\[:\]|\[:\/\/\]/g, (m) => (m === '[:]' ? ':' : '://'))
    .replace(/\s?[[({]\s?(?:@|at)\s?[\])}]\s?/gi, '@')
    .replace(/\\\./g, '.')
}

/** Make an indicator safe to paste: no clickable links, no resolvable names. */
export function defang(type: IocType, v: string): string {
  if (type === 'url') return v.replace(/^http/i, 'hxxp').replace(/^ftp/i, 'fxp').replace(/:\/\//, '[://]').replace(/\./g, '[.]')
  if (type === 'domain' || type === 'ipv4') return v.replace(/\./g, '[.]')
  if (type === 'ipv6') return v.replace(/:/g, '[:]')
  if (type === 'email') return v.replace('@', '[@]').replace(/\./g, '[.]')
  return v
}

// File extensions that look like TLDs in logs and reports, and aren't usually domains.
const NOT_TLDS = new Set(['exe', 'dll', 'sys', 'bat', 'cmd', 'ps1', 'psm1', 'vbs', 'js', 'jse', 'hta', 'lnk', 'msi', 'scr', 'txt', 'log', 'csv', 'json', 'xml', 'yaml', 'yml', 'ini', 'cfg', 'conf', 'tmp', 'dat', 'bin', 'iso', 'img', 'zip', 'rar', 'gz', 'tar', 'tgz', '7z', 'doc', 'docx', 'docm', 'xls', 'xlsx', 'xlsm', 'ppt', 'pptx', 'pdf', 'png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg', 'mp3', 'mp4', 'wav', 'html', 'htm', 'php', 'asp', 'aspx', 'jsp', 'py', 'pyc', 'rb', 'pl', 'sh', 'java', 'class', 'jar', 'cs', 'cpp', 'go', 'rs', 'md', 'eml', 'msg', 'pst', 'ost', 'evtx', 'etl', 'reg', 'key', 'pem', 'crt', 'cer', 'pfx', 'der', 'local', 'lan', 'internal', 'corp', 'home'])

const RE = {
  url: /\b(?:https?|ftp):\/\/[^\s<>"'`{}|\\^\])]+/gi,
  email: /\b[a-z0-9._%+-]+@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}\b/gi,
  ipv4: /\b(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\b/g,
  ipv6: /(?<![\w:])(?:[0-9a-f]{1,4}:){2,7}[0-9a-f]{0,4}(?::[0-9a-f]{0,4})*(?![\w:])|(?<![\w:])::(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4}(?![\w:])/gi,
  domain: /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,23}\b/gi,
  sha512: /\b[a-f0-9]{128}\b/gi,
  sha256: /\b[a-f0-9]{64}\b/gi,
  sha1: /\b[a-f0-9]{40}\b/gi,
  md5: /\b[a-f0-9]{32}\b/gi,
  cve: /\bCVE-\d{4}-\d{4,7}\b/gi,
  mitre: /\bT1\d{3}(?:\.\d{3})?\b/g,
}

export function isPrivateIPv4(ip: string): boolean {
  const [a, b] = ip.split('.').map(Number)
  return a === 10 || a === 127 || a === 0 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127) || a >= 224
    || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19 || b === 51)) || (a === 203 && b === 0) // test-nets and benchmarking
}
export function isPrivateIPv6(ip: string): boolean {
  const l = ip.toLowerCase()
  return l === '::1' || l === '::' || /^f[cd]/.test(l) || /^fe[89ab]/.test(l) || l.startsWith('2001:db8') || l.startsWith('ff')
}
const validIpv6 = (s: string) => {
  if ((s.match(/::/g) ?? []).length > 1) return false
  const parts = s.split(':')
  return s.includes('::') ? parts.length <= 8 : parts.length === 8
}

const hostOf = (url: string) => { try { return new URL(url).hostname.toLowerCase() } catch { return '' } }
const allowed = (host: string, allow: string[]) => allow.some((a) => host === a || host.endsWith(`.${a}`))

export function extract(raw: string, o: Options): { iocs: Ioc[]; truncated: boolean } {
  const truncated = raw.length > MAX_INPUT
  const text = refang(truncated ? raw.slice(0, MAX_INPUT) : raw)
  const allow = (o.excludeAllow ?? '').split(/[\s,;]+/).map((x) => x.trim().toLowerCase().replace(/^\*\./, '')).filter(Boolean)
  const seen = new Set<string>()
  const out: Ioc[] = []
  const add = (type: IocType, value: string, note?: string) => {
    const key = `${type}:${type.startsWith('sha') || type === 'md5' || type === 'domain' || type === 'email' || type === 'ipv6' ? value.toLowerCase() : value}`
    if (seen.has(key)) return
    seen.add(key)
    out.push({ type, value: type === 'cve' ? value.toUpperCase() : type === 'domain' || type === 'email' ? value.toLowerCase() : value, note })
  }

  // URLs first, and mask them so their parts aren't counted again as domains (unless asked).
  let rest = text
  for (const m of text.matchAll(RE.url)) {
    const url = m[0].replace(/[.,;:!?)\]'"]+$/, '')
    const host = hostOf(url)
    if (host && allowed(host, allow)) continue
    add('url', url)
    if (o.includeSubdomainsOfUrls && host && !/^[\d.]+$/.test(host) && !host.includes(':')) add('domain', host, 'from a URL')
  }
  rest = rest.replace(RE.url, ' ')
  for (const m of rest.matchAll(RE.email)) {
    const host = m[0].split('@')[1].toLowerCase()
    if (!allowed(host, allow)) add('email', m[0])
  }
  rest = rest.replace(RE.email, ' ')
  for (const m of rest.matchAll(RE.ipv4)) if (!(o.excludePrivate && isPrivateIPv4(m[0]))) add('ipv4', m[0], isPrivateIPv4(m[0]) ? 'private or reserved' : undefined)
  for (const m of rest.matchAll(RE.ipv6)) {
    const v = m[0]
    if (!validIpv6(v) || /^\d+:\d+(:\d+)?$/.test(v)) continue // times like 12:30:45
    if (!(o.excludePrivate && isPrivateIPv6(v))) add('ipv6', v, isPrivateIPv6(v) ? 'private or reserved' : undefined)
  }
  for (const m of rest.replace(RE.ipv4, ' ').matchAll(RE.domain)) {
    const d = m[0].toLowerCase()
    const tld = d.split('.').pop()!
    if (NOT_TLDS.has(tld) || /^\d/.test(tld) || allowed(d, allow)) continue
    add('domain', d)
  }
  for (const t of ['sha512', 'sha256', 'sha1', 'md5'] as const) {
    for (const m of rest.matchAll(RE[t])) add(t, m[0].toLowerCase())
    rest = rest.replace(RE[t], ' ')
  }
  for (const m of text.matchAll(RE.cve)) add('cve', m[0])
  for (const m of text.matchAll(RE.mitre)) add('mitre', m[0])
  return { iocs: out, truncated }
}

export function asText(iocs: Ioc[], defanged: boolean): string {
  return TYPE_ORDER.filter((t) => iocs.some((i) => i.type === t))
    .map((t) => `# ${TYPE_LABEL[t]}\n${iocs.filter((i) => i.type === t).map((i) => (defanged ? defang(i.type, i.value) : i.value)).join('\n')}`)
    .join('\n\n')
}
export function asCsv(iocs: Ioc[], defanged: boolean): string {
  const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
  return ['type,value,note', ...iocs.map((i) => [i.type, defanged ? defang(i.type, i.value) : i.value, i.note ?? ''].map(esc).join(','))].join('\n')
}
export function asJson(iocs: Ioc[]): string {
  return JSON.stringify(TYPE_ORDER.reduce<Record<string, string[]>>((o, t) => {
    const v = iocs.filter((i) => i.type === t).map((i) => i.value)
    if (v.length) o[t] = v
    return o
  }, {}), null, 2)
}

export const SAMPLE = `Analyst note 2026-12-03 14:22 UTC: user reported email from billing@contoso-invoices[.]com
Subject: Overdue invoice. Link hxxps://contoso-invoices[.]com/pay/login.php?id=4471 redirected to hxxp://198.51.100.23:8080/gate
Attachment Invoice_4471.xlsm  SHA256 3f79bb7b435b05321651daefd374cdc681dc06faa65e374e38337b88ca046dea
Dropper beaconed to update-cdn[.]example (203.0.113.77) and 2001:db8:85a3::8a2e:370:7334, internal host 10.20.30.40.
Persistence via scheduled task (T1053.005); exploit attempt for CVE-2024-21413 in Outlook.
MD5 d41d8cd98f00b204e9800998ecf8427e, see https://learn.microsoft.com/security for guidance.`
