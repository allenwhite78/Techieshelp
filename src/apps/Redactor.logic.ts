// Safe-to-paste redactor: finds secrets and identifying details, swaps each distinct value for a
// consistent placeholder, and keeps the mapping in memory so an AI's answer can be put back.

export type Cat = 'privkey' | 'secret' | 'email' | 'ip' | 'ipv6' | 'mac' | 'guid' | 'sid' | 'host' | 'user' | 'card' | 'phone' | 'ni' | 'postcode' | 'term'
export const CATS: { key: Cat; label: string; tag: string; on: boolean; hint?: string }[] = [
  { key: 'privkey', label: 'Private keys', tag: 'PRIVATE_KEY', on: true },
  { key: 'secret', label: 'Passwords, API keys and tokens', tag: 'SECRET', on: true, hint: 'Cloud and SaaS key formats, JWTs, bearer tokens, connection strings, password= values' },
  { key: 'email', label: 'Email addresses and UPNs', tag: 'EMAIL', on: true },
  { key: 'ip', label: 'IPv4 addresses', tag: 'IP', on: true },
  { key: 'ipv6', label: 'IPv6 addresses', tag: 'IPV6', on: true },
  { key: 'mac', label: 'MAC addresses', tag: 'MAC', on: true },
  { key: 'host', label: 'Hostnames and domains', tag: 'HOST', on: true, hint: 'FQDNs, UNC paths, host= fields; only the tenant part of cloud names' },
  { key: 'user', label: 'Usernames', tag: 'USER', on: true, hint: 'In profile paths and DOMAIN\\user' },
  { key: 'guid', label: 'GUIDs (tenant, subscription, object IDs)', tag: 'GUID', on: true },
  { key: 'sid', label: 'Windows SIDs', tag: 'SID', on: true },
  { key: 'card', label: 'Payment card numbers', tag: 'CARD', on: true, hint: 'Luhn-checked' },
  { key: 'phone', label: 'UK phone numbers', tag: 'PHONE', on: true },
  { key: 'ni', label: 'UK National Insurance numbers', tag: 'NINO', on: true },
  { key: 'postcode', label: 'UK postcodes', tag: 'POSTCODE', on: false },
  { key: 'term', label: 'Your own terms', tag: 'TERM', on: true, hint: 'Names, companies, server names' },
]

/** Well-known public domains left alone; tenant subdomains of cloud services are redacted down to the service suffix. */
export const KEEP_DOMAINS = ['microsoft.com', 'microsoftonline.com', 'office.com', 'azure.com', 'github.com', 'githubusercontent.com', 'google.com', 'googleapis.com', 'amazon.com', 'aws.amazon.com', 'cloudflare.com', 'apple.com', 'mozilla.org', 'w3.org', 'ietf.org', 'example.com', 'example.org', 'example.net', 'npmjs.com', 'pypi.org', 'docker.io', 'docker.com', 'ubuntu.com', 'debian.org', 'kernel.org', 'python.org', 'nodejs.org', 'stackoverflow.com', 'wikipedia.org', 'letsencrypt.org', 'digicert.com']
export const TENANT_SUFFIXES = ['onmicrosoft.com', 'sharepoint.com', 'blob.core.windows.net', 'file.core.windows.net', 'queue.core.windows.net', 'table.core.windows.net', 'dfs.core.windows.net', 'vault.azure.net', 'database.windows.net', 'azurewebsites.net', 'azurecr.io', 'servicebus.windows.net', 'cloudapp.azure.com', 'amazonaws.com', 'cloudfront.net', 'appspot.com', 'run.app', 'herokuapp.com', 'vercel.app', 'netlify.app', 'atlassian.net', 'slack.com', 'zendesk.com', 'my.salesforce.com', 'service-now.com', 'okta.com', 'auth0.com']
export const TLDS = 'com|net|org|io|co|uk|gov|nhs|ac|edu|local|lan|corp|internal|intra|intranet|home|ad|private|cloud|app|dev|biz|info|eu|de|fr|nl|ie|us|ca|au|in|jp|cn|ru|es|it|se|no|dk|fi|ch|at|be|pl|cz|nz|za|sg|hk|ai|tech|online|site|me|tv|ltd|plc|scot|wales|london|azure|windows'

type Rule = { cat: Cat; re: RegExp; group?: number; test?: (m: RegExpExecArray) => boolean }

export const luhn = (d: string) => {
  const s = d.replace(/\D/g, '')
  if (s.length < 13 || s.length > 19 || /^(\d)\1+$/.test(s)) return false
  let sum = 0
  for (let i = 0; i < s.length; i++) {
    let n = +s[s.length - 1 - i]
    if (i % 2) { n *= 2; if (n > 9) n -= 9 }
    sum += n
  }
  return sum % 10 === 0
}

const NOT_DOMAIN = /^(?:HKLM|HKCU|HKCR|HKU|HKCC|HKEY_[A-Z_]+|AUTHORITY|BUILTIN|NT|SYSTEM32|WINDOWS|SOFTWARE|SYSTEM)$/i
export const IPV4 = String.raw`(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}`

export const RULES: Rule[] = [
  { cat: 'privkey', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g },
  { cat: 'secret', re: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g },
  { cat: 'secret', re: /\bgh[pousr]_[A-Za-z0-9]{30,}\b|\bgithub_pat_[A-Za-z0-9_]{22,}/g },
  { cat: 'secret', re: /\bxox[abprs]-[A-Za-z0-9-]{10,}/g },
  { cat: 'secret', re: /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{20,}/g },
  { cat: 'secret', re: /\b(?:sk|rk|pk)_(?:live|test)_[A-Za-z0-9]{16,}/g },
  { cat: 'secret', re: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { cat: 'secret', re: /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g },
  { cat: 'secret', re: /\b[Bb]earer\s+([A-Za-z0-9._~+/-]{16,}=*)/g, group: 1 },
  { cat: 'secret', re: /\b(?:Password|Pwd|AccountKey|SharedAccessKey|SharedAccessSignature|sig|client_secret)=([^;&\s"'<>]+)/gi, group: 1 },
  { cat: 'secret', re: /[a-z][a-z0-9+.-]*:\/\/[^/\s:@]+:([^@\s/]+)@/gi, group: 1 },
  { cat: 'secret', re: /\b(?:password|passwd|passphrase|secret|api[_-]?key|apikey|access[_-]?key|auth[_-]?token|token|client[_-]?secret|private[_-]?key)["']?\s*[:=]\s*["']?([^\s"',;]{6,})/gi, group: 1, test: (m) => !/^(?:\$\{|\$\(|%|<|\[|\{\{)/.test(m[1]) && !/^(?:true|false|null|none|required|string|redacted|xxx+|\*+)$/i.test(m[1]) },
  { cat: 'email', re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  { cat: 'sid', re: /\bS-1-5-21(?:-\d+){3,4}\b/g },
  { cat: 'guid', re: /\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\b/g },
  { cat: 'mac', re: /\b[0-9A-Fa-f]{2}(?:([:-])[0-9A-Fa-f]{2})(?:\1[0-9A-Fa-f]{2}){4}\b|\b[0-9a-fA-F]{4}\.[0-9a-fA-F]{4}\.[0-9a-fA-F]{4}\b/g },
  { cat: 'ip', re: new RegExp(String.raw`(?<![\d.])${IPV4}(?![\d.]*\d)`, 'g') },
  { cat: 'ipv6', re: /(?<![\w:.])(?:[0-9a-fA-F]{1,4}:){1,7}(?::|(?::[0-9a-fA-F]{1,4}){1,7}|[0-9a-fA-F]{1,4})(?![\w:])/g, test: (m) => {
    const v = m[0]
    if (/^[0-9a-f]{2}(?::[0-9a-f]{2}){5}$/i.test(v)) return false // a MAC address
    const groups = v.split(':').filter(Boolean).length
    return v.includes('::') ? groups >= 2 || /[a-f]/i.test(v) : groups >= 8 || (groups >= 3 && /[a-f]/i.test(v))
  } },
  { cat: 'user', re: /\b[A-Za-z]:\\Users\\([^\\\s"']+)/g, group: 1, test: (m) => !/^(?:Public|Default|All Users|Administrator)$/i.test(m[1]) },
  { cat: 'user', re: /\/(?:home|Users)\/([A-Za-z0-9._-]+)/g, group: 1, test: (m) => !/^(?:shared|Shared|runner|ubuntu)$/.test(m[1]) },
  { cat: 'user', re: /\b(?:User ?Id|UID|Username|User)\s*=\s*([^;&\s"']+)/gi, group: 1 },
  { cat: 'host', re: /\b([A-Z][A-Z0-9-]{1,14})\\[A-Za-z]/g, group: 1, test: (m) => !NOT_DOMAIN.test(m[1]) },
  { cat: 'user', re: /\b[A-Z][A-Z0-9-]{1,14}\\([A-Za-z][A-Za-z0-9._-]{1,30})\b/g, group: 1, test: (m) => !NOT_DOMAIN.test(m[0].split('\\')[0]) && !/^(?:Users|Windows|System32|Program)/i.test(m[1]) },
  { cat: 'host', re: /\\\\([A-Za-z0-9][A-Za-z0-9.-]{0,62})\\/g, group: 1 },
  { cat: 'host', re: /\b(?:host(?:name)?|computer(?:name)?|server|workstation|machine|node|dc)["']?\s*[:=]\s*["']?([A-Za-z0-9][A-Za-z0-9-]{1,62})\b/gi, group: 1, test: (m) => !/^(?:localhost|true|false|null|none)$/i.test(m[1]) },
  { cat: 'host', re: new RegExp(String.raw`\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:${TLDS})\b`, 'gi') },
  { cat: 'card', re: /\b(?:\d[ -]?){12,18}\d\b/g, test: (m) => luhn(m[0]) },
  { cat: 'ni', re: /\b(?!BG|GB|NK|KN|TN|NT|ZZ)[A-CEGHJ-PR-TW-Z][A-CEGHJ-NPR-TW-Z] ?\d{2} ?\d{2} ?\d{2} ?[A-D]\b/g },
  { cat: 'phone', re: /(?<![\d+])(?:\+44\s?\(?0?\)?\s?|0)(?:\d{2,4}\)?[\s-]?\d{3,4}[\s-]?\d{3,4}|7\d{3}[\s-]?\d{6})(?!\d)/g },
  { cat: 'postcode', re: /\b(?:[A-PR-UWYZ][A-HK-Y]?\d[A-Z\d]?) ?\d[ABD-HJLNP-UW-Z]{2}\b/g },
]

export type Options = { cats: Cat[]; style: 'tag' | 'shape'; keepLocal: boolean; keepPublic: boolean }
export const DEFAULT_OPTS: Options = { cats: CATS.filter((c) => c.on).map((c) => c.key), style: 'tag', keepLocal: true, keepPublic: true }

export type Hit = { start: number; end: number; cat: Cat; value: string }
export type Item = { placeholder: string; original: string; cat: Cat; count: number }
export type Result = { text: string; items: Item[]; spans: { start: number; end: number; cat: Cat; placeholder: string }[]; counts: Partial<Record<Cat, number>> }

const isKeepDomain = (h: string) => { const l = h.toLowerCase(); return KEEP_DOMAINS.some((d) => l === d || l.endsWith('.' + d)) }
const tenantSuffix = (h: string) => { const l = h.toLowerCase(); return TENANT_SUFFIXES.find((d) => l.endsWith('.' + d)) }
const SKIP_IP = (ip: string) => /^(?:0\.0\.0\.0|127\.\d+\.\d+\.\d+|255\.\d+\.\d+\.\d+|\d+\.\d+\.\d+\.255)$/.test(ip)
const FILE_EXT = /\.(?:json|ya?ml|xml|txt|log|csv|md|ps1|psm1|sh|py|js|ts|tsx|jsx|cs|java|exe|dll|msi|zip|conf|cfg|ini|png|jpg|gif|pdf|docx?|xlsx?|html?|css|sql|tf|toml|lock)$/i

export function escapeRe(s: string) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }

export function find(text: string, opt: Options, terms: string[], domains: string[]): Hit[] {
  const hits: Hit[] = []
  const on = new Set(opt.cats)
  // Your own domains: whole host names under them, before the general rule.
  if (on.has('host')) for (const d of domains.map((x) => x.trim().toLowerCase()).filter(Boolean)) {
    const re = new RegExp(String.raw`\b(?:[a-z0-9-]+\.)*${escapeRe(d)}\b`, 'gi')
    for (const m of text.matchAll(re)) hits.push({ start: m.index!, end: m.index! + m[0].length, cat: 'host', value: m[0] })
  }
  if (on.has('term')) for (const t of terms.map((x) => x.trim()).filter((x) => x.length > 1)) {
    const re = new RegExp(String.raw`(?<![\w])${escapeRe(t)}(?![\w])`, 'gi')
    for (const m of text.matchAll(re)) hits.push({ start: m.index!, end: m.index! + m[0].length, cat: 'term', value: m[0] })
  }
  for (const r of RULES) {
    if (!on.has(r.cat)) continue
    r.re.lastIndex = 0
    for (const m of text.matchAll(r.re)) {
      if (r.test && !r.test(m as RegExpExecArray)) continue
      let value = r.group ? m[r.group] : m[0]
      if (!value) continue
      const start = r.group ? m.index! + m[0].lastIndexOf(value) : m.index!
      if (r.cat === 'ip' && opt.keepLocal && SKIP_IP(value)) continue
      if (r.cat === 'host') {
        if (FILE_EXT.test(value) || /^\d+(\.\d+)+$/.test(value)) continue
        if (opt.keepPublic && isKeepDomain(value)) continue
        const suf = tenantSuffix(value)
        if (suf) { value = value.slice(0, value.length - suf.length - 1); if (!value) continue }
        hits.push({ start, end: start + value.length, cat: r.cat, value })
        continue
        if (/^(?:localhost|www)$/i.test(value)) continue
      }
      if (r.cat === 'email' && opt.keepPublic && /@example\.(?:com|org|net)$/i.test(value)) continue
      hits.push({ start, end: start + value.length, cat: r.cat, value })
    }
  }
  // Resolve overlaps: a hit that contains another wins (a whole email beats a name inside it);
  // otherwise the higher-priority category wins (secrets first, then your own terms).
  const order = (c: Cat) => (c === 'term' ? 1.5 : CATS.findIndex((x) => x.key === c))
  hits.sort((a, b) => a.start - b.start || b.end - a.end || order(a.cat) - order(b.cat))
  const out: Hit[] = []
  for (const h of hits) {
    const last = out[out.length - 1]
    if (last && h.start < last.end) {
      if (h.end <= last.end) continue // contained in (or equal to) the previous hit
      if (h.start === last.start || order(h.cat) < order(last.cat)) out[out.length - 1] = h
      continue
    }
    out.push(h)
  }
  return out
}

const PRIVATE = /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/
function shape(cat: Cat, n: number, value: string): string | null {
  switch (cat) {
    case 'email': return `user${n}@example.com`
    case 'ip': return PRIVATE.test(value) ? (n <= 254 ? `10.99.0.${n}` : null) : n <= 254 ? `203.0.113.${n}` : n <= 508 ? `198.51.100.${n - 254}` : null
    case 'ipv6': return `2001:db8::${n.toString(16)}`
    case 'host': return value.includes('.') ? `host${n}.example.internal` : `HOST${String(n).padStart(2, '0')}`
    case 'guid': return `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`
    case 'mac': return `00:00:5E:00:53:${n.toString(16).padStart(2, '0').toUpperCase()}`
    case 'user': return `user${n}`
    default: return null
  }
}

export function redact(text: string, opt: Options, terms: string[] = [], domains: string[] = []): Result {
  const hits = find(text, opt, terms, domains)
  const map = new Map<string, Item>()
  const perCat: Partial<Record<Cat, number>> = {}
  const spans: Result['spans'] = []
  let out = ''
  let pos = 0
  for (const h of hits) {
    const key = `${h.cat}\u0000${h.cat === 'host' || h.cat === 'email' || h.cat === 'term' ? h.value.toLowerCase() : h.value}`
    let item = map.get(key)
    if (!item) {
      const n = (perCat[h.cat] ?? 0) + 1
      perCat[h.cat] = n
      const tag = CATS.find((c) => c.key === h.cat)!.tag
      const placeholder = (opt.style === 'shape' && shape(h.cat, n, h.value)) || `[${tag}_${n}]`
      item = { placeholder, original: h.value, cat: h.cat, count: 0 }
      map.set(key, item)
    }
    item.count++
    out += text.slice(pos, h.start)
    spans.push({ start: out.length, end: out.length + item.placeholder.length, cat: h.cat, placeholder: item.placeholder })
    out += item.placeholder
    pos = h.end
  }
  out += text.slice(pos)
  const counts: Partial<Record<Cat, number>> = {}
  for (const it of map.values()) counts[it.cat] = (counts[it.cat] ?? 0) + it.count
  return { text: out, items: [...map.values()], spans, counts }
}

/** Put the originals back into an AI's reply. Longest placeholders first so [IP_12] isn't eaten by [IP_1]. */
export function restore(reply: string, items: Item[]): { text: string; restored: number } {
  let restored = 0
  const sorted = [...items].sort((a, b) => b.placeholder.length - a.placeholder.length)
  let text = reply
  for (const it of sorted) {
    const re = new RegExp(it.placeholder.startsWith('[') ? escapeRe(it.placeholder) : String.raw`(?<![\w.:-])${escapeRe(it.placeholder)}(?![\w:-]|\.\w)`, 'g')
    text = text.replace(re, () => { restored++; return it.original })
  }
  return { text, restored }
}

/** Capitalised word pairs and hostname-like codes left in the output: worth adding as your own terms. */
export function possibleNames(redacted: string): string[] {
  const stop = new Set(['The', 'This', 'That', 'When', 'Then', 'If', 'In', 'On', 'At', 'For', 'From', 'To', 'And', 'But', 'Error', 'Warning', 'Info', 'Event', 'Windows', 'Microsoft', 'Azure', 'Active', 'Directory', 'Event Viewer', 'Service', 'Server', 'Group', 'Policy', 'Get', 'Set', 'New', 'User', 'Id', 'Test', 'Remote', 'Source', 'Hi', 'Dear', 'Thanks', 'Regards', 'Kind', 'Best', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'])
  const seen = new Set<string>()
  for (const m of redacted.matchAll(/\b([A-Z][a-z]{1,15})\s([A-Z][a-z'-]{1,20})\b/g)) {
    if (stop.has(m[1]) || stop.has(m[2])) continue
    seen.add(`${m[1]} ${m[2]}`)
  }
  for (const m of redacted.matchAll(/\b(?:Hi|Dear|Thanks|Cheers|From|Regards),?\s+([A-Z][a-z]{2,15})\b/g)) seen.add(m[1])
  for (const m of redacted.matchAll(/\b[A-Z]{2,6}-?\d{2,5}[A-Z]?\b/g)) if (!/^(?:TLS|SHA|AES|RSA|UTF|ISO|RFC|HTTP|IPV|TCP|UDP|CVE|SMB|KB)/.test(m[0])) seen.add(m[0])
  return [...seen].slice(0, 12)
}

export const SAMPLE = `Hi team, Priya Shah here. Since the change last night, users on the Sunderland site can't reach the file server.

From LT-0458 (C:\\Users\\pshah\\Desktop):
  Test-NetConnection fs01.corp.contoso.com -Port 445
  ComputerName     : fs01.corp.contoso.com
  RemoteAddress    : 10.20.4.15
  SourceAddress    : 10.20.8.112
  TcpTestSucceeded : False

The firewall log shows deny from 10.20.8.112 to 10.20.4.15:445, rule "Block-SMB-Guest", MAC 3C:52:82:1A:9F:07.
The app's config still has:
  ConnectionString = "Server=sql02.corp.contoso.com;Database=Payroll;User Id=svc_payroll;Password=Spr1ng-Tide-2026!;"
  STORAGE = https://contosofiles.blob.core.windows.net/exports?sv=2024-11-04&sig=Xy7kQ2bLm9PqRt4vWz8aB3cD5eF6gH7iJ0kL1mN2oP3%3D
Tenant ID 5f6a7b8c-1d2e-4f3a-9b8c-7d6e5f4a3b2c, signed in as CONTOSO\\pshah (priya.shah@contoso.com).
GitHub token in the deploy script: ghp_A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8
Call me on 07700 900123 if you need anything. Thanks, Priya`
