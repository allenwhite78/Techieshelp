/** Intune and device tasks, security and audit, and Microsoft Purview (Security & Compliance PowerShell). */
import { UPN_RE, csv, csvPath, days, deviceName, findDevice, list, num, odata, on, q, user, wi, type Task } from './PowerShellBuilder.core'

const DEVICE_ACTIONS = {
  sync: { label: 'Sync now', cmd: 'Sync-MgDeviceManagementManagedDevice -ManagedDeviceId $device.Id' },
  restart: { label: 'Restart', cmd: 'Restart-MgDeviceManagementManagedDeviceNow -ManagedDeviceId $device.Id' },
  lock: { label: 'Remote lock (phones and Macs)', cmd: 'Lock-MgDeviceManagementManagedDeviceRemote -ManagedDeviceId $device.Id' },
  retire: { label: 'Retire (remove company data only)', cmd: 'Invoke-MgRetireDeviceManagementManagedDevice -ManagedDeviceId $device.Id' },
  wipe: { label: 'Wipe (factory reset)', cmd: 'Clear-MgDeviceManagementManagedDevice -ManagedDeviceId $device.Id -KeepEnrollmentData:$false -KeepUserData:$false' },
} as const

export const DEVICE_SECURITY_TASKS: Task[] = [
  // ---------- Intune & devices ----------
  {
    key: 'intune-devices', group: 'Intune & devices', label: 'Intune device inventory', module: 'graph', scopes: ['DeviceManagementManagedDevices.Read.All'],
    summary: 'Every managed device with owner, OS, compliance and last check-in, to CSV.',
    fields: [{ key: 'filter', label: 'Show', type: 'select', options: [{ value: 'all', label: 'All devices' }, { value: 'noncompliant', label: 'Non-compliant only' }, { value: 'stale', label: 'Not checked in for 30 days' }] }, csvPath('.\\intune-devices.csv')],
    build: (v) => [
      `Get-MgDeviceManagementManagedDevice -All${v.filter === 'noncompliant' ? ` -Filter "complianceState eq 'noncompliant'"` : ''} |`,
      ...(v.filter === 'stale' ? ['  Where-Object LastSyncDateTime -lt (Get-Date).AddDays(-30) |'] : []),
      '  Select-Object DeviceName, UserPrincipalName, OperatingSystem, OsVersion, Manufacturer, Model, SerialNumber, ComplianceState, ManagedDeviceOwnerType, LastSyncDateTime |',
      ...csv(v.path, '.\\intune-devices.csv'),
    ],
  },
  {
    key: 'user-devices', group: 'Intune & devices', label: 'Devices for a user', module: 'graph', scopes: ['DeviceManagementManagedDevices.Read.All'],
    summary: 'The Intune devices a user owns or is the primary user of.',
    fields: [user],
    build: (v) => [
      `Get-MgDeviceManagementManagedDevice -Filter ${q(`userPrincipalName eq '${odata(v.user)}'`)} -All |`,
      '  Select-Object DeviceName, OperatingSystem, OsVersion, Model, SerialNumber, ComplianceState, LastSyncDateTime | Format-Table -AutoSize',
    ],
  },
  {
    key: 'device-action', group: 'Intune & devices', label: 'Sync, restart, lock, retire or wipe a device', module: 'graph', scopes: ['DeviceManagementManagedDevices.Read.All', 'DeviceManagementManagedDevices.PrivilegedOperations.All'],
    summary: 'Run an Intune remote action on one device by name.',
    fields: [deviceName, { key: 'action', label: 'Action', type: 'select', options: Object.entries(DEVICE_ACTIONS).map(([value, a]) => ({ value, label: a.label })) }],
    build: (v) => {
      const a = DEVICE_ACTIONS[(v.action as keyof typeof DEVICE_ACTIONS)] ?? DEVICE_ACTIONS.sync
      return [
        ...findDevice(v.device),
        "$device | Select-Object DeviceName, UserPrincipalName, OperatingSystem, SerialNumber | Format-List",
        ...(v.action === 'wipe' || v.action === 'retire' ? ["Read-Host 'Type YES to continue' | ForEach-Object { if ($_ -ne 'YES') { throw 'Stopped' } }"] : []),
        a.cmd,
      ]
    },
  },
  {
    key: 'bulk-sync', group: 'Intune & devices', label: 'Sync every Windows device', module: 'graph', scopes: ['DeviceManagementManagedDevices.Read.All', 'DeviceManagementManagedDevices.PrivilegedOperations.All'],
    summary: 'Push a check-in to all devices of one platform after changing policy.',
    fields: [{ key: 'os', label: 'Platform', type: 'select', options: ['Windows', 'iOS', 'Android', 'macOS'].map((x) => ({ value: x, label: x })) }],
    build: (v) => [
      `Get-MgDeviceManagementManagedDevice -All -Filter ${q(`operatingSystem eq '${v.os}'`)} | ForEach-Object {`,
      '  Sync-MgDeviceManagementManagedDevice -ManagedDeviceId $_.Id',
      '  Write-Host "Sync sent: $($_.DeviceName)"',
      '}',
    ],
  },
  {
    key: 'bitlocker-key', group: 'Intune & devices', label: 'BitLocker recovery key', module: 'graph', scopes: ['BitlockerKey.Read.All', 'Device.Read.All'],
    summary: 'Look up a device’s BitLocker recovery keys. Every lookup is audited.',
    fields: [deviceName],
    build: (v) => [
      `$entra = Get-MgDevice -Filter ${q(`displayName eq '${odata(v.device)}'`)} -All`,
      '$entra | ForEach-Object {',
      '  $d = $_',
      "  Get-MgInformationProtectionBitlockerRecoveryKey -Filter \"deviceId eq '$($d.DeviceId)'\" | ForEach-Object {",
      "    Get-MgInformationProtectionBitlockerRecoveryKey -BitlockerRecoveryKeyId $_.Id -Property key | Select-Object @{n='Device';e={$d.DisplayName}}, Id, CreatedDateTime, Key",
      '  }',
      '} | Format-List',
      "if (-not $entra) { Write-Host 'No device with that name in Entra ID' }",
    ],
  },
  {
    key: 'stale-devices', group: 'Intune & devices', label: 'Stale devices in Entra ID', module: 'graph', scopes: ['Device.ReadWrite.All'], whatIf: true,
    summary: 'Devices that haven’t signed in for months, with an option to disable them.',
    fields: [days('No sign-in for (days)', 180, 1095), { key: 'disable', label: 'Disable them', type: 'bool', defaultOff: true, hint: 'Disable first; delete a few weeks later' }],
    build: (v, o) => [
      `$cutoff = (Get-Date).AddDays(-${num(v.days, 180, 30, 1095)})`,
      '$stale = Get-MgDevice -All -Property Id, DisplayName, OperatingSystem, TrustType, AccountEnabled, ApproximateLastSignInDateTime | Where-Object { $_.AccountEnabled -and $_.ApproximateLastSignInDateTime -lt $cutoff }',
      '$stale | Select-Object DisplayName, OperatingSystem, TrustType, ApproximateLastSignInDateTime | Sort-Object ApproximateLastSignInDateTime | Format-Table -AutoSize',
      ...(on(v.disable) ? [`$stale | ForEach-Object { Update-MgDevice -DeviceId $_.Id -AccountEnabled:$false${wi(o)} }`] : []),
      '# Hybrid-joined devices are managed from on-premises AD: disable them there.',
    ],
  },
  {
    key: 'autopilot', group: 'Intune & devices', label: 'Autopilot devices', module: 'graph', scopes: ['DeviceManagementServiceConfig.Read.All'],
    summary: 'Registered Autopilot hardware with serial, group tag and enrolment state.',
    fields: [csvPath('.\\autopilot.csv')],
    build: (v) => [
      'Get-MgDeviceManagementWindowsAutopilotDeviceIdentity -All |',
      '  Select-Object SerialNumber, Manufacturer, Model, GroupTag, EnrollmentState, LastContactedDateTime |',
      ...csv(v.path, '.\\autopilot.csv'),
    ],
  },
  {
    key: 'compliance-policies', group: 'Intune & devices', label: 'Compliance and configuration policies', module: 'graph', scopes: ['DeviceManagementConfiguration.Read.All'],
    summary: 'List Intune compliance policies and configuration profiles with their last change.',
    fields: [],
    build: () => [
      "Write-Host '== Compliance policies' -ForegroundColor Cyan",
      "Get-MgDeviceManagementDeviceCompliancePolicy -All | Select-Object DisplayName, @{n='Platform';e={$_.AdditionalProperties['@odata.type'] -replace '#microsoft.graph.', ''}}, LastModifiedDateTime | Format-Table -AutoSize",
      "Write-Host '== Configuration profiles' -ForegroundColor Cyan",
      "Get-MgDeviceManagementDeviceConfiguration -All | Select-Object DisplayName, @{n='Type';e={$_.AdditionalProperties['@odata.type'] -replace '#microsoft.graph.', ''}}, LastModifiedDateTime | Format-Table -AutoSize",
      '# Settings catalog profiles: Get-MgBetaDeviceManagementConfigurationPolicy (Microsoft.Graph.Beta).',
    ],
  },

  // ---------- Security & audit ----------
  {
    key: 'sign-ins', group: 'Security & audit', label: 'Sign-in history for a user', module: 'graph', scopes: ['AuditLog.Read.All', 'Directory.Read.All'],
    summary: 'Recent sign-ins with app, IP, location, result and Conditional Access outcome.',
    requires: 'Entra ID P1',
    fields: [user, { key: 'failed', label: 'Failed sign-ins only', type: 'bool', defaultOff: true }, { key: 'top', label: 'How many', type: 'number', placeholder: '50', optional: true, min: 1, max: 1000 }],
    build: (v) => [
      `Get-MgAuditLogSignIn -Filter ${q(`userPrincipalName eq '${odata(v.user.toLowerCase())}'${on(v.failed) ? ' and status/errorCode ne 0' : ''}`)} -Top ${num(v.top, 50, 1, 1000)} |`,
      "  Select-Object CreatedDateTime, AppDisplayName, IpAddress, @{n='Location';e={\"$($_.Location.City), $($_.Location.CountryOrRegion)\"}},",
      "    @{n='Result';e={ if ($_.Status.ErrorCode -eq 0) { 'Success' } else { \"$($_.Status.ErrorCode) $($_.Status.FailureReason)\" } }}, ConditionalAccessStatus, ClientAppUsed |",
      '  Format-Table -AutoSize',
    ],
  },
  {
    key: 'audit-search', group: 'Security & audit', label: 'Search the unified audit log', module: 'exo',
    summary: 'What someone did across Exchange, SharePoint, OneDrive, Teams and Entra, to CSV.',
    requires: 'Audit enabled (it is by default); View-Only Audit Logs role',
    fields: [{ ...user, optional: true, hint: 'Leave empty for everyone' },
      { key: 'ops', label: 'Activities', type: 'text', optional: true, placeholder: 'FileDeleted, New-InboxRule, MailItemsAccessed', hint: 'Comma-separated operation names' },
      days('Days back (max 180)', 7, 180), csvPath('.\\audit-log.csv')],
    build: (v) => [
      `$params = @{ StartDate = (Get-Date).AddDays(-${num(v.days, 7, 1, 180)}); EndDate = Get-Date; ResultSize = 5000; SessionCommand = 'ReturnLargeSet' }`,
      ...(v.user ? [`$params.UserIds = ${q(v.user)}`] : []),
      ...(list(v.ops).length ? [`$params.Operations = @(${list(v.ops).map(q).join(', ')})`] : []),
      '$results = Search-UnifiedAuditLog @params | Sort-Object CreationDate',
      '$results |',
      "  Select-Object CreationDate, UserIds, Operations, RecordType, @{n='Item';e={($_.AuditData | ConvertFrom-Json).ObjectId}}, AuditData |",
      ...csv(v.path, '.\\audit-log.csv'),
      'Write-Host "$(@($results).Count) records (repeat the command to page past 5,000)"',
    ],
  },
  {
    key: 'ca-report', group: 'Security & audit', label: 'Conditional Access policies', module: 'graph', scopes: ['Policy.Read.All'],
    summary: 'Every policy with state, targets and controls, plus a JSON backup of each.',
    fields: [{ key: 'backup', label: 'Save each policy as JSON', type: 'bool' }],
    build: (v) => [
      '$policies = Get-MgIdentityConditionalAccessPolicy -All',
      "$policies | Select-Object DisplayName, State, @{n='Users';e={$_.Conditions.Users.IncludeUsers + $_.Conditions.Users.IncludeGroups -join ', '}}, @{n='Apps';e={$_.Conditions.Applications.IncludeApplications -join ', '}}, @{n='Grant';e={$_.GrantControls.BuiltInControls -join ', '}}, ModifiedDateTime | Format-Table -AutoSize",
      ...(on(v.backup) ? [
        "New-Item -ItemType Directory -Path '.\\ca-backup' -Force | Out-Null",
        "$policies | ForEach-Object { $_ | ConvertTo-Json -Depth 10 | Out-File -FilePath (\".\\ca-backup\\\" + ($_.DisplayName -replace '[^\\w-]', '_') + '.json') -Encoding utf8 }",
        "Write-Host 'Saved to .\\ca-backup'",
      ] : []),
    ],
  },
  {
    key: 'security-check', group: 'Security & audit', label: 'Tenant security quick check', module: ['graph', 'exo'], scopes: ['Policy.Read.All', 'RoleManagement.Read.Directory', 'Directory.Read.All'],
    summary: 'Security defaults, Global Administrator count, CA policies, external forwarding, audit and legacy auth at a glance.',
    fields: [],
    build: () => [
      "$sd = (Get-MgPolicyIdentitySecurityDefaultEnforcementPolicy).IsEnabled",
      "$ga = Get-MgRoleManagementDirectoryRoleDefinition -Filter \"displayName eq 'Global Administrator'\"",
      "$gaCount = @(Get-MgRoleManagementDirectoryRoleAssignment -Filter \"roleDefinitionId eq '$($ga.Id)'\" -All).Count",
      '$ca = Get-MgIdentityConditionalAccessPolicy -All',
      '[pscustomobject]@{',
      "  'Security defaults on'            = $sd",
      "  'Global Administrators (aim 2-4)' = $gaCount",
      "  'CA policies enabled'             = @($ca | Where-Object State -eq 'enabled').Count",
      "  'CA policies report-only'         = @($ca | Where-Object State -eq 'enabledForReportingButNotEnforced').Count",
      "  'Unified audit log on'            = (Get-AdminAuditLogConfig).UnifiedAuditLogIngestionEnabled",
      "  'Auto-forwarding (default policy)' = (Get-HostedOutboundSpamFilterPolicy -Identity Default).AutoForwardingMode",
      "  'SMTP AUTH on for the org'        = -not (Get-TransportConfig).SmtpClientAuthenticationDisabled",
      "  'User consent policy assigned'    = [bool](Get-MgPolicyAuthorizationPolicy).DefaultUserRolePermissions.PermissionGrantPoliciesAssigned",
      '} | Format-List',
    ],
  },
  {
    key: 'compromised', group: 'Security & audit', label: 'Compromised account response', module: ['graph', 'exo'], scopes: ['User.ReadWrite.All', 'User.RevokeSessions.All', 'UserAuthenticationMethod.ReadWrite.All'], whatIf: true,
    summary: 'Block, reset, revoke, then show forwarding, inbox rules, delegates and MFA methods to review.',
    fields: [user],
    build: (v, o) => [
      '# 1. Contain',
      `Update-MgUser -UserId ${q(v.user)} -AccountEnabled:$false${wi(o)}`,
      "$chars = [char[]]'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!#%+?'",
      '$password = -join (1..20 | ForEach-Object { $chars[[Security.Cryptography.RandomNumberGenerator]::GetInt32($chars.Length)] })',
      `Update-MgUser -UserId ${q(v.user)} -PasswordProfile @{ Password = $password; ForceChangePasswordNextSignIn = $true }${wi(o)}`,
      `Revoke-MgUserSignInSession -UserId ${q(v.user)}${wi(o)}`,
      `Set-Mailbox -Identity ${q(v.user)} -ForwardingSmtpAddress $null -ForwardingAddress $null${wi(o)}`,
      '',
      '# 2. Review what the attacker may have changed',
      "Write-Host '== Inbox rules' -ForegroundColor Cyan",
      `Get-InboxRule -Mailbox ${q(v.user)} -IncludeHidden | Select-Object Name, Enabled, ForwardTo, RedirectTo, DeleteMessage, MoveToFolder | Format-Table -AutoSize`,
      "Write-Host '== Mailbox delegates' -ForegroundColor Cyan",
      `Get-MailboxPermission -Identity ${q(v.user)} | Where-Object { -not $_.IsInherited -and $_.User -notlike 'NT AUTHORITY*' } | Format-Table -AutoSize`,
      "Write-Host '== MFA methods' -ForegroundColor Cyan",
      `Get-MgUserAuthenticationMethod -UserId ${q(v.user)} | Select-Object Id, @{n='Method';e={$_.AdditionalProperties['@odata.type'] -replace '#microsoft.graph.', ''}} | Format-Table -AutoSize`,
      "Write-Host '== App consents' -ForegroundColor Cyan",
      `Get-MgUserOauth2PermissionGrant -UserId ${q(v.user)} -All | Select-Object ClientId, Scope | Format-Table -AutoSize`,
      '',
      '# 3. Then: remove unknown rules and MFA methods, check the audit log (MailItemsAccessed, New-InboxRule), re-enable and register MFA with a Temporary Access Pass.',
    ],
  },
  {
    key: 'mailbox-audit', group: 'Security & audit', label: 'Who accessed a mailbox', module: 'exo',
    summary: 'Mailbox audit records: logons and actions by delegates and admins.',
    fields: [mailbox(), days('Days back (max 180)', 30, 180)],
    build: (v) => [
      `Search-MailboxAuditLog -Identity ${q(v.mailbox)} -LogonTypes Delegate, Admin -ShowDetails -StartDate (Get-Date).AddDays(-${num(v.days, 30, 1, 180)}) -EndDate (Get-Date) -ResultSize 2000 |`,
      '  Select-Object LastAccessed, LogonUserDisplayName, LogonType, Operation, ItemSubject, FolderPathName | Format-Table -AutoSize',
      '# Search-MailboxAuditLog is being retired: if it errors, use Search-UnifiedAuditLog -RecordType ExchangeItem, ExchangeItemGroup.',
    ],
  },

  // ---------- Purview ----------
  {
    key: 'content-search', group: 'Purview', label: 'Find and purge an email everywhere', module: 'ipps',
    summary: 'Content search across all mailboxes for a phishing email, then soft or hard delete it.',
    requires: 'eDiscovery Manager role; purge also needs Search And Purge',
    fields: [{ key: 'name', label: 'Search name', type: 'text', placeholder: 'Phish 2026-12-04' },
      { key: 'subject', label: 'Subject', type: 'text', optional: true, placeholder: 'Your invoice is overdue' },
      { key: 'from', label: 'From', type: 'upn', optional: true, placeholder: 'billing@evil.example' },
      { key: 'after', label: 'Received after', type: 'date', optional: true },
      { key: 'purge', label: 'Then', type: 'select', options: [{ value: 'none', label: 'Just search (preview counts)' }, { value: 'SoftDelete', label: 'Soft delete (recoverable by the user)' }, { value: 'HardDelete', label: 'Hard delete' }] }],
    check: (v) => (!v.subject && !v.from ? { subject: 'Give a subject or a sender' } : {}),
    build: (v) => {
      const parts = [...(v.subject ? [`subject:"${v.subject.replace(/"/g, '')}"`] : []), ...(v.from ? [`from:${v.from}`] : []), ...(v.after ? [`received>=${v.after.slice(0, 10)}`] : [])]
      return [
        `New-ComplianceSearch -Name ${q(v.name)} -ExchangeLocation All -ContentMatchQuery ${q(parts.join(' AND '))}`,
        `Start-ComplianceSearch -Identity ${q(v.name)}`,
        `do { Start-Sleep -Seconds 15; $s = Get-ComplianceSearch -Identity ${q(v.name)}; Write-Host "Status: $($s.Status)" } while ($s.Status -ne 'Completed')`,
        'Write-Host "Found $($s.Items) items ($([math]::Round($s.Size / 1MB, 1)) MB)"',
        ...(v.purge && v.purge !== 'none' ? [
          '',
          "Read-Host 'Check the count above. Type YES to purge' | ForEach-Object { if ($_ -ne 'YES') { throw 'Stopped' } }",
          `New-ComplianceSearchAction -SearchName ${q(v.name)} -Purge -PurgeType ${v.purge} -Confirm:$false`,
          '# Purge removes up to 10 items per mailbox per run; run again if needed.',
        ] : []),
      ]
    },
  },
  {
    key: 'retention', group: 'Purview', label: 'Create a retention policy', module: 'ipps', whatIf: true,
    summary: 'Keep (and optionally then delete) content in Exchange, SharePoint, OneDrive and Teams.',
    fields: [{ key: 'name', label: 'Policy name', type: 'text', placeholder: 'Retain 7 years' },
      { key: 'years', label: 'Years', type: 'number', placeholder: '7', min: 1, max: 100 },
      { key: 'action', label: 'At the end', type: 'select', options: [{ value: 'KeepAndDelete', label: 'Delete it' }, { value: 'Keep', label: 'Do nothing (retain only)' }] },
      { key: 'where', label: 'Locations', type: 'select', options: [{ value: 'all', label: 'Exchange, SharePoint and OneDrive' }, { value: 'exo', label: 'Exchange only' }, { value: 'spo', label: 'SharePoint and OneDrive only' }, { value: 'teams', label: 'Teams chats and channel messages' }] }],
    build: (v, o) => {
      const loc = v.where === 'teams' ? '-TeamsChannelLocation All -TeamsChatLocation All'
        : v.where === 'exo' ? '-ExchangeLocation All' : v.where === 'spo' ? '-SharePointLocation All -OneDriveLocation All'
          : '-ExchangeLocation All -SharePointLocation All -OneDriveLocation All'
      return [
        `New-RetentionCompliancePolicy -Name ${q(v.name)} ${loc}${wi(o)}`,
        `New-RetentionComplianceRule -Name ${q(v.name + ' rule')} -Policy ${q(v.name)} -RetentionDuration ${num(v.years, 7, 1, 100) * 365} -RetentionComplianceAction ${v.action} -ExpirationDateOption CreationAgeInDays${wi(o)}`,
        '# Takes up to 7 days to apply everywhere. Policies with Keep can’t be easily reversed if Preservation Lock is turned on.',
      ]
    },
  },
  {
    key: 'purview-overview', group: 'Purview', label: 'Purview overview', module: 'ipps',
    summary: 'Sensitivity labels and label policies, DLP, retention and alert policies in one report.',
    fields: [],
    build: () => [
      "Write-Host '== Sensitivity labels' -ForegroundColor Cyan", 'Get-Label | Select-Object Priority, DisplayName, ContentType, Disabled | Sort-Object Priority | Format-Table -AutoSize',
      "Write-Host '== Label policies' -ForegroundColor Cyan", 'Get-LabelPolicy | Select-Object Name, Labels, Enabled | Format-Table -AutoSize',
      "Write-Host '== DLP policies' -ForegroundColor Cyan", 'Get-DlpCompliancePolicy | Select-Object Name, Mode, Enabled, Workload | Format-Table -AutoSize',
      "Write-Host '== Retention policies' -ForegroundColor Cyan", 'Get-RetentionCompliancePolicy | Select-Object Name, Enabled, Mode, DistributionStatus | Format-Table -AutoSize',
      "Write-Host '== Alert policies' -ForegroundColor Cyan", 'Get-ProtectionAlert | Where-Object Disabled -eq $false | Select-Object Name, Severity, Category | Format-Table -AutoSize',
    ],
  },
  {
    key: 'ediscovery-hold', group: 'Purview', label: 'eDiscovery case with a hold', module: 'ipps', whatIf: true,
    summary: 'Create a case and hold named mailboxes and sites, optionally by keyword.',
    requires: 'eDiscovery Manager role',
    fields: [{ key: 'name', label: 'Case name', type: 'text', placeholder: 'HR-2026-014' },
      { key: 'mailboxes', label: 'Mailboxes', type: 'multiline', placeholder: 'jane@contoso.com' },
      { key: 'sites', label: 'Sites or OneDrives', type: 'multiline', optional: true, placeholder: 'https://contoso-my.sharepoint.com/personal/jane_contoso_com' },
      { key: 'query', label: 'Only hold content matching', type: 'text', optional: true, placeholder: '"Project Falcon" OR falcon' }],
    check: (v) => (list(v.mailboxes).some((m) => !UPN_RE.test(m)) ? { mailboxes: 'One or more addresses aren’t valid' } : {}),
    build: (v, o) => [
      `New-ComplianceCase -Name ${q(v.name)}${wi(o)}`,
      `New-CaseHoldPolicy -Name ${q(v.name + ' hold')} -Case ${q(v.name)} -ExchangeLocation ${list(v.mailboxes).map(q).join(', ')}${list(v.sites).length ? ` -SharePointLocation ${list(v.sites).map(q).join(', ')}` : ''}${wi(o)}`,
      `New-CaseHoldRule -Name ${q(v.name + ' rule')} -Policy ${q(v.name + ' hold')}${v.query ? ` -ContentMatchQuery ${q(v.query)}` : ''}${wi(o)}`,
    ],
    verify: (v) => [`Get-CaseHoldPolicy -Identity ${q(v.name + ' hold')} -DistributionDetail | Select-Object Name, DistributionStatus`],
  },
]

function mailbox() {
  return { key: 'mailbox', label: 'Mailbox', type: 'upn' as const, placeholder: 'ceo@contoso.com' }
}
