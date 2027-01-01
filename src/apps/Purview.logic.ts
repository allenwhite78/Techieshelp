/** Microsoft Purview sensitivity and retention label plan, with checks and PowerShell. Pure functions. */

export type Sens = { name: string; parent: string; tooltip: string; encrypt: boolean; footer: string; watermark: string; audience: string }
export type Ret = { name: string; years: number; action: 'delete' | 'review' | 'keep'; trigger: 'created' | 'modified' | 'labelled'; record: boolean }
export type Plan = { org: string; sens: Sens[]; ret: Ret[] }

export const SAMPLE: Plan = {
  org: 'Contoso',
  sens: [
    { name: 'Public', parent: '', tooltip: 'Approved for anyone outside Contoso.', encrypt: false, footer: '', watermark: '', audience: '' },
    { name: 'General', parent: '', tooltip: 'Everyday business data, not for public release.', encrypt: false, footer: '', watermark: '', audience: '' },
    { name: 'Confidential', parent: '', tooltip: 'Sensitive business data. Harm if shared outside the intended people.', encrypt: false, footer: '', watermark: '', audience: '' },
    { name: 'All Employees', parent: 'Confidential', tooltip: 'Confidential, any Contoso employee can open.', encrypt: true, footer: 'Confidential – All Employees', watermark: '', audience: 'All employees' },
    { name: 'Specific People', parent: 'Confidential', tooltip: 'Confidential, only the people you choose can open.', encrypt: true, footer: 'Confidential – Specific People', watermark: '', audience: 'User-defined' },
    { name: 'Highly Confidential', parent: '', tooltip: 'Very sensitive data such as M&A, payroll and board papers.', encrypt: true, footer: 'Highly Confidential', watermark: 'HIGHLY CONFIDENTIAL', audience: 'Leadership team' },
  ],
  ret: [
    { name: 'Finance records – 7 years', years: 7, action: 'delete', trigger: 'created', record: true },
    { name: 'HR records – 6 years', years: 6, action: 'review', trigger: 'created', record: true },
    { name: 'Contracts – 6 years', years: 6, action: 'review', trigger: 'modified', record: false },
    { name: 'General correspondence – 2 years', years: 2, action: 'delete', trigger: 'modified', record: false },
  ],
}

export type Issue = { level: 'error' | 'warn'; msg: string }

export function check(p: Plan): Issue[] {
  const out: Issue[] = []
  const tops = p.sens.filter((s) => !s.parent)
  const names = p.sens.map((s) => `${s.parent}/${s.name}`.toLowerCase())
  if (new Set(names).size !== names.length) out.push({ level: 'error', msg: 'Two sensitivity labels have the same name.' })
  if (tops.length > 5) out.push({ level: 'warn', msg: `${tops.length} top-level labels: Microsoft recommends no more than five so people pick the right one quickly.` })
  for (const s of p.sens) {
    if (!s.name.trim()) out.push({ level: 'error', msg: 'A sensitivity label has no name.' })
    if (s.parent && !tops.some((t) => t.name === s.parent)) out.push({ level: 'error', msg: `“${s.name}” has a parent “${s.parent}” that isn’t a top-level label.` })
    if (s.parent && p.sens.some((x) => x.parent === s.name)) out.push({ level: 'error', msg: 'Labels can only be nested one level deep.' })
    if (!s.parent && p.sens.some((x) => x.parent === s.name) && (s.encrypt || s.footer || s.watermark)) out.push({ level: 'warn', msg: `“${s.name}” has labels under it, so it becomes a label group. Groups can’t encrypt or mark content: put those settings on the labels inside it.` })
    if (!s.tooltip.trim()) out.push({ level: 'warn', msg: `“${s.name}” has no tooltip. The tooltip is what users read when choosing.` })
    if (/public/i.test(s.name) && s.encrypt) out.push({ level: 'warn', msg: `“${s.name}” is encrypted, so people outside the organisation can’t open it.` })
    if (s.encrypt && !s.audience.trim()) out.push({ level: 'error', msg: `“${s.name}” encrypts content but doesn’t say who can open it.` })
    if (s.name.length > 64) out.push({ level: 'error', msg: `“${s.name.slice(0, 20)}…” is longer than 64 characters.` })
  }
  for (const r of p.ret) {
    if (!r.name.trim()) out.push({ level: 'error', msg: 'A retention label has no name.' })
    if (r.name.includes(',')) out.push({ level: 'error', msg: `“${r.name}”: leave commas out of retention label names, because the publishing command separates names with them.` })
    if (!(r.years > 0 && r.years <= 100)) out.push({ level: 'error', msg: `“${r.name}”: retention must be 1–100 years.` })
    if (r.trigger === 'labelled' && /leav|end of|after/i.test(r.name)) out.push({ level: 'warn', msg: `“${r.name}” sounds event-based (after someone leaves). Use an event-based retention label rather than “when labelled”.` })
  }
  return out
}

/** A PowerShell double-quoted string: backtick, $ and " would otherwise be read as code. */
const q = (s: string) => `"${s.replace(/[`$"]/g, '`$&')}"`
const days = (y: number) => Math.round(y * 365)
const slug = (s: string) => s.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function powershell(p: Plan): string {
  const out: string[] = ['# Security & Compliance PowerShell', 'Install-Module ExchangeOnlineManagement -Scope CurrentUser', 'Connect-IPPSSession', '', '# ── Sensitivity labels ──']
  const isGroup = (s: Sens) => !s.parent && p.sens.some((x) => x.parent === s.name)
  if (p.sens.some(isGroup)) out.push('# Labels inside another label go in a label group, which replaced parent labels (automatic for tenants created since October 2025).', '# If New-Label refuses -IsLabelGroup, your tenant still uses parent labels: remove that switch, and add the parent labels to New-LabelPolicy.')
  for (const s of p.sens.filter((x) => !x.parent)) out.push(...sensLabel(s, isGroup(s)))
  for (const s of p.sens.filter((x) => x.parent)) out.push(...sensLabel(s))
  out.push('', `New-LabelPolicy -Name ${q(`${p.org || 'Org'} sensitivity labels`)} -Labels ${p.sens.filter((s) => !isGroup(s)).map((s) => q(slug(s.parent ? `${s.parent}-${s.name}` : s.name))).join(',')} -ExchangeLocation All`)
  out.push('# Set a default label and mandatory labelling in the policy settings (Purview portal → Information protection → Label policies).')
  out.push('', '# ── Retention labels ──')
  for (const r of p.ret) {
    out.push(`New-ComplianceTag -Name ${q(r.name)} -RetentionAction ${r.action === 'delete' ? 'KeepAndDelete' : 'Keep'} -RetentionDuration ${days(r.years)} -RetentionType ${r.trigger === 'created' ? 'CreationAgeInDays' : r.trigger === 'modified' ? 'ModificationAgeInDays' : 'TaggedAgeInDays'}${r.record ? ' -IsRecordLabel $true' : ''}${r.action === 'review' ? '  # then add a disposition review stage in the portal' : ''}`)
  }
  out.push('', `New-RetentionCompliancePolicy -Name ${q(`${p.org || 'Org'} retention labels`)} -ExchangeLocation All -SharePointLocation All -OneDriveLocation All -ModernGroupLocation All`)
  out.push(`New-RetentionComplianceRule -Policy ${q(`${p.org || 'Org'} retention labels`)} -PublishComplianceTag ${q(p.ret.map((r) => r.name.replace(/,/g, '')).join(','))}`)
  return out.join('\n')
}

function sensLabel(s: Sens, group = false): string[] {
  const name = slug(s.parent ? `${s.parent}-${s.name}` : s.name)
  const parts = [`New-Label -Name ${q(name)} -DisplayName ${q(s.name)} -Tooltip ${q(s.tooltip || s.name)}`]
  // A group holds only a name, description, colour and priority
  if (group) return [`${parts[0]} -IsLabelGroup`]
  if (s.parent) parts.push(`-ParentId (Get-Label -Identity ${q(slug(s.parent))}).Guid`)
  if (s.footer) parts.push(`-ApplyContentMarkingFooterEnabled $true -ApplyContentMarkingFooterText ${q(s.footer)}`)
  if (s.watermark) parts.push(`-ApplyWaterMarkingEnabled $true -ApplyWaterMarkingText ${q(s.watermark)}`)
  if (s.encrypt) parts.push(`-EncryptionEnabled $true -EncryptionProtectionType ${s.audience === 'User-defined' ? 'UserDefined -EncryptionPromptUser $true' : `Template -EncryptionRightsDefinitions "<group>@contoso.com:VIEW,VIEWRIGHTSDATA,DOCEDIT,EDIT,PRINT,EXTRACT,REPLY,REPLYALL,FORWARD,OBJMODEL"   # ${s.audience}`}`)
  return [parts.join(' `\n  ')]
}

export function table(p: Plan): string {
  const sens = ['| Label | Shown to users as | Encryption | Marking |', '|---|---|---|---|', ...p.sens.map((s) => `| ${s.parent ? `${s.parent} › ` : ''}${s.name} | ${s.tooltip} | ${s.encrypt ? s.audience || 'Yes' : 'None'} | ${[s.footer && `Footer: ${s.footer}`, s.watermark && `Watermark: ${s.watermark}`].filter(Boolean).join('; ') || 'None'} |`)]
  const ret = ['| Retention label | Keep for | Starting from | Then | Record |', '|---|---|---|---|---|', ...p.ret.map((r) => `| ${r.name} | ${r.years} years | ${r.trigger === 'created' ? 'creation' : r.trigger === 'modified' ? 'last modified' : 'labelling'} | ${r.action === 'delete' ? 'Delete automatically' : r.action === 'review' ? 'Disposition review' : 'Keep (no action)'} | ${r.record ? 'Yes' : 'No'} |`)]
  return [`# ${p.org || 'Organisation'} information protection plan`, '', '## Sensitivity labels', '', ...sens, '', '## Retention labels', '', ...ret, ''].join('\n')
}
