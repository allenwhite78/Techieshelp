/** Regex tester helpers: pattern library, a plain-English explainer and match collection. */

export type Pattern = { name: string; pattern: string; flags: string; sample: string; note?: string }

export const LIBRARY: Pattern[] = [
  { name: 'IPv4 address', pattern: String.raw`\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b`, flags: 'g', sample: 'Accepted from 10.0.12.7 and 192.168.1.254, rejected 999.1.1.1' },
  { name: 'IPv4 CIDR', pattern: String.raw`\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\/(?:3[0-2]|[12]?\d)\b`, flags: 'g', sample: 'Allow 10.0.0.0/16 and 172.16.4.0/22' },
  { name: 'IPv6 address (common forms)', pattern: String.raw`(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|(?:[0-9a-fA-F]{1,4}:){1,7}:|(?:[0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|::(?:[0-9a-fA-F]{1,4}:){0,5}[0-9a-fA-F]{1,4}|::`, flags: 'g', sample: 'src=2001:db8::8a2e:370:7334 dst=fe80::1 gw=::', note: 'Doesn’t cover every compressed form; use a parser for validation.' },
  { name: 'MAC address', pattern: String.raw`\b(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b|\b(?:[0-9A-Fa-f]{4}\.){2}[0-9A-Fa-f]{4}\b`, flags: 'g', sample: 'Port 3: 00:1A:2B:3C:4D:5E, port 7: 001a.2b3c.4d5f' },
  { name: 'GUID / UUID', pattern: String.raw`\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\b`, flags: 'g', sample: 'CorrelationId: 3fa85f64-5717-4562-b3fc-2c963f66afa6' },
  { name: 'Email / UPN', pattern: String.raw`\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b`, flags: 'g', sample: 'Sign-in failed for jane.doe@contoso.com from svc_backup@corp.example.org' },
  { name: 'FQDN / hostname', pattern: String.raw`\b(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}\b`, flags: 'g', sample: 'Resolving mail.contoso.com via dc01.corp.local' },
  { name: 'ISO 8601 timestamp', pattern: String.raw`\b\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?\b`, flags: 'g', sample: '2026-12-04T10:53:01.123Z ERROR timeout; retry at 2026-12-04 10:54:00+01:00' },
  { name: 'syslog timestamp', pattern: String.raw`^(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) [ \d]\d \d{2}:\d{2}:\d{2}`, flags: 'gm', sample: 'Dec  4 10:53:01 web01 sshd[812]: Accepted publickey\nDec 14 09:01:00 web02 cron[1]: job started' },
  { name: 'Windows SID', pattern: String.raw`\bS-1-\d+(?:-\d+)+\b`, flags: 'g', sample: 'Account: S-1-5-21-3623811015-3361044348-30300820-1013 (S-1-5-18 is SYSTEM)' },
  { name: 'URL', pattern: String.raw`https?:\/\/[^\s"'<>]+`, flags: 'g', sample: 'See https://learn.microsoft.com/en-us/ and http://intranet/wiki?page=1' },
  { name: 'Windows / UNC path', pattern: String.raw`(?:[A-Za-z]:\\|\\\\[\w.-]+\\)[^\s"'<>|?*]+`, flags: 'g', sample: 'Copied C:\\Temp\\setup.log to \\\\fs01\\share\\logs\\setup.log' },
  { name: 'Hash (MD5 / SHA-1 / SHA-256)', pattern: String.raw`\b(?:[a-fA-F0-9]{64}|[a-fA-F0-9]{40}|[a-fA-F0-9]{32})\b`, flags: 'g', sample: 'sha256=e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' },
  { name: 'AWS ARN', pattern: String.raw`\barn:aws[a-z-]*:[a-z0-9-]+:[a-z0-9-]*:\d{0,12}:[\w+=,.@\/:-]+`, flags: 'g', sample: 'Role arn:aws:iam::123456789012:role/Admin assumed; bucket arn:aws:s3:::logs-bucket' },
  { name: 'Azure resource ID', pattern: String.raw`\/subscriptions\/[0-9a-f-]{36}\/resourceGroups\/[\w.()-]+\/providers\/[\w.]+\/[\w./-]+`, flags: 'gi', sample: '/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/rg-prod/providers/Microsoft.Compute/virtualMachines/vm01' },
  { name: 'HTTP status in access log', pattern: String.raw`"\s(?<status>[45]\d{2})\s`, flags: 'g', sample: '1.2.3.4 - - [04/Dec/2026:10:53:01 +0000] "GET /api HTTP/1.1" 503 12\n5.6.7.8 - - [04/Dec/2026:10:53:02 +0000] "GET / HTTP/1.1" 200 512', note: 'Uses a named group (?<status>…).' },
]

/** Plain-English notes for the constructs in a pattern (not a full parser). */
export function explain(pattern: string): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  const add = (k: string, v: string) => { if (!seen.has(k)) { seen.add(k); out.push(v) } }
  const rules: [RegExp, string, string][] = [
    [/\\b/, '\\b', '\\b: a word boundary (start or end of a word)'],
    [/\\d/, '\\d', '\\d: any digit 0–9'],
    [/\\w/, '\\w', '\\w: a letter, digit or underscore'],
    [/\\s/, '\\s', '\\s: any whitespace (space, tab, newline)'],
    [/(^|[^\\])\./, '.', '. : any single character except a newline'],
    [/(^|[^\\[])\^/, '^', '^ : start of the text (or of each line with the m flag)'],
    [/\$/, '$', '$ : end of the text (or of each line with the m flag)'],
    [/\(\?:/, '(?:', '(?: … ): a group that isn’t captured'],
    [/\(\?<[A-Za-z]/, '(?<n>', '(?<name> … ): a named capturing group'],
    [/\(\?[=!]/, '(?=', '(?= … ) / (?! … ): look-ahead, checks without consuming'],
    [/\(\?<[=!]/, '(?<=', '(?<= … ) / (?<! … ): look-behind'],
    [/(^|[^\\])\((?!\?)/, '(', '( … ): a capturing group: its text is shown under each match'],
    [/\[\^/, '[^', '[^ … ]: any character NOT in the set'],
    [/(^|[^\\])\[(?!\^)/, '[', '[ … ]: any one character in the set'],
    [/\{\d+,?\d*\}/, '{n}', '{n,m}: repeat the previous item n to m times'],
    [/(^|[^\\])\+/, '+', '+ : one or more of the previous item'],
    [/(^|[^\\(])\*/, '*', '* : zero or more of the previous item'],
    [/(^|[^\\(])\?(?![:=!<])/, '?', '? : optional, or makes + and * lazy when it follows them'],
    [/(^|[^\\])\|/, '|', '| : either the part before or the part after'],
  ]
  for (const [re, k, v] of rules) if (re.test(pattern)) add(k, v)
  if (/(\([^)]*[+*][^)]*\))[+*]/.test(pattern)) out.push('⚠ A repeated group that itself repeats (like (a+)+) can take exponential time on some inputs.')
  return out
}

export const FLAG_HELP: Record<string, string> = {
  g: 'global: find every match',
  i: 'ignore case',
  m: 'multi-line: ^ and $ match at each line',
  s: 'dotAll: . also matches newlines',
  u: 'unicode',
  y: 'sticky',
}

export type Match = { index: number; text: string; groups: (string | undefined)[]; named?: Record<string, string | undefined> }

/** Run a regex and collect matches (capped). Throws on an invalid pattern. */
export function collect(pattern: string, flags: string, text: string, max = 1000): { matches: Match[]; capped: boolean } {
  const f = flags.includes('g') ? flags : flags + 'g'
  const re = new RegExp(pattern, f)
  const matches: Match[] = []
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) && matches.length < max) {
    matches.push({ index: m.index, text: m[0], groups: m.slice(1), named: m.groups ? { ...m.groups } : undefined })
    if (m[0] === '') re.lastIndex++
  }
  return { matches, capped: matches.length >= max }
}

export function cleanFlags(f: string): string {
  return [...new Set(f.replace(/[^gimsuy]/g, '').split(''))].join('')
}
