import { CE, ISO, LEVELS, POLICIES, type CeControl, type Clause, type Policy, type Profile } from './SecurityPolicy.data'

export type Pack = { profile: Profile; included: string[]; excluded: string[]; extra: Record<string, string> }

export const active = (cl: Clause, pack: Pack) => !pack.excluded.includes(cl.id) && (!cl.when || cl.when(pack.profile))
export const policiesIn = (pack: Pack) => POLICIES.filter((p) => pack.included.includes(p.id))

const esc = (s: string) => s.replace(/\|/g, '\\|')
const addMonths = (date: string, n: number) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return ''
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() + n)
  return d.toISOString().slice(0, 10)
}
export const reviewDate = (p: Profile) => addMonths(p.effective, p.reviewMonths)

/** One policy as Markdown, with numbered clauses and control references. */
export function renderPolicy(policy: Policy, pack: Pack, opts: { refs: boolean } = { refs: true }): string {
  const p = pack.profile
  const n = POLICIES.findIndex((x) => x.id === policy.id) + 1
  const out = [`# ${policy.title}`, '', `| | |`, `| --- | --- |`, `| Organisation | ${esc(p.org)} |`, `| Version | ${esc(p.version)} |`, `| Owner | ${esc(p.owner)} |`, `| Approved by | ${esc(p.approver)} |`, `| Effective from | ${p.effective} |`, `| Next review | ${reviewDate(p)} |`, '', '## Purpose', '', policy.purpose(p), '']
  out.push('## Scope', '', policy.scope ? policy.scope(p) : `This policy applies to everyone covered by the ${p.org} Information Security Policy: employees, contractors, temporary staff and third parties using ${p.org} information or systems.`, '')
  let s = 0
  for (const sec of policy.sections) {
    const cls = sec.clauses.filter((cl) => active(cl, pack))
    if (!cls.length) continue
    s++
    out.push(`## ${s}. ${sec.title}`, '')
    cls.forEach((cl, i) => out.push(`${n}.${s}.${i + 1} ${cl.text(p)}${opts.refs ? ` _(${[...cl.iso.map((x) => `A.${x}`), ...(cl.ce ?? []).map((k) => `CE: ${CE[k]}`)].join('; ')})_` : ''}`, ''))
  }
  if (policy.id === 'data') {
    out.push('## Classification levels', '', '| Level | What it covers | Email and sharing | Storage | Disposal |', '| --- | --- | --- | --- | --- |')
    for (const l of LEVELS[p.scheme]) out.push(`| **${l.name}** | ${l.desc} | ${l.email} | ${l.store} | ${l.dispose} |`)
    out.push('')
  }
  const extra = pack.extra[policy.id]?.trim()
  if (extra) out.push(`## ${s + 1}. Additional requirements`, '', extra, '')
  out.push('## Questions', '', `Ask ${p.serviceDesk} or email ${p.contact}.`, '')
  return out.join('\n')
}

export function renderPack(pack: Pack, opts = { refs: true }): string {
  const p = pack.profile
  const ps = policiesIn(pack)
  const head = [`# ${p.org} information security policies`, '', `Version ${p.version} · effective ${p.effective} · next review ${reviewDate(p)} · owner: ${p.owner}`, '', '## Contents', '', ...ps.map((x, i) => `${i + 1}. ${x.title}`), '']
  return [...head, ...ps.map((x) => renderPolicy(x, pack, opts).replace(/^# /, '---\n\n# '))].join('\n')
}

export type Finding = { level: 'fail' | 'warn' | 'info'; area: string; msg: string; ce?: CeControl }

/** Consistency and good-practice checks, including Cyber Essentials (v3.2) requirements. */
export function checks(pack: Pack): Finding[] {
  const p = pack.profile
  const f: Finding[] = []
  const inc = (id: string) => pack.included.includes(id)
  const on = (id: string) => POLICIES.some((x) => inc(x.id) && x.sections.some((s) => s.clauses.some((cl) => cl.id === id && active(cl, pack))))
  // Cyber Essentials
  if (p.mfa === 'none') f.push({ level: 'fail', area: 'Authentication', ce: 'access', msg: 'Cyber Essentials requires MFA for all users of cloud services wherever the service offers it.' })
  else if (p.mfa === 'remote-admin') f.push({ level: 'fail', area: 'Authentication', ce: 'access', msg: 'MFA only for admins and remote access isn’t enough: Cyber Essentials requires MFA for every user of cloud services, including from the office.' })
  if (p.pwMin < 8) f.push({ level: 'fail', area: 'Passwords', ce: 'access', msg: `A ${p.pwMin}-character minimum is below the Cyber Essentials minimum of 8.` })
  else if (p.mfa !== 'all' && p.pwMin < 12 && !p.blocklist) f.push({ level: 'fail', area: 'Passwords', ce: 'access', msg: 'Without MFA, Cyber Essentials needs passwords of at least 12 characters, or at least 8 with automatic blocking of common passwords.' })
  if (p.lockout <= 0 || p.lockout > 10) f.push({ level: 'fail', area: 'Passwords', ce: 'access', msg: p.lockout <= 0 ? 'No lockout or throttling: Cyber Essentials requires protection against brute force, such as locking after no more than 10 attempts.' : `Locking after ${p.lockout} attempts is too many: Cyber Essentials allows no more than 10.` })
  if (p.patchDays > 14) f.push({ level: 'fail', area: 'Patching', ce: 'updates', msg: `Critical and high-risk updates within ${p.patchDays} days is too slow: Cyber Essentials requires 14 days.` })
  if (!p.adminSeparate) f.push({ level: 'fail', area: 'Admin accounts', ce: 'access', msg: 'Cyber Essentials requires separate administrator accounts that aren’t used for email or web browsing.' })
  if (p.pinMin < 6) f.push({ level: 'fail', area: 'Devices', ce: 'config', msg: `A ${p.pinMin}-character device PIN is below the Cyber Essentials minimum of 6 (or use biometrics).` })
  if (p.byod !== 'none' && p.byod !== 'web') f.push({ level: 'info', area: 'BYOD', ce: 'config', msg: 'Personal devices that access company data are in scope for Cyber Essentials (except phones used only for MFA or calls), so they must meet the same requirements.' })
  if (p.byod === 'web') f.push({ level: 'info', area: 'BYOD', msg: 'Web-only access keeps personal devices out of Cyber Essentials scope only if no company data can be downloaded or synced: enforce it with Conditional Access or context-aware access.' })
  // Good practice
  if (p.mfa !== 'none' && p.mfaMethod === 'sms') f.push({ level: 'warn', area: 'Authentication', msg: 'Text message codes can be intercepted or SIM-swapped. NCSC recommends authenticator apps, and phishing-resistant MFA for admins.' })
  if (p.expiryDays > 0 && p.expiryDays < 365) f.push({ level: 'warn', area: 'Passwords', msg: `Forcing a change every ${p.expiryDays} days leads to weaker, predictable passwords. NCSC and NIST SP 800-63B advise changing only on suspected compromise.` })
  if (p.byod !== 'none' && !p.encryption) f.push({ level: 'warn', area: 'Devices', msg: 'Personal devices are allowed but device encryption isn’t required.' })
  if (!p.encryption) f.push({ level: 'warn', area: 'Devices', msg: 'Device encryption isn’t required: a lost laptop becomes a data breach.' })
  if (p.media === 'allowed') f.push({ level: 'warn', area: 'Removable media', msg: 'Unrestricted USB storage is a common route for data loss and malware. Block it, or allow encrypted company devices only.' })
  if (p.screenLockMins > 15) f.push({ level: 'warn', area: 'Devices', msg: `A ${p.screenLockMins}-minute screen lock is long; 5–15 minutes is typical.` })
  if (p.leaverHours > 24) f.push({ level: 'warn', area: 'Access', msg: 'Leavers keep access for more than a day. Disable accounts on the last day, or immediately for dismissals.' })
  if (p.reviewAccessMonths > 12) f.push({ level: 'warn', area: 'Access', msg: 'Access reviews less often than yearly let permissions build up.' })
  if (!p.immutable) f.push({ level: 'warn', area: 'Backup', msg: 'No offline or immutable copy: ransomware routinely deletes or encrypts online backups.' })
  if (p.restoreTestMonths > 12) f.push({ level: 'warn', area: 'Backup', msg: 'Restores tested less than yearly: you may only find out a backup is broken when you need it.' })
  if (p.backupFreq === 'weekly') f.push({ level: 'warn', area: 'Backup', msg: 'Weekly backups mean losing up to a week of work.' })
  if (p.logDays < 90) f.push({ level: 'warn', area: 'Logging', msg: `Keeping logs for ${p.logDays} days is short; attacks are often found months later. 12 months is common.` })
  if (p.trainingMonths > 12) f.push({ level: 'warn', area: 'Training', msg: 'Refresher training less often than yearly.' })
  if (p.externalForwarding) f.push({ level: 'warn', area: 'Email', msg: 'Automatic forwarding to external addresses is allowed: attackers use forwarding rules to steal mail after taking over an account.' })
  if (!p.aiApprovedOnly) f.push({ level: 'info', area: 'AI', msg: 'Any AI tool may be used. Consider an approved list, as consumer AI tools may keep or train on what is entered.' })
  if (!p.edr) f.push({ level: 'info', area: 'Malware', msg: 'Endpoint detection and response (EDR) adds investigation and response on top of anti-malware.' })
  // Pack completeness
  const need: [string, string][] = [['infosec', 'the top-level Information Security Policy'], ['aup', 'an Acceptable Use Policy'], ['auth', 'a password and authentication policy'], ['incident', 'an incident response policy'], ['patch', 'a patching policy'], ['backup', 'a backup policy']]
  for (const [id, what] of need) if (!inc(id)) f.push({ level: 'warn', area: 'Pack', msg: `The pack has no ${what.replace(/^(a|an|the) /, '')}; most frameworks expect ${what}.` })
  if (inc('auth') && !on('auth-mfa')) f.push({ level: 'warn', area: 'Pack', msg: 'The MFA clause has been removed from the authentication policy.' })
  if (p.remote === 'remote' && !inc('remote')) f.push({ level: 'warn', area: 'Pack', msg: 'Everyone works remotely but there is no remote working policy.' })
  if (p.remote === 'office' && p.remoteAccess === 'vpn') f.push({ level: 'info', area: 'Remote', msg: 'Office-based with a VPN for occasional remote work: make sure the VPN requires MFA and is patched promptly; VPNs are a common target.' })
  if (p.remoteAccess === 'vpn') f.push({ level: 'info', area: 'Remote', ce: 'updates', msg: 'Internet-facing VPN appliances are high-value targets: patch them within days of a security release.' })
  // Sector notes
  const sector: Record<string, string> = {
    public: 'Public sector: align classification with the Government Security Classifications and consider the Cyber Assessment Framework (CAF) and GovS 007.',
    health: 'Health and social care: the NHS Data Security and Protection Toolkit (DSPT) expects these policies; DSPT is now aligned to the Cyber Assessment Framework.',
    finance: 'Financial services: FCA and PRA operational resilience rules expect important business services, impact tolerances and tested recovery.',
    education: 'Education: the DfE cyber security standards for schools and colleges set expectations for backups, MFA, training and incident plans.',
    charity: 'Charities: the NCSC Small Charity Guide is a good companion, and Cyber Essentials is often required for funding.',
  }
  if (sector[p.sector]) f.push({ level: 'info', area: 'Sector', msg: sector[p.sector] })
  if (!p.org.trim()) f.push({ level: 'warn', area: 'Profile', msg: 'Enter the organisation name.' })
  if (!/^\S+@\S+\.\S+$/.test(p.contact)) f.push({ level: 'warn', area: 'Profile', msg: 'The security contact should be an email address.' })
  return f
}

export type CeStatus = { control: CeControl; name: string; status: 'met' | 'at-risk' | 'not-covered'; clauses: string[] }
export function ceCoverage(pack: Pack): CeStatus[] {
  const f = checks(pack)
  return (Object.keys(CE) as CeControl[]).map((k) => {
    const clauses = policiesIn(pack).flatMap((pol) => pol.sections.flatMap((s) => s.clauses.filter((cl) => active(cl, pack) && cl.ce?.includes(k)).map((cl) => `${pol.title}: ${clauseRef(pol, cl, pack)}`)))
    const fail = f.some((x) => x.level === 'fail' && x.ce === k)
    return { control: k, name: CE[k], status: fail ? 'at-risk' : clauses.length ? 'met' : 'not-covered', clauses }
  })
}

/** Clause number as shown in the rendered policy (e.g. 3.2.1). */
export function clauseRef(policy: Policy, cl: Clause, pack: Pack): string {
  const n = POLICIES.findIndex((x) => x.id === policy.id) + 1
  let s = 0
  for (const sec of policy.sections) {
    const cls = sec.clauses.filter((x) => active(x, pack))
    if (!cls.length) continue
    s++
    const i = cls.indexOf(cl)
    if (i >= 0) return `${n}.${s}.${i + 1}`
  }
  return ''
}

export type IsoRow = { id: string; title: string; refs: string[] }
/** Annex A controls addressed by the pack, as a starting point for a statement of applicability. */
export function isoCoverage(pack: Pack): { covered: IsoRow[]; notCovered: IsoRow[] } {
  const rows = new Map<string, string[]>()
  for (const pol of policiesIn(pack)) for (const sec of pol.sections) for (const cl of sec.clauses) {
    if (!active(cl, pack)) continue
    for (const id of cl.iso) rows.set(id, [...(rows.get(id) ?? []), `${pol.title} ${clauseRef(pol, cl, pack)}`])
  }
  const sortKey = (id: string) => id.split('.').map((x) => x.padStart(3, '0')).join('.')
  const all = Object.keys(ISO).sort((a, b) => sortKey(a).localeCompare(sortKey(b)))
  return {
    covered: all.filter((id) => rows.has(id)).map((id) => ({ id, title: ISO[id], refs: rows.get(id)! })),
    notCovered: all.filter((id) => !rows.has(id)).map((id) => ({ id, title: ISO[id], refs: [] })),
  }
}

const csvCell = (v: string) => (/[",\n\r]/.test(v) || /^[=+\-@]/.test(v) ? `"${(/^[=+\-@]/.test(v) ? "'" : '') + v.replace(/"/g, '""')}"` : v)
export function mappingCsv(pack: Pack): string {
  const rows = [['Policy', 'Clause', 'Requirement', 'ISO 27001:2022 Annex A', 'Cyber Essentials']]
  for (const pol of policiesIn(pack)) for (const sec of pol.sections) for (const cl of sec.clauses) {
    if (!active(cl, pack)) continue
    rows.push([pol.title, clauseRef(pol, cl, pack), cl.text(pack.profile), cl.iso.map((x) => `A.${x}`).join('; '), (cl.ce ?? []).map((k) => CE[k]).join('; ')])
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

export function soaMarkdown(pack: Pack): string {
  const { covered, notCovered } = isoCoverage(pack)
  const out = [`# ${pack.profile.org}: Annex A controls addressed by the policy pack`, '', 'A starting point for the statement of applicability. Policies are only part of each control: you still need evidence that the control operates.', '', '| Control | Title | Addressed in |', '| --- | --- | --- |']
  for (const r of covered) out.push(`| A.${r.id} | ${r.title} | ${r.refs.join('; ')} |`)
  if (notCovered.length) out.push('', '## Controls referenced by this tool but not addressed by the selected policies', '', ...notCovered.map((r) => `- A.${r.id} ${r.title}`))
  out.push('', 'ISO/IEC 27001:2022 has 93 Annex A controls; this pack covers the policy-related ones. Physical, HR-screening and development controls need their own procedures.')
  return out.join('\n') + '\n'
}
