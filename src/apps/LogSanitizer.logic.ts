/**
 * Log & Config Sanitizer — pure logic. Replaces sensitive values with consistent tokens
 * (the same value always becomes the same token, so the log still makes sense).
 * Runs entirely in the browser; nothing here does I/O.
 */

export type Kind = 'secret' | 'email' | 'mac' | 'ipv6' | 'ipv4' | 'guid' | 'user' | 'term' | 'host'
export const KINDS: { kind: Kind; label: string; hint: string; token: string }[] = [
  { kind: 'secret', label: 'Secrets & keys', hint: 'Passwords, tokens, API keys, JWTs, AWS keys, SAS signatures, private keys', token: 'SECRET' },
  { kind: 'email', label: 'Email addresses & UPNs', hint: 'jane.doe@contoso.com', token: 'EMAIL' },
  { kind: 'ipv4', label: 'IPv4 addresses', hint: 'Keeps 0.0.0.0, 127.0.0.1 and subnet masks', token: 'IP' },
  { kind: 'ipv6', label: 'IPv6 addresses', hint: 'Keeps ::1', token: 'IPV6' },
  { kind: 'mac', label: 'MAC addresses', hint: 'aa:bb:cc:dd:ee:ff, aa-bb-…, aabb.ccdd.eeff', token: 'MAC' },
  { kind: 'host', label: 'Domain & host names', hint: 'FQDNs such as srv01.corp.contoso.com (keeps the list below)', token: 'HOST' },
  { kind: 'user', label: 'Usernames', hint: 'DOMAIN\\user and user=… / username: … values', token: 'USER' },
  { kind: 'guid', label: 'GUIDs', hint: 'Tenant, subscription and object IDs', token: 'GUID' },
  { kind: 'term', label: 'Your custom terms', hint: 'Company names, server names, project codes', token: 'TERM' },
]

export type Options = {
  kinds: Record<Kind, boolean>
  style: 'tokens' | 'redact'
  terms: string[]
  keepDomains: string[]
}

export const DEFAULT_KEEP = ['microsoft.com', 'windows.net', 'office.com', 'office365.com', 'azure.com', 'amazonaws.com', 'google.com', 'github.com', 'example.com', 'localhost']
export const MAX_INPUT = 5 * 1024 * 1024

const TLDS = 'com|net|org|io|co|uk|gov|edu|mil|int|info|biz|eu|de|fr|nl|ie|us|ca|au|nz|in|jp|cloud|app|dev|tech|local|lan|internal|corp|intranet|home|ad|domain|localdomain|priv|private|test|example'
const IPV4 = /(?<![\w.])(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?![\w.]*\d)/g
const IPV6 = /(?<![\w:.])(?:(?:[0-9a-f]{1,4}:){7}[0-9a-f]{1,4}|(?:[0-9a-f]{1,4}:){1,7}:(?:[0-9a-f]{1,4}(?::[0-9a-f]{1,4}){0,6})?|::(?:[0-9a-f]{1,4}(?::[0-9a-f]{1,4}){0,6})?)(?:%\w+)?(?![\w:])/gi
const MAC = /(?<![\w:-])(?:[0-9a-f]{2}([:-])(?:[0-9a-f]{2}\1){4}[0-9a-f]{2}|[0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4})(?![\w:-])/gi
const EMAIL = /(?<![\w.+-])[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+(?![\w-])/g
const GUID = /(?<![\w-])[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?![\w-])/gi
const FQDN = new RegExp(`(?<![\\w.@-])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+(?:${TLDS})(?![\\w-]|\\.[a-z0-9])`, 'gi')
const DOMAIN_USER = /(?<=^|[\s"'=(,:[])([A-Za-z][\w.-]{1,30})\\([A-Za-z][\w.$-]{0,63})(?![\\\w])/g
const KV_USER = /\b(user(?:name|\s?id)?|login|uid|account|samaccountname|upn)(\s*[:=]\s*)("?)([^\s"';,&]{2,128})\3/gi
const KV_HOST = /\b(server|host(?:name)?|data source|computer(?:name)?|machine(?:name)?|addr|address)(\s*[:=]\s*)("?)([A-Za-z][\w.-]{1,128})\3/gi

// Secrets — each regex has the secret part as the LAST capture group, or the whole match.
const SECRET_PATTERNS: { re: RegExp; group?: number }[] = [
  { re: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g },
  { re: /\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\b/g },
  { re: /\b(Bearer|Basic)(\s+)([A-Za-z0-9\-._~+/]{8,}=*)/g, group: 3 },
  { re: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g },
  { re: /\b(sig|signature|AccountKey|SharedAccessKey|client_secret|code_verifier)(=)([^;&\s"']+)/gi, group: 3 },
  {
    re: /\b(password|passwd|pwd|pass|secret|token|api[_-]?key|apikey|access[_-]?key|secret[_-]?key|client[_-]?secret|auth|private[_-]?key)(\s*[:=]\s*)("[^"]*"|'[^']*'|[^\s;,&"']+)/gi,
    group: 3,
  },
]

export type Result = { output: string; counts: Record<Kind, number>; mapping: { original: string; token: string; kind: Kind }[] }

const isMaskOrSpecial = (ip: string) =>
  ip === '0.0.0.0' || ip === '127.0.0.1' || ip === '255.255.255.255' ||
  /^(255\.){3}(0|128|192|224|240|248|252|254|255)$|^(255\.){2}(0|128|192|224|240|248|252|254)\.0$|^255\.(0|128|192|224|240|248|252|254)\.0\.0$|^(0|128|192|224|240|248|252|254)\.0\.0\.0$/.test(ip)

export function sanitize(input: string, opts: Options): Result {
  const counts = Object.fromEntries(KINDS.map((k) => [k.kind, 0])) as Record<Kind, number>
  const seen = new Map<string, string>()
  const perKind = new Map<Kind, number>()
  const mapping: Result['mapping'] = []
  const tokenName = (kind: Kind) => KINDS.find((k) => k.kind === kind)!.token

  const tok = (kind: Kind, original: string): string => {
    counts[kind]++
    if (opts.style === 'redact') return `[REDACTED-${tokenName(kind)}]`
    const key = `${kind}:${kind === 'host' || kind === 'email' || kind === 'user' || kind === 'term' ? original.toLowerCase() : original}`
    let t = seen.get(key)
    if (!t) {
      const n = (perKind.get(kind) ?? 0) + 1
      perKind.set(kind, n)
      t = `[${tokenName(kind)}-${n}]`
      seen.set(key, t)
      mapping.push({ original, token: t, kind })
    }
    return t
  }

  let s = input.slice(0, MAX_INPUT)
  const k = opts.kinds
  const keep = opts.keepDomains.map((d) => d.trim().toLowerCase()).filter(Boolean)
  const kept = (host: string) => keep.some((d) => host.toLowerCase() === d || host.toLowerCase().endsWith(`.${d}`))

  if (k.secret) {
    for (const { re, group } of SECRET_PATTERNS) {
      s = s.replace(re, (...m: string[]) => {
        if (!group) return tok('secret', m[0])
        const parts = m.slice(1, group + 1)
        const secret = parts[group - 1]
        if (!secret || /^\[[A-Z0-9-]+\]$/.test(secret)) return m[0]
        return parts.slice(0, group - 1).join('') + tok('secret', secret)
      })
    }
  }
  if (k.email) s = s.replace(EMAIL, (m) => (kept(m.split('@')[1]) ? m : tok('email', m)))
  if (k.mac) s = s.replace(MAC, (m) => tok('mac', m))
  if (k.ipv6) {
    s = s.replace(IPV6, (m) => {
      const groups = m.split(':').filter(Boolean).length
      if (m === '::1' || m === '::' || (groups < 3 && !m.startsWith('fe80'))) return m
      return tok('ipv6', m)
    })
  }
  if (k.ipv4) s = s.replace(IPV4, (m) => (isMaskOrSpecial(m) ? m : tok('ipv4', m)))
  if (k.guid) s = s.replace(GUID, (m) => tok('guid', m))
  if (k.user) {
    s = s.replace(DOMAIN_USER, (m, dom: string, user: string) => (/^(NT AUTHORITY|BUILTIN|NT SERVICE)$/i.test(dom) ? m : `${tok('user', `${dom}\\${user}`)}`))
    s = s.replace(KV_USER, (m, key: string, sep: string, q: string, val: string) => (/^\[[A-Z0-9-]+\]$/.test(val) ? m : `${key}${sep}${q}${tok('user', val)}${q}`))
  }
  if (k.host) {
    s = s.replace(FQDN, (m) => {
      if (/^\d+(\.\d+)+$/.test(m)) return m
      const d = keep.find((x) => m.toLowerCase() === x || m.toLowerCase().endsWith(`.${x}`))
      if (!d) return tok('host', m)
      // Allow-listed service domain: keep it, but hide a tenant-specific first label
      // (contosobackups.blob.core.windows.net -> [HOST-n].blob.core.windows.net)
      const extra = m.split('.').length - d.split('.').length
      if (extra < 2) return m
      const [first, ...rest] = m.split('.')
      return `${tok('host', first)}.${rest.join('.')}`
    })
    s = s.replace(KV_HOST, (m, key: string, sep: string, q: string, val: string) => (/^\[[A-Z0-9-]+\]/.test(val) || /^\d/.test(val) ? m : `${key}${sep}${q}${tok('host', val)}${q}`))
  }
  if (k.term) {
    const terms = opts.terms.map((t) => t.trim()).filter((t) => t.length >= 2).sort((a, b) => b.length - a.length)
    for (const t of terms) {
      const re = new RegExp(`(?<![\\w])${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w])`, 'gi')
      s = s.replace(re, (m) => tok('term', m))
    }
  }

  return { output: s, counts, mapping }
}

export const SAMPLE_LOG = `2026-11-30 02:14:07 INFO  Connecting to sql01.corp.contoso.com (10.20.4.15:1433) as CONTOSO\\svc-backup
2026-11-30 02:14:07 DEBUG ConnectionString=Server=sql01;Database=Payroll;User Id=svc-backup;Password=Summer2026!;
2026-11-30 02:14:08 WARN  Login failed for user 'jane.doe@contoso.com' from 203.0.113.42 (MAC 3c:22:fb:9a:10:7e)
2026-11-30 02:14:09 INFO  Tenant 72f988bf-86f1-41af-91ab-2d7cd011db47 token issued: eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJqYW5lIn0.c2lnbmF0dXJlLXZhbHVl
2026-11-30 02:14:10 INFO  Uploading to https://contosobackups.blob.core.windows.net/nightly?sv=2024-01-01&sig=Zm9vYmFyYmF6cXV4%3D
2026-11-30 02:14:11 ERROR Gateway fe80::1c2a:3bff:fe4d:5e6f%12 unreachable; subnet mask 255.255.255.0; retrying via 10.20.4.1
2026-11-30 02:14:12 INFO  AWS key AKIAIOSFODNN7EXAMPLE used by username=jdoe on host web-02.contoso.local
2026-11-30 02:14:13 INFO  Project Falcon nightly job finished for Contoso Ltd`
