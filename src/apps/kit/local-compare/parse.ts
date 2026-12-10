/**
 * Parsers for local DNS command output pasted into "What you see" (build-handoff-network-tools.md A.5).
 * Pure functions; the pasted text is parsed in memory and never leaves the page.
 *
 * Supported (English output):
 * - Windows PowerShell 5.1 and PowerShell 7: `Resolve-DnsName … | Format-List`, and the default table view
 * - nslookup on Windows (Microsoft nslookup) and on macOS/Linux (BIND nslookup)
 * - dig 9.16 and later with `+noall +answer +comments +stats`
 * Anything else is reported as unrecognised, with the exact command to run. We never guess.
 */
import { normValue, txtValue } from '../doh'

export type LocalFormat = 'powershell-list' | 'powershell-table' | 'nslookup-windows' | 'nslookup-bind' | 'dig' | 'unknown'
export type LocalRecord = { name: string; type: string; ttl?: number; value: string }
export type LocalResult = {
  format: LocalFormat
  /** The DNS server that answered, where the output shows it. */
  server?: string
  serverName?: string
  status: 'ok' | 'nxdomain' | 'servfail' | 'refused' | 'timeout' | 'empty'
  records: LocalRecord[]
  warnings: string[]
  /** dig only: authoritative answer flag. */
  aa?: boolean
}

export const MAX_PASTE = 64 * 1024
export const FORMAT_LABELS: Record<LocalFormat, string> = {
  'powershell-list': 'PowerShell Resolve-DnsName (list)',
  'powershell-table': 'PowerShell Resolve-DnsName (table)',
  'nslookup-windows': 'nslookup (Windows)',
  'nslookup-bind': 'nslookup (macOS / Linux)',
  dig: 'dig',
  unknown: 'Not recognised',
}

const unDot = (s: string) => s.replace(/\.$/, '').toLowerCase()
const rec = (name: string, type: string, value: string, ttl?: number): LocalRecord => ({ name: unDot(name), type, value: normValue(type, value), ...(ttl !== undefined && Number.isFinite(ttl) ? { ttl } : {}) })
const NON_ENGLISH = /Nicht autorisierende Antwort|Réponse ne faisant pas autorité|Respuesta no autoritativa|Risposta non autorevole|Niet-gezaghebbend antwoord|権限のない回答|Resposta não autoritativa|Nieautorytatywna odpowiedź/

export function detectFormat(text: string): LocalFormat {
  if (/^;; (->>HEADER<<-|ANSWER SECTION:|SERVER:|Got answer:)/m.test(text) || /^\S+\.\s+\d+\s+IN\s+[A-Z0-9]+\s+/m.test(text)) return 'dig'
  if (/^\s*Name\s*:\s.*$/m.test(text) && /^\s*Type\s*:\s*\w+/m.test(text) && /^\s*Section\s*:/m.test(text)) return 'powershell-list'
  if (/^Name\s+Type\s+TTL\s+Section\b/m.test(text)) return 'powershell-table'
  if (/^Address:\s+\S+#\d+\s*$/m.test(text) || /^\*\* server can't find/m.test(text) || /\tmail exchanger = \d+ /.test(text)) return 'nslookup-bind'
  if (/^Server:\s+/m.test(text) || /^\*\*\* .+ can't find /m.test(text) || /MX preference = \d+, mail exchanger = /.test(text)) return 'nslookup-windows'
  return 'unknown'
}

export function parseLocal(input: string): LocalResult {
  const text = input.slice(0, MAX_PASTE).replace(/\r\n?/g, '\n')
  const format = detectFormat(text)
  const base: LocalResult = { format, status: 'empty', records: [], warnings: [] }
  if (input.length > MAX_PASTE) base.warnings.push('Only the first 64 KB was read.')
  if (NON_ENGLISH.test(text)) {
    base.format = 'unknown'
    base.warnings.push('This output isn’t in English, so it can’t be read reliably. Run the PowerShell command instead: its field names are the same in every language.')
    return base
  }
  switch (format) {
    case 'dig':
      return parseDig(text, base)
    case 'powershell-list':
      return parsePsList(text, base)
    case 'powershell-table':
      return parsePsTable(text, base)
    case 'nslookup-windows':
      return parseNslookupWindows(text, base)
    case 'nslookup-bind':
      return parseNslookupBind(text, base)
    default:
      return base
  }
}

const finish = (r: LocalResult): LocalResult => {
  if (r.status === 'empty' && r.records.length) r.status = 'ok'
  return r
}

// ---------- dig ----------

function parseDig(text: string, r: LocalResult): LocalResult {
  const status = text.match(/status: ([A-Z]+)/)?.[1]
  if (status === 'NXDOMAIN') r.status = 'nxdomain'
  else if (status === 'SERVFAIL') r.status = 'servfail'
  else if (status === 'REFUSED') r.status = 'refused'
  else if (status === 'NOERROR') r.status = 'ok'
  if (/connection timed out; no servers could be reached/.test(text)) r.status = 'timeout'
  const flags = text.match(/^;; flags: ([a-z ]+);/m)?.[1]
  if (flags) r.aa = flags.split(' ').includes('aa')
  const server = text.match(/^;; SERVER: ([0-9a-fA-F.:]+)#\d+/m)
  if (server) r.server = server[1]
  let inAnswer = !/^;; ANSWER SECTION:/m.test(text) // +noall +answer without +comments has no header
  for (const line of text.split('\n')) {
    if (/^;; ANSWER SECTION:/.test(line)) { inAnswer = true; continue }
    if (/^;; (AUTHORITY|ADDITIONAL) SECTION:/.test(line)) { inAnswer = false; continue }
    if (!inAnswer || line.startsWith(';') || !line.trim()) continue
    const m = line.match(/^(\S+)\s+(\d+)\s+IN\s+([A-Z0-9]+)\s+(.*)$/)
    if (!m) continue
    if (m[3] === 'RRSIG' || m[3] === 'OPT') continue
    r.records.push(rec(m[1], m[3], m[3] === 'TXT' ? txtValue(m[4]) : m[4], Number(m[2])))
  }
  if (!status && !r.records.length) r.warnings.push('No answer section found. Run the dig command exactly as shown, including +comments.')
  return finish(r)
}

// ---------- PowerShell Resolve-DnsName | Format-List ----------

const PS_VALUE: Record<string, (f: Record<string, string>) => string | null> = {
  A: (f) => f.IPAddress ?? f.IP4Address ?? null,
  AAAA: (f) => f.IPAddress ?? f.IP6Address ?? null,
  CNAME: (f) => f.NameHost ?? null,
  NS: (f) => f.NameHost ?? null,
  PTR: (f) => f.NameHost ?? null,
  MX: (f) => (f.NameExchange ? `${f.Preference ?? 0} ${f.NameExchange}` : null),
  TXT: (f) => (f.Strings !== undefined ? f.Strings.replace(/^\{|\}$/g, '') : null),
  SRV: (f) => (f.NameTarget ? `${f.Priority ?? 0} ${f.Weight ?? 0} ${f.Port ?? 0} ${f.NameTarget}` : null),
  SOA: (f) => (f.PrimaryServer ? [f.PrimaryServer, f.NameAdministrator, f.SerialNumber, f.TimeToZoneRefresh, f.TimeToZoneFailureRetry, f.TimeToExpiration, f.DefaultTTL].join(' ') : null),
}

function psErrors(text: string, r: LocalResult) {
  if (/DNS name does not exist/i.test(text)) r.status = 'nxdomain'
  else if (/DNS server failure/i.test(text)) r.status = 'servfail'
  else if (/operation timed out|timeout period expired/i.test(text)) r.status = 'timeout'
  else if (/refused/i.test(text) && /Resolve-DnsName/.test(text)) r.status = 'refused'
}

function parsePsList(text: string, r: LocalResult): LocalResult {
  psErrors(text, r)
  const blocks = text.split(/\n\s*\n/)
  for (const block of blocks) {
    const f: Record<string, string> = {}
    let last = ''
    for (const line of block.split('\n')) {
      const m = line.match(/^(\w+)\s*:\s?(.*)$/)
      if (m) {
        last = m[1]
        f[last] = m[2].trim()
      } else if (last && /^\s{2,}\S/.test(line)) {
        f[last] += line.trim() // wrapped long value
      }
    }
    if (!f.Name || !f.Type) continue
    if (f.Section && f.Section !== 'Answer') continue
    const get = PS_VALUE[f.Type]
    const value = get ? get(f) : null
    if (value === null || value === undefined) continue
    r.records.push(rec(f.Name, f.Type, value, f.TTL !== undefined ? Number(f.TTL) : undefined))
  }
  if (!r.records.length && r.status === 'empty') r.warnings.push('No answer records found in this output.')
  return finish(r)
}

// ---------- PowerShell default table ----------

function parsePsTable(text: string, r: LocalResult): LocalResult {
  psErrors(text, r)
  const lines = text.split('\n')
  for (let i = 0; i < lines.length; i++) {
    if (!/^Name\s+Type\s+TTL\s+Section\b/.test(lines[i])) continue
    const header = lines[i]
    const dashes = lines[i + 1] ?? ''
    if (!/^-+(\s+-+)+/.test(dashes)) continue
    // column starts come from the dashed underline
    const cols: { name: string; start: number }[] = []
    for (const m of dashes.matchAll(/-+/g)) cols.push({ name: header.slice(m.index!, m.index! + m[0].length).trim() || header.slice(m.index!).trim().split(/\s+/)[0], start: m.index! })
    for (let j = i + 2; j < lines.length && lines[j].trim(); j++) {
      const line = lines[j]
      const f: Record<string, string> = {}
      cols.forEach((c, k) => {
        const end = k + 1 < cols.length ? cols[k + 1].start : line.length
        f[c.name] = line.slice(c.start, end).trim()
      })
      if (Object.values(f).some((v) => v.endsWith('...') || v.endsWith('…'))) {
        r.warnings.push('Some values are cut off in table view. Add | Format-List to the command to see them in full.')
        continue
      }
      if (f.Section && f.Section !== 'Answer') continue
      const get = PS_VALUE[f.Type]
      const value = get ? get(f) : null
      if (value === null || value === undefined || !f.Name) continue
      r.records.push(rec(f.Name, f.Type, value, f.TTL ? Number(f.TTL) : undefined))
    }
    i += 1
  }
  if (!r.records.length && r.status === 'empty') r.warnings.push('No answer rows found. Add | Format-List to the command and paste that instead.')
  return finish(r)
}

// ---------- nslookup (Windows) ----------

function serverLines(text: string, r: LocalResult) {
  const s = text.match(/^Server:\s+(.+)$/m)?.[1]?.trim()
  const a = text.match(/^Address:\s+([0-9a-fA-F.:]+)(?:#\d+)?\s*$/m)?.[1]
  if (s && s !== 'UnKnown' && !/^[0-9a-fA-F.:]+$/.test(s)) r.serverName = s.replace(/\.$/, '')
  if (a) r.server = a
  else if (s && /^[0-9a-fA-F.:]+$/.test(s)) r.server = s
}

function parseNslookupWindows(text: string, r: LocalResult): LocalResult {
  serverLines(text, r)
  if (/can't find .+: Non-existent domain/.test(text)) r.status = 'nxdomain'
  else if (/can't find .+: Server failed/.test(text)) r.status = 'servfail'
  else if (/can't find .+: Query refused/.test(text)) r.status = 'refused'
  else if (/DNS request timed out/.test(text) && !/^Name:/m.test(text)) r.status = 'timeout'
  // skip the server block (first two lines)
  const body = text.replace(/^Server:.*\nAddress:.*\n/m, '')
  const lines = body.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    let m: RegExpMatchArray | null
    if ((m = line.match(/^(\S+)\s+MX preference = (\d+), mail exchanger = (\S+)/))) r.records.push(rec(m[1], 'MX', `${m[2]} ${m[3]}`))
    else if ((m = line.match(/^(\S+)\s+nameserver = (\S+)/))) r.records.push(rec(m[1], 'NS', m[2]))
    else if ((m = line.match(/^(\S+)\s+canonical name = (\S+)/))) r.records.push(rec(m[1], 'CNAME', m[2]))
    else if ((m = line.match(/^(\S+)\s+name = (\S+)/))) r.records.push(rec(m[1], 'PTR', m[2]))
    else if ((m = line.match(/^(\S+)\s+AAAA IPv6 address = (\S+)/))) r.records.push(rec(m[1], 'AAAA', m[2]))
    else if ((m = line.match(/^(\S+)\s+internet address = (\S+)/))) r.records.push(rec(m[1], 'A', m[2]))
    else if ((m = line.match(/^(\S+)\s+text =\s*$/))) {
      // following indented lines hold one or more quoted strings; blank lines may separate them
      const name = m[1]
      const parts: string[] = []
      let j = i + 1
      while (j < lines.length && (lines[j].trim() === '' || /^\s+"/.test(lines[j]))) {
        if (lines[j].trim()) parts.push(lines[j].trim())
        else if (parts.length && !/^\s+"/.test(lines[j + 1] ?? '')) break
        j++
      }
      if (parts.length) r.records.push(rec(name, 'TXT', txtValue(parts.join(' '))))
      i = j - 1
    } else if ((m = line.match(/^(\S+)\s*$/)) && /^\s+primary name server = /.test(lines[i + 1] ?? '')) {
      const f: Record<string, string> = {}
      let j = i + 1
      while (j < lines.length && /^\s+\S/.test(lines[j])) {
        const kv = lines[j].match(/^\s+(.+?)\s*=\s*(\S+)/)
        if (kv) f[kv[1]] = kv[2]
        j++
      }
      const refresh = (f.refresh ?? '').split(' ')[0]
      r.records.push(rec(m[1], 'SOA', [f['primary name server'], f['responsible mail addr'], f.serial, refresh, (f.retry ?? '').split(' ')[0], (f.expire ?? '').split(' ')[0], (f['default TTL'] ?? '').split(' ')[0]].join(' ')))
      i = j - 1
    }
  }
  // "Name: / Address(es): / Aliases:" block, used for A and AAAA lookups
  const block = body.match(/^Name:\s+(\S+)\n((?:Address(?:es)?:.*\n?(?:\s{2,}\S.*\n?)*))(Aliases:\s+.*\n?(?:\s{2,}\S.*\n?)*)?/m)
  if (block) {
    const addrs = block[2].replace(/^Address(?:es)?:/, '').split(/\s+/).filter(Boolean)
    for (const a of addrs) r.records.push(rec(block[1], a.includes(':') ? 'AAAA' : 'A', a))
    if (block[3]) {
      const aliases = block[3].replace(/^Aliases:/, '').split(/\s+/).filter(Boolean)
      // Windows lists aliases from the queried name down the chain; each alias points at the next, the last at Name
      const chain = [...aliases, block[1]]
      for (let k = 0; k < aliases.length; k++) r.records.push(rec(chain[k], 'CNAME', chain[k + 1]))
    }
  }
  if (!r.records.length && r.status === 'empty') r.warnings.push('No answer found in this output. Check the command and paste everything it printed.')
  return finish(r)
}

// ---------- nslookup (BIND, macOS / Linux) ----------

function parseNslookupBind(text: string, r: LocalResult): LocalResult {
  serverLines(text, r)
  if (/server can't find .+: NXDOMAIN/.test(text)) r.status = 'nxdomain'
  else if (/server can't find .+: SERVFAIL/.test(text)) r.status = 'servfail'
  else if (/server can't find .+: REFUSED/.test(text)) r.status = 'refused'
  else if (/connection timed out; no servers could be reached/.test(text)) r.status = 'timeout'
  const body = text.replace(/^Server:.*\nAddress:.*\n/m, '')
  const lines = body.split('\n')
  let lastName = ''
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    let m: RegExpMatchArray | null
    if ((m = line.match(/^(\S+)\s+mail exchanger = (\d+) (\S+)/))) r.records.push(rec(m[1], 'MX', `${m[2]} ${m[3]}`))
    else if ((m = line.match(/^(\S+)\s+nameserver = (\S+)/))) r.records.push(rec(m[1], 'NS', m[2]))
    else if ((m = line.match(/^(\S+)\s+canonical name = (\S+)/))) r.records.push(rec(m[1], 'CNAME', m[2]))
    else if ((m = line.match(/^(\S+)\s+name = (\S+)/))) r.records.push(rec(m[1], 'PTR', m[2]))
    else if ((m = line.match(/^(\S+)\s+text = (".*)$/))) r.records.push(rec(m[1], 'TXT', txtValue(m[2])))
    else if ((m = line.match(/^(\S+)\s+has AAAA address (\S+)/))) r.records.push(rec(m[1], 'AAAA', m[2]))
    else if ((m = line.match(/^Name:\s+(\S+)/))) lastName = m[1]
    else if ((m = line.match(/^Address:\s+([0-9a-fA-F.:]+)\s*$/)) && lastName) r.records.push(rec(lastName, m[1].includes(':') ? 'AAAA' : 'A', m[1]))
    else if ((m = line.match(/^(\S+)\s*$/)) && /^\s+origin = /.test(lines[i + 1] ?? '')) {
      const f: Record<string, string> = {}
      let j = i + 1
      while (j < lines.length && /^\s+\S/.test(lines[j])) {
        const kv = lines[j].match(/^\s+(.+?) = (\S+)/)
        if (kv) f[kv[1]] = kv[2]
        j++
      }
      r.records.push(rec(m[1], 'SOA', [f.origin, f['mail addr'], f.serial, f.refresh, f.retry, f.expire, f.minimum].join(' ')))
      i = j - 1
    }
  }
  if (!r.records.length && r.status === 'empty') r.warnings.push('No answer found in this output. Check the command and paste everything it printed.')
  return finish(r)
}

// ---------- commands ----------

export type Os = 'powershell' | 'cmd' | 'unix'
export const OS_LABELS: Record<Os, string> = { powershell: 'Windows (PowerShell)', cmd: 'Windows (Command Prompt)', unix: 'macOS / Linux' }

const safeArg = (s: string) => s.replace(/[^A-Za-z0-9._:*-]/g, '')

/** The exact command to run locally. `server` adds "ask a specific DNS server". */
export function localCommand(os: Os, name: string, type: string, server?: string): string {
  const n = safeArg(name)
  const t = safeArg(type).toUpperCase()
  const s = server ? safeArg(server) : ''
  if (os === 'powershell') return `Resolve-DnsName ${n} -Type ${t}${s ? ` -Server ${s}` : ''} | Format-List`
  if (os === 'cmd') return `nslookup -type=${t} ${n}${s ? ` ${s}` : ''}`
  return `dig ${s ? `@${s} ` : ''}${n} ${t} +noall +answer +comments +stats`
}
