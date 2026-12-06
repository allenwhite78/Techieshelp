import { CMDLET, IGNORE, SETTINGS, TYPE_LABEL, type Level, type PolicyType, type Setting } from './TeamsPolicy.data'

export type Policy = { identity: string; values: Record<string, string> }

const str = (v: unknown): string => (v === null || v === undefined ? '' : typeof v === 'boolean' ? (v ? 'True' : 'False') : Array.isArray(v) ? `{${v.map(str).join(', ')}}` : typeof v === 'object' ? JSON.stringify(v) : String(v))

/** Parse Format-List text output (blocks of "Name : Value") or ConvertTo-Json output. */
export function parse(text: string): Policy[] {
  const s = text.trim()
  if (!s) return []
  if (/^[[{]/.test(s)) {
    try {
      const j = JSON.parse(s) as unknown
      const arr = (Array.isArray(j) ? j : [j]) as Record<string, unknown>[]
      return arr.filter((o) => o && typeof o === 'object').map((o, i) => ({ identity: str(o.Identity) || `Policy ${i + 1}`, values: Object.fromEntries(Object.entries(o).filter(([k]) => !IGNORE.has(k.toLowerCase())).map(([k, v]) => [k, str(v)])) }))
    } catch { /* fall through to list format */ }
  }
  const out: Policy[] = []
  let cur: Policy | null = null
  let last = ''
  for (const line of s.split(/\r?\n/)) {
    if (!line.trim()) { last = ''; continue }
    const m = line.match(/^([A-Za-z][\w]*)\s*:\s?(.*)$/)
    if (m && !/^\s/.test(line)) {
      const [, k, v] = m
      if (k.toLowerCase() === 'identity' || !cur) {
        cur = { identity: k.toLowerCase() === 'identity' ? v.trim() : `Policy ${out.length + 1}`, values: {} }
        out.push(cur)
        if (k.toLowerCase() === 'identity') { last = ''; continue }
      }
      if (!IGNORE.has(k.toLowerCase())) { cur.values[k] = v.trim(); last = k } else last = ''
    } else if (cur && last && /^\s/.test(line)) {
      cur.values[last] = `${cur.values[last]} ${line.trim()}`.trim()
    }
  }
  return out.filter((p) => Object.keys(p.values).length)
}

export function detectType(policies: Policy[]): PolicyType {
  const keys = new Set(policies.flatMap((p) => Object.keys(p.values)))
  let best: PolicyType = 'meeting'
  let score = -1
  for (const t of Object.keys(SETTINGS) as PolicyType[]) {
    const n = SETTINGS[t].filter((x) => keys.has(x.name)).length
    if (n > score) { score = n; best = t }
  }
  return best
}

export const defOf = (type: PolicyType, name: string): Setting | undefined => SETTINGS[type].find((x) => x.name === name)
export const shortName = (identity: string) => identity.replace(/^Tag:/i, '')

export type Row = { name: string; def?: Setting; values: string[]; differs: boolean }
export function compare(policies: Policy[], type: PolicyType): Row[] {
  const order = SETTINGS[type].map((x) => x.name)
  const keys = [...new Set(policies.flatMap((p) => Object.keys(p.values)))]
  keys.sort((a, b) => {
    const ia = order.indexOf(a)
    const ib = order.indexOf(b)
    return (ia < 0 ? 1e4 : ia) - (ib < 0 ? 1e4 : ib) || a.localeCompare(b)
  })
  return keys.map((name) => {
    const values = policies.map((p) => p.values[name] ?? '')
    return { name, def: defOf(type, name), values, differs: new Set(values).size > 1 }
  })
}

export const describe = (def: Setting | undefined, v: string) => (def?.values && v in def.values ? def.values[v] : '')

export type Finding = { policy: string; setting: string; label: string; level: Level; msg: string; value: string; better?: string }
export function findings(policies: Policy[], type: PolicyType): Finding[] {
  const out: Finding[] = []
  for (const p of policies) for (const def of SETTINGS[type]) {
    const v = p.values[def.name]
    if (v === undefined) continue
    for (const a of def.advice ?? []) if (a.when(v)) out.push({ policy: p.identity, setting: def.name, label: def.label, level: a.level, msg: a.msg, value: v, better: a.better })
  }
  // Combined checks
  for (const p of policies) {
    const v = p.values
    if (type === 'meeting' && v.AllowCloudRecording === 'True' && v.ExplicitRecordingConsent === 'Disabled' && v.AllowTranscription === 'True') out.push({ policy: p.identity, setting: 'ExplicitRecordingConsent', label: 'Explicit recording consent', level: 'info', msg: 'Recording and transcription are on without explicit consent; in some countries and works councils, consent is required.', value: v.ExplicitRecordingConsent })
    if (type === 'meeting' && v.AutoAdmittedUsers === 'Everyone' && v.AllowAnonymousUsersToStartMeeting === 'True') out.push({ policy: p.identity, setting: 'AutoAdmittedUsers', label: 'Who can bypass the lobby', level: 'risk', msg: 'Together, these let anonymous people start and use meetings with no one from your organisation present, such as for meeting bombing or unmonitored use of your bridges.', value: 'Everyone + anonymous start' })
  }
  const rank: Record<Level, number> = { risk: 0, review: 1, info: 2 }
  return out.sort((a, b) => rank[a.level] - rank[b.level])
}

/** PowerShell value literal. */
export function psValue(v: string): string | null {
  if (/^true$/i.test(v)) return '$true'
  if (/^false$/i.test(v)) return '$false'
  if (/^-?\d+(\.\d+)?$/.test(v)) return v
  if (/^\{.*\}$/.test(v) || /^\[|^\{"/.test(v)) return null // collections need care: skip
  return `'${v.replace(/'/g, "''")}'`
}

/** Script that makes `target` match `reference` for the chosen settings (default: all that differ). */
export function alignScript(policies: Policy[], type: PolicyType, refIdx: number, targetIdx: number, onlyKnown = false): string {
  const ref = policies[refIdx]
  const tgt = policies[targetIdx]
  if (!ref || !tgt || refIdx === targetIdx) return ''
  const id = /^global$/i.test(tgt.identity) ? 'Global' : `'${shortName(tgt.identity).replace(/'/g, "''")}'`
  const lines: string[] = [`# Make ${tgt.identity} match ${ref.identity} (${TYPE_LABEL[type].toLowerCase()}).`, '# Requires the MicrosoftTeams module: Install-Module MicrosoftTeams; Connect-MicrosoftTeams', '']
  // Splatting keeps one setting per line with a comment, and avoids line-continuation mistakes.
  const params: string[] = []
  const skipped: string[] = []
  for (const k of Object.keys(ref.values)) {
    const rv = ref.values[k]
    if (tgt.values[k] === rv) continue
    if (onlyKnown && !defOf(type, k)) continue
    const lit = psValue(rv)
    if (lit === null || rv === '') { skipped.push(k); continue }
    const d = defOf(type, k)
    params.push(`  ${k} = ${lit}  # ${d ? `${d.label}: ` : ''}${tgt.values[k] ?? '(not set)'} -> ${rv}`)
  }
  if (!params.length) return [...lines, '# Nothing to change: the policies already match.'].join('\n') + '\n'
  lines.push('$settings = @{', ...params)
  lines.push('}', `Set-${CMDLET[type]} -Identity ${id} @settings`)
  if (skipped.length) lines.push('', `# Not included (lists or empty values; set these by hand): ${skipped.join(', ')}`)
  return lines.join('\n') + '\n'
}

/** Script that recreates a policy under a new name. */
export function cloneScript(policy: Policy, type: PolicyType, newName: string): string {
  const name = (newName.trim() || `${shortName(policy.identity)}-copy`).replace(/'/g, "''")
  const lines = [`# Create '${name}' with the same settings as ${policy.identity}.`, '# Requires the MicrosoftTeams module: Connect-MicrosoftTeams', '', `New-${CMDLET[type]} -Identity '${name}'`, '$settings = @{']
  const skipped: string[] = []
  for (const [k, v] of Object.entries(policy.values)) {
    const lit = psValue(v)
    if (lit === null || v === '') { skipped.push(k); continue }
    lines.push(`  ${k} = ${lit}`)
  }
  lines.push('}', `Set-${CMDLET[type]} -Identity '${name}' @settings`, '', `# Assign it: Grant-${CMDLET[type]} -PolicyName '${name}' -Identity user@contoso.com`, `#        or: New-CsGroupPolicyAssignment -GroupId <Entra group ID> -PolicyType Teams${type === 'meeting' ? 'Meeting' : type === 'messaging' ? 'Messaging' : 'Calling'}Policy -PolicyName '${name}' -Rank 1`)
  if (skipped.length) lines.push(`# Not included (lists or empty values): ${skipped.join(', ')}`)
  return lines.join('\n') + '\n'
}

const md = (s: string) => s.replace(/\|/g, '\\|')
export function toMarkdown(policies: Policy[], type: PolicyType, diffOnly: boolean): string {
  const rows = compare(policies, type).filter((r) => !diffOnly || r.differs)
  const out = [`# ${TYPE_LABEL[type]} comparison`, '', `| Setting | ${policies.map((p) => md(p.identity)).join(' | ')} |`, `| --- | ${policies.map(() => '---').join(' | ')} |`]
  for (const r of rows) out.push(`| ${r.def ? `${r.def.label} (\`${r.name}\`)` : `\`${r.name}\``} | ${r.values.map((v, i) => (r.differs && i > 0 && v !== r.values[0] ? `**${md(v)}**` : md(v))).join(' | ')} |`)
  const fs = findings(policies, type)
  if (fs.length) out.push('', '## Findings', '', ...fs.map((f) => `- **${f.level === 'risk' ? 'Risk' : f.level === 'review' ? 'Review' : 'Note'}** · ${f.policy} · ${f.label}: ${f.msg}${f.better ? ` Suggested: \`${f.better}\`.` : ''}`))
  return out.join('\n') + '\n'
}

const csvCell = (v: string) => (/[",\n\r]/.test(v) || /^[=+\-@]/.test(v) ? `"${(/^[=+\-@]/.test(v) ? "'" : '') + v.replace(/"/g, '""')}"` : v)
export function toCsv(policies: Policy[], type: PolicyType): string {
  const rows = [['Setting', 'Description', ...policies.map((p) => p.identity), 'Differs']]
  for (const r of compare(policies, type)) rows.push([r.name, r.def?.label ?? '', ...r.values, r.differs ? 'Yes' : 'No'])
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n'
}
