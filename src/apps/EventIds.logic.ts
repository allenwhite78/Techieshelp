import { EVENTS, FAILURE_CODES, KERBEROS_CODES, LOGON_TYPES, type Ev } from './EventIds.data'

export const key = (e: Ev) => `${e.log}:${e.id}`

export function search(q: string, tag = ''): Ev[] {
  const t = q.toLowerCase().trim()
  const pool = tag ? EVENTS.filter((e) => e.tags.includes(tag)) : EVENTS
  if (!t) return pool
  if (/^\d+$/.test(t)) return pool.filter((e) => String(e.id).startsWith(t)).sort((a, b) => String(a.id).length - String(b.id).length || a.id - b.id)
  const words = t.split(/\s+/)
  return pool.filter((e) => words.every((w) => `${e.id} ${e.title} ${e.meaning} ${e.watch ?? ''} ${e.log} ${e.provider ?? ''} ${e.tags.join(' ')}`.toLowerCase().includes(w)))
}

/** Look up a status code from 4625, 4776 or 4771, with or without 0x and in any case. */
export function explainCode(code: string): string | null {
  const c = code.trim()
  if (!c) return null
  const norm = c.toLowerCase().startsWith('0x') ? c : `0x${c}`
  const up = `0x${norm.slice(2).toUpperCase()}`
  if (FAILURE_CODES[up]) return FAILURE_CODES[up]
  const short = `0x${parseInt(norm.slice(2), 16).toString(16).toUpperCase()}`
  if (KERBEROS_CODES[short]) return KERBEROS_CODES[short]
  if (/^\d+$/.test(c) && LOGON_TYPES[Number(c)]) return `Logon type ${c}: ${LOGON_TYPES[Number(c)]}`
  return null
}

export type QueryOpts = { hours: number; computer: string; max: number }

/** Group the chosen events by log, since each query reads one log. */
function byLog(evs: Ev[]): Map<string, number[]> {
  const m = new Map<string, number[]>()
  for (const e of evs) m.set(e.log, [...(m.get(e.log) ?? []), e.id])
  return m
}
const psq = (s: string) => `'${s.replace(/'/g, "''")}'`

export function powershell(evs: Ev[], o: QueryOpts): string {
  if (!evs.length) return ''
  const L = ['# Run in an elevated PowerShell (the Security log needs admin rights)', `$since = (Get-Date).AddHours(-${o.hours})`]
  for (const [log, ids] of byLog(evs)) {
    L.push('',
      `Get-WinEvent -FilterHashtable @{ LogName = ${psq(log)}; Id = ${ids.join(', ')}; StartTime = $since }${o.computer ? ` -ComputerName ${psq(o.computer)}` : ''} -MaxEvents ${o.max} -ErrorAction SilentlyContinue |`,
      "  Select-Object TimeCreated, Id, MachineName, @{n='Summary';e={($_.Message -split \"`n\")[0]}} |",
      '  Format-Table -AutoSize -Wrap')
  }
  if (evs.some((e) => e.id === 4625 || e.id === 4624)) L.push('',
    '# Logon events with the useful fields pulled out of the XML',
    `Get-WinEvent -FilterHashtable @{ LogName = 'Security'; Id = ${evs.filter((e) => e.id === 4624 || e.id === 4625).map((e) => e.id).join(', ')}; StartTime = $since } -MaxEvents ${o.max} | ForEach-Object {`,
    '  $x = [xml]$_.ToXml(); $d = @{}; $x.Event.EventData.Data | ForEach-Object { $d[$_.Name] = $_.\'#text\' }',
    "  [pscustomobject]@{ Time = $_.TimeCreated; Id = $_.Id; User = \"$($d.TargetDomainName)\\$($d.TargetUserName)\"; LogonType = $d.LogonType; Source = $d.IpAddress; Workstation = $d.WorkstationName; Status = $d.Status; SubStatus = $d.SubStatus }",
    '} | Format-Table -AutoSize')
  return L.join('\n')
}

/** XPath for Event Viewer “Filter Current Log → XML” or a custom view. */
export function xpath(evs: Ev[], o: QueryOpts): string {
  if (!evs.length) return ''
  const ms = o.hours * 3600 * 1000
  const L = ['<QueryList>']
  let i = 0
  for (const [log, ids] of byLog(evs)) {
    L.push(`  <Query Id="${i++}" Path="${log}">`, `    <Select Path="${log}">*[System[(${ids.map((id) => `EventID=${id}`).join(' or ')}) and TimeCreated[timediff(@SystemTime) &lt;= ${ms}]]]</Select>`, '  </Query>')
  }
  L.push('</QueryList>')
  return L.join('\n')
}

/** KQL for Microsoft Sentinel / Log Analytics (SecurityEvent for the Security log, Event for the others). */
export function kql(evs: Ev[], o: QueryOpts): string {
  if (!evs.length) return ''
  const sec = evs.filter((e) => e.log === 'Security').map((e) => e.id)
  const other = byLog(evs.filter((e) => e.log !== 'Security'))
  const parts: string[] = []
  if (sec.length) parts.push(['SecurityEvent', `| where TimeGenerated > ago(${o.hours}h)`, `| where EventID in (${sec.join(', ')})`, ...(o.computer ? [`| where Computer startswith "${o.computer.replace(/"/g, '')}"`] : []), '| summarize Count = count() by EventID, Activity, Computer, Account', '| order by Count desc'].join('\n'))
  for (const [log, ids] of other) parts.push(['Event', `| where TimeGenerated > ago(${o.hours}h)`, `| where EventLog == "${log}" and EventID in (${ids.join(', ')})`, ...(o.computer ? [`| where Computer startswith "${o.computer.replace(/"/g, '')}"`] : []), '| project TimeGenerated, Computer, EventID, Source, RenderedDescription'].join('\n'))
  return parts.join('\n\n// ----\n\n')
}
