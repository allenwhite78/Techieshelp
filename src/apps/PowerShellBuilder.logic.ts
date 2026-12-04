/**
 * Builds Exchange Online and Microsoft Graph PowerShell for common Microsoft 365 admin tasks.
 * Pure functions: the component only collects values.
 */

export const LAST_CHECKED = 'December 2026'

export type FieldType = 'upn' | 'text' | 'date' | 'select' | 'bool' | 'multiline'
export type TaskField = { key: string; label: string; type: FieldType; placeholder?: string; options?: { value: string; label: string }[]; optional?: boolean; hint?: string }
export type Module = 'exo' | 'graph'
export type Task = {
  key: string
  group: string
  label: string
  summary: string
  module: Module
  scopes?: string[]
  fields: TaskField[]
  removable?: boolean // supports "remove instead of add"
  whatIf?: boolean // change cmdlets that honour -WhatIf
  build: (v: Values, o: BuildOptions) => string[]
  verify?: (v: Values) => string[]
}

export type Values = Record<string, string>
export type BuildOptions = { remove: boolean; whatIf: boolean }

/** Single-quoted PowerShell string: the only escape needed is doubling single quotes. */
export const q = (s: string) => `'${(s ?? '').replace(/'/g, "''")}'`
const wi = (o: BuildOptions) => (o.whatIf ? ' -WhatIf' : '')

export const UPN_RE = /^[^\s@'"`]+@[^\s@'"`]+\.[a-z0-9-]{2,}$/i

const mailbox: TaskField = { key: 'mailbox', label: 'Mailbox', type: 'upn', placeholder: 'sales@contoso.com' }
const user: TaskField = { key: 'user', label: 'User', type: 'upn', placeholder: 'jane.doe@contoso.com' }

export const TASKS: Task[] = [
  {
    key: 'full-access', group: 'Mailbox permissions', label: 'Full Access to a mailbox', module: 'exo', removable: true, whatIf: true,
    summary: 'Let a user open another mailbox (shared or user).',
    fields: [mailbox, { ...user, label: 'Give access to' }, { key: 'automap', label: 'Auto-map in Outlook', type: 'bool', hint: 'Turn off for very large mailboxes or many delegates' }],
    build: (v, o) => o.remove
      ? [`Remove-MailboxPermission -Identity ${q(v.mailbox)} -User ${q(v.user)} -AccessRights FullAccess -InheritanceType All -Confirm:$false${wi(o)}`]
      : [`Add-MailboxPermission -Identity ${q(v.mailbox)} -User ${q(v.user)} -AccessRights FullAccess -InheritanceType All -AutoMapping $${v.automap === 'false' ? 'false' : 'true'}${wi(o)}`],
    verify: (v) => [`Get-MailboxPermission -Identity ${q(v.mailbox)} | Where-Object { -not $_.IsInherited -and $_.User -notlike 'NT AUTHORITY*' }`],
  },
  {
    key: 'send-as', group: 'Mailbox permissions', label: 'Send As', module: 'exo', removable: true, whatIf: true,
    summary: 'Messages appear to come from the mailbox itself.',
    fields: [mailbox, { ...user, label: 'Give Send As to' }],
    build: (v, o) => [`${o.remove ? 'Remove' : 'Add'}-RecipientPermission -Identity ${q(v.mailbox)} -Trustee ${q(v.user)} -AccessRights SendAs -Confirm:$false${wi(o)}`],
    verify: (v) => [`Get-RecipientPermission -Identity ${q(v.mailbox)} | Where-Object { $_.Trustee -ne 'NT AUTHORITY\\SELF' }`],
  },
  {
    key: 'send-on-behalf', group: 'Mailbox permissions', label: 'Send on Behalf', module: 'exo', removable: true, whatIf: true,
    summary: 'Messages show “user on behalf of mailbox”.',
    fields: [mailbox, { ...user, label: 'Give Send on Behalf to' }],
    build: (v, o) => [`Set-Mailbox -Identity ${q(v.mailbox)} -GrantSendOnBehalfTo @{${o.remove ? 'Remove' : 'Add'}=${q(v.user)}}${wi(o)}`],
    verify: (v) => [`Get-Mailbox -Identity ${q(v.mailbox)} | Select-Object -ExpandProperty GrantSendOnBehalfTo`],
  },
  {
    key: 'calendar', group: 'Calendars', label: 'Calendar permissions / delegate', module: 'exo', removable: true, whatIf: true,
    summary: 'Share a calendar or make someone a delegate who receives meeting requests.',
    fields: [{ ...mailbox, label: 'Calendar owner', placeholder: 'ceo@contoso.com' }, { ...user, label: 'Give access to' },
      { key: 'rights', label: 'Access', type: 'select', options: [
        { value: 'AvailabilityOnly', label: 'Free/busy only' }, { value: 'LimitedDetails', label: 'Free/busy, subject and location' },
        { value: 'Reviewer', label: 'Reviewer (read)' }, { value: 'Editor', label: 'Editor (read and write)' }, { value: 'Delegate', label: 'Editor + delegate (gets meeting requests)' }] },
      { key: 'folder', label: 'Calendar folder name', type: 'text', placeholder: 'Calendar', optional: true, hint: 'Localised: Kalender, Calendrier, Agenda…' }],
    build: (v, o) => {
      const id = q(`${v.mailbox}:\\${v.folder || 'Calendar'}`)
      if (o.remove) return [`Remove-MailboxFolderPermission -Identity ${id} -User ${q(v.user)} -Confirm:$false${wi(o)}`]
      const rights = v.rights === 'Delegate' ? 'Editor -SharingPermissionFlags Delegate' : v.rights || 'Reviewer'
      return [
        '# Add-MailboxFolderPermission fails if the user already has an entry: use Set-MailboxFolderPermission to change it',
        `Add-MailboxFolderPermission -Identity ${id} -User ${q(v.user)} -AccessRights ${rights}${wi(o)}`,
      ]
    },
    verify: (v) => [`Get-MailboxFolderPermission -Identity ${q(`${v.mailbox}:\\${v.folder || 'Calendar'}`)}`],
  },
  {
    key: 'convert-shared', group: 'Mailboxes', label: 'Convert to shared mailbox', module: 'exo', whatIf: true,
    summary: 'Keep a leaver’s mail without a licence (under 50 GB, no archive).',
    fields: [mailbox],
    build: (v, o) => [`Set-Mailbox -Identity ${q(v.mailbox)} -Type Shared${wi(o)}`, '# Then remove the licence. Shared mailboxes over 50 GB, or with an archive or litigation hold, still need one.'],
    verify: (v) => [`Get-Mailbox -Identity ${q(v.mailbox)} | Select-Object DisplayName, RecipientTypeDetails`],
  },
  {
    key: 'forwarding', group: 'Mailboxes', label: 'Forward mail', module: 'exo', removable: true, whatIf: true,
    summary: 'Forward a mailbox’s mail to another address.',
    fields: [mailbox, { key: 'target', label: 'Forward to', type: 'upn', placeholder: 'manager@contoso.com' }, { key: 'keep', label: 'Keep a copy in the mailbox', type: 'bool' }],
    build: (v, o) => o.remove
      ? [`Set-Mailbox -Identity ${q(v.mailbox)} -ForwardingSmtpAddress $null -DeliverToMailboxAndForward $false${wi(o)}`]
      : [`Set-Mailbox -Identity ${q(v.mailbox)} -ForwardingSmtpAddress ${q('smtp:' + v.target)} -DeliverToMailboxAndForward $${v.keep === 'false' ? 'false' : 'true'}${wi(o)}`,
        '# External forwarding is blocked by the default outbound spam policy unless you allow it for this mailbox.'],
    verify: (v) => [`Get-Mailbox -Identity ${q(v.mailbox)} | Select-Object ForwardingSmtpAddress, DeliverToMailboxAndForward`],
  },
  {
    key: 'ooo', group: 'Mailboxes', label: 'Out of office', module: 'exo', removable: true, whatIf: true,
    summary: 'Set automatic replies, optionally for a date range.',
    fields: [mailbox, { key: 'start', label: 'Start', type: 'date', optional: true }, { key: 'end', label: 'End', type: 'date', optional: true },
      { key: 'message', label: 'Message', type: 'multiline', placeholder: 'I’m out of the office until Monday. For urgent help contact…' },
      { key: 'external', label: 'Also reply to external senders', type: 'bool' }],
    build: (v, o) => {
      if (o.remove) return [`Set-MailboxAutoReplyConfiguration -Identity ${q(v.mailbox)} -AutoReplyState Disabled${wi(o)}`]
      const scheduled = v.start && v.end
      const msg = q(v.message || '')
      return [
        `Set-MailboxAutoReplyConfiguration -Identity ${q(v.mailbox)} \``,
        `  -AutoReplyState ${scheduled ? 'Scheduled' : 'Enabled'} \``,
        ...(scheduled ? [`  -StartTime ${q(v.start)} -EndTime ${q(v.end)} \``] : []),
        `  -InternalMessage ${msg} \``,
        `  -ExternalMessage ${v.external === 'false' ? "''" : msg} -ExternalAudience ${v.external === 'false' ? 'None' : 'All'}${wi(o)}`,
      ]
    },
    verify: (v) => [`Get-MailboxAutoReplyConfiguration -Identity ${q(v.mailbox)} | Select-Object AutoReplyState, StartTime, EndTime`],
  },
  {
    key: 'mailbox-sizes', group: 'Reports', label: 'Mailbox size report', module: 'exo',
    summary: 'Every mailbox with its size and item count, to CSV.',
    fields: [{ key: 'path', label: 'CSV path', type: 'text', placeholder: '.\\mailbox-sizes.csv', optional: true }],
    build: (v) => [
      'Get-EXOMailbox -ResultSize Unlimited |',
      '  Get-EXOMailboxStatistics |',
      '  Select-Object DisplayName, ItemCount, TotalItemSize, LastLogonTime |',
      '  Sort-Object TotalItemSize -Descending |',
      `  Export-Csv -Path ${q(v.path || '.\\mailbox-sizes.csv')} -NoTypeInformation -Encoding UTF8`,
    ],
  },
  {
    key: 'message-trace', group: 'Reports', label: 'Message trace', module: 'exo',
    summary: 'Find messages by sender or recipient in the last 10 days.',
    fields: [{ key: 'sender', label: 'Sender', type: 'upn', optional: true, placeholder: 'someone@fabrikam.com' }, { key: 'recipient', label: 'Recipient', type: 'upn', optional: true, placeholder: 'jane.doe@contoso.com' },
      { key: 'days', label: 'Days back (max 10)', type: 'text', placeholder: '2', optional: true }],
    build: (v) => {
      const days = Math.min(10, Math.max(1, parseInt(v.days, 10) || 2))
      return [
        `Get-MessageTraceV2 -StartDate (Get-Date).AddDays(-${days}) -EndDate (Get-Date)${v.sender ? ` -SenderAddress ${q(v.sender)}` : ''}${v.recipient ? ` -RecipientAddress ${q(v.recipient)}` : ''} |`,
        '  Select-Object Received, SenderAddress, RecipientAddress, Subject, Status |',
        '  Format-Table -AutoSize',
      ]
    },
  },
  {
    key: 'licences', group: 'Licences', label: 'Licences in the tenant', module: 'graph', scopes: ['Organization.Read.All'],
    summary: 'Which SKUs you own, how many are used and how many are free.',
    fields: [],
    build: () => [
      'Get-MgSubscribedSku -All |',
      "  Select-Object SkuPartNumber, @{n='Total';e={$_.PrepaidUnits.Enabled}}, ConsumedUnits, @{n='Free';e={$_.PrepaidUnits.Enabled - $_.ConsumedUnits}} |",
      '  Format-Table -AutoSize',
    ],
  },
  {
    key: 'assign-licence', group: 'Licences', label: 'Assign or remove a licence', module: 'graph', scopes: ['User.ReadWrite.All', 'Organization.Read.All'], removable: true, whatIf: true,
    summary: 'Assign by SKU part number, setting the usage location first.',
    fields: [user, { key: 'sku', label: 'SKU part number', type: 'select', options: [
      { value: 'O365_BUSINESS_ESSENTIALS', label: 'Business Basic (O365_BUSINESS_ESSENTIALS)' }, { value: 'O365_BUSINESS_PREMIUM', label: 'Business Standard (O365_BUSINESS_PREMIUM)' },
      { value: 'SPB', label: 'Business Premium (SPB)' }, { value: 'STANDARDPACK', label: 'Office 365 E1 (STANDARDPACK)' }, { value: 'ENTERPRISEPACK', label: 'Office 365 E3 (ENTERPRISEPACK)' },
      { value: 'SPE_E3', label: 'Microsoft 365 E3 (SPE_E3)' }, { value: 'SPE_E5', label: 'Microsoft 365 E5 (SPE_E5)' }, { value: 'SPE_F1', label: 'Microsoft 365 F3 (SPE_F1)' }],
      hint: 'Run the “Licences in the tenant” task to see yours' },
      { key: 'location', label: 'Usage location', type: 'text', placeholder: 'GB', optional: true, hint: 'Two-letter country code. Required before assigning' }],
    build: (v, o) => {
      const lines = [`$sku = Get-MgSubscribedSku -All | Where-Object SkuPartNumber -eq ${q(v.sku || 'SPE_E3')}`]
      if (o.remove) lines.push(`Set-MgUserLicense -UserId ${q(v.user)} -AddLicenses @() -RemoveLicenses @($sku.SkuId)${wi(o)}`)
      else {
        if (v.location) lines.push(`Update-MgUser -UserId ${q(v.user)} -UsageLocation ${q(v.location.toUpperCase().slice(0, 2))}${wi(o)}`)
        lines.push(`Set-MgUserLicense -UserId ${q(v.user)} -AddLicenses @(@{SkuId = $sku.SkuId}) -RemoveLicenses @()${wi(o)}`)
      }
      return lines
    },
    verify: (v) => [`Get-MgUserLicenseDetail -UserId ${q(v.user)} | Select-Object SkuPartNumber`],
  },
  {
    key: 'group-member', group: 'Users & groups', label: 'Add or remove a group member', module: 'graph', scopes: ['GroupMember.ReadWrite.All', 'User.Read.All'], removable: true, whatIf: true,
    summary: 'Security or Microsoft 365 group, by display name.',
    fields: [user, { key: 'group', label: 'Group display name', type: 'text', placeholder: 'SG-Finance-Users' }],
    build: (v, o) => [
      `$group = Get-MgGroup -Filter ${q(`displayName eq '${(v.group || '').replace(/'/g, "''")}'`)}`,
      `$user  = Get-MgUser -UserId ${q(v.user)}`,
      o.remove
        ? `Remove-MgGroupMemberByRef -GroupId $group.Id -DirectoryObjectId $user.Id${wi(o)}`
        : `New-MgGroupMember -GroupId $group.Id -DirectoryObjectId $user.Id${wi(o)}`,
    ],
    verify: () => ['Get-MgGroupMember -GroupId $group.Id -All | ForEach-Object { $_.AdditionalProperties.userPrincipalName }'],
  },
  {
    key: 'revoke', group: 'Users & groups', label: 'Block sign-in and revoke sessions', module: 'graph', scopes: ['User.ReadWrite.All', 'User.RevokeSessions.All'], whatIf: true,
    summary: 'For a compromised account or an urgent leaver.',
    fields: [user],
    build: (v, o) => [
      `Update-MgUser -UserId ${q(v.user)} -AccountEnabled:$false${wi(o)}`,
      `Revoke-MgUserSignInSession -UserId ${q(v.user)}${wi(o)}`,
      '# Then reset the password and review MFA methods, inbox rules and app consents if the account was compromised.',
    ],
    verify: (v) => [`Get-MgUser -UserId ${q(v.user)} -Property AccountEnabled, SignInSessionsValidFromDateTime | Select-Object AccountEnabled, SignInSessionsValidFromDateTime`],
  },
  {
    key: 'leaver', group: 'Users & groups', label: 'Leaver: block, keep mail, free the licence', module: 'graph', scopes: ['User.ReadWrite.All', 'User.RevokeSessions.All', 'Organization.Read.All'], whatIf: true,
    summary: 'Blocks sign-in, converts the mailbox to shared, gives a manager access and removes all licences.',
    fields: [user, { key: 'manager', label: 'Give mailbox access to', type: 'upn', optional: true, placeholder: 'manager@contoso.com' }],
    build: (v, o) => [
      '# 1. Stop access',
      `Update-MgUser -UserId ${q(v.user)} -AccountEnabled:$false${wi(o)}`,
      `Revoke-MgUserSignInSession -UserId ${q(v.user)}${wi(o)}`,
      '',
      '# 2. Keep the mail (needs Exchange Online too)',
      `Set-Mailbox -Identity ${q(v.user)} -Type Shared${wi(o)}`,
      ...(v.manager ? [`Add-MailboxPermission -Identity ${q(v.user)} -User ${q(v.manager)} -AccessRights FullAccess -InheritanceType All${wi(o)}`] : []),
      '',
      '# 3. Free the licences (check the mailbox is under 50 GB with no archive or hold first)',
      `$skus = (Get-MgUserLicenseDetail -UserId ${q(v.user)}).SkuId`,
      `if ($skus) { Set-MgUserLicense -UserId ${q(v.user)} -AddLicenses @() -RemoveLicenses $skus${wi(o)} }`,
    ],
  },
]

export const taskByKey = (k: string) => TASKS.find((t) => t.key === k) ?? TASKS[0]

/** Problems with the values, keyed by field. */
export function validate(task: Task, v: Values): Record<string, string> {
  const errs: Record<string, string> = {}
  for (const f of task.fields) {
    const val = (v[f.key] ?? '').trim()
    if (!val) {
      if (!f.optional && f.type !== 'bool' && f.type !== 'select') errs[f.key] = 'Required'
      continue
    }
    if (f.type === 'upn' && !UPN_RE.test(val)) errs[f.key] = 'Use an email address or UPN, e.g. jane@contoso.com'
    if (f.type === 'date' && Number.isNaN(Date.parse(val))) errs[f.key] = 'Not a valid date'
  }
  if (task.key === 'ooo' && !!v.start !== !!v.end) errs[v.start ? 'end' : 'start'] = 'Give both a start and an end, or neither'
  if (task.key === 'ooo' && v.start && v.end && Date.parse(v.end) <= Date.parse(v.start)) errs.end = 'End must be after start'
  if (task.key === 'assign-licence' && v.location && !/^[a-z]{2}$/i.test(v.location.trim())) errs.location = 'Two letters, e.g. GB or US'
  return errs
}

export function buildScript(task: Task, raw: Values, opts: BuildOptions): string {
  const v: Values = {}
  for (const f of task.fields) v[f.key] = (raw[f.key] ?? '').trim()
  for (const f of task.fields) if (f.type === 'bool' && !v[f.key]) v[f.key] = 'true'
  const o: BuildOptions = { remove: !!(opts.remove && task.removable), whatIf: !!(opts.whatIf && task.whatIf) }
  const usesExo = task.module === 'exo' || task.key === 'leaver'
  const usesGraph = task.module === 'graph'
  const out: string[] = [`# ${task.label}${o.remove ? ' (remove)' : ''}`, '# Generated by techieshelp.com. Review before running.', '']
  if (usesGraph) {
    out.push('# Install-Module Microsoft.Graph -Scope CurrentUser   # once')
    out.push(`Connect-MgGraph -Scopes ${(task.scopes ?? []).map((s) => q(s)).join(', ')} -NoWelcome`)
  }
  if (usesExo) {
    out.push('# Install-Module ExchangeOnlineManagement -Scope CurrentUser   # once')
    out.push('Connect-ExchangeOnline -ShowBanner:$false')
  }
  out.push('', ...task.build(v, o))
  if (task.verify) out.push('', '# Check the result', ...task.verify(v))
  out.push('')
  if (usesExo) out.push('Disconnect-ExchangeOnline -Confirm:$false')
  if (usesGraph) out.push('Disconnect-MgGraph | Out-Null')
  return out.join('\n')
}
