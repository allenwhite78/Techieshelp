/** Microsoft Entra ID tasks through Microsoft Graph PowerShell: users, guests, groups, licences, roles and apps. */
import { UPN_RE, csv, csvPath, days, findGroup, groupName, list, num, odata, on, q, user, wi, type Task, type TaskField } from './PowerShellBuilder.core'

/** Make a random password on the machine running the script (PowerShell 7). */
const PASSWORD = [
  '$chars = [char[]]\'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!#%+?\'',
  '$password = -join (1..16 | ForEach-Object { $chars[[Security.Cryptography.RandomNumberGenerator]::GetInt32($chars.Length)] })',
]
const SKUS: TaskField = {
  key: 'sku', label: 'Licence', type: 'select', hint: 'Run “Licences in the tenant” to see yours',
  options: [['SPB', 'Business Premium'], ['O365_BUSINESS_PREMIUM', 'Business Standard'], ['O365_BUSINESS_ESSENTIALS', 'Business Basic'], ['SPE_E3', 'Microsoft 365 E3'], ['SPE_E5', 'Microsoft 365 E5'],
    ['ENTERPRISEPACK', 'Office 365 E3'], ['STANDARDPACK', 'Office 365 E1'], ['SPE_F1', 'Microsoft 365 F3'], ['EXCHANGESTANDARD', 'Exchange Online Plan 1'], ['Microsoft_Teams_Enterprise_New', 'Teams Enterprise']]
    .map(([value, label]) => ({ value, label: `${label} (${value})` })),
}
const ROLES = ['Global Reader', 'User Administrator', 'Helpdesk Administrator', 'Exchange Administrator', 'SharePoint Administrator', 'Teams Administrator',
  'Intune Administrator', 'Security Administrator', 'Security Reader', 'License Administrator', 'Groups Administrator', 'Authentication Administrator',
  'Privileged Role Administrator', 'Conditional Access Administrator', 'Application Administrator', 'Cloud Device Administrator', 'Billing Administrator', 'Reports Reader', 'Global Administrator']
const location: TaskField = { key: 'location', label: 'Usage location', type: 'text', placeholder: 'GB', hint: 'Two-letter country code, needed for licences', pattern: { re: /^[a-z]{2}$/i, message: 'Two letters, e.g. GB or US' } }

export const ENTRA_TASKS: Task[] = [
  // ---------- Users ----------
  {
    key: 'new-user', group: 'Entra: users', label: 'Create a user', module: 'graph', scopes: ['User.ReadWrite.All', 'Organization.Read.All'], whatIf: true,
    summary: 'A new cloud user with a random first password, optionally licensed.',
    fields: [{ key: 'first', label: 'First name', type: 'text', placeholder: 'Jane' }, { key: 'last', label: 'Last name', type: 'text', placeholder: 'Doe' },
      { ...user, label: 'Sign-in name (UPN)' }, location,
      { key: 'title', label: 'Job title', type: 'text', optional: true, placeholder: 'Accountant' }, { key: 'department', label: 'Department', type: 'text', optional: true, placeholder: 'Finance' },
      { ...SKUS, options: [{ value: '', label: 'No licence yet' }, ...SKUS.options!] }],
    build: (v, o) => [
      ...PASSWORD,
      `$params = @{`,
      `  DisplayName       = ${q(`${v.first} ${v.last}`)}`,
      `  GivenName         = ${q(v.first)}`,
      `  Surname           = ${q(v.last)}`,
      `  UserPrincipalName = ${q(v.user)}`,
      `  MailNickname      = ${q(v.user.split('@')[0].replace(/[^a-z0-9._-]/gi, ''))}`,
      `  UsageLocation     = ${q(v.location.toUpperCase())}`,
      ...(v.title ? [`  JobTitle          = ${q(v.title)}`] : []),
      ...(v.department ? [`  Department        = ${q(v.department)}`] : []),
      '  AccountEnabled    = $true',
      '  PasswordProfile   = @{ Password = $password; ForceChangePasswordNextSignIn = $true }',
      '}',
      `$new = New-MgUser @params${wi(o)}`,
      ...(v.sku ? [`$sku = Get-MgSubscribedSku -All | Where-Object SkuPartNumber -eq ${q(v.sku)}`, `Set-MgUserLicense -UserId ${q(v.user)} -AddLicenses @(@{SkuId = $sku.SkuId}) -RemoveLicenses @()${wi(o)}`] : []),
      'Write-Host "First password: $password  (share it securely; they must change it at first sign-in)"',
    ],
    verify: (v) => [`Get-MgUser -UserId ${q(v.user)} -Property DisplayName, UserPrincipalName, UsageLocation, AccountEnabled | Select-Object DisplayName, UserPrincipalName, UsageLocation, AccountEnabled`],
  },
  {
    key: 'reset-password', group: 'Entra: users', label: 'Reset a password', module: 'graph', scopes: ['User.ReadWrite.All'], whatIf: true,
    summary: 'Set a random temporary password that must be changed at next sign-in.',
    requires: 'Helpdesk or User Administrator (Privileged Authentication Administrator for admins)',
    fields: [user, { key: 'revoke', label: 'Also sign them out everywhere', type: 'bool' }],
    build: (v, o) => [
      ...PASSWORD,
      `Update-MgUser -UserId ${q(v.user)} -PasswordProfile @{ Password = $password; ForceChangePasswordNextSignIn = $true }${wi(o)}`,
      ...(on(v.revoke) ? [`Revoke-MgUserSignInSession -UserId ${q(v.user)}${wi(o)}`] : []),
      'Write-Host "Temporary password: $password"',
      '# Synced users: reset on-premises unless password writeback is on.',
    ],
  },
  {
    key: 'update-user', group: 'Entra: users', label: 'Update job title, department or manager', module: 'graph', scopes: ['User.ReadWrite.All'], whatIf: true,
    summary: 'Change profile details shown in Outlook, Teams and the org chart.',
    fields: [user, { key: 'title', label: 'Job title', type: 'text', optional: true, placeholder: 'Finance Manager' },
      { key: 'department', label: 'Department', type: 'text', optional: true, placeholder: 'Finance' },
      { key: 'office', label: 'Office', type: 'text', optional: true, placeholder: 'London' },
      { key: 'phone', label: 'Mobile', type: 'text', optional: true, placeholder: '+44 7700 900123' },
      { key: 'manager', label: 'Manager', type: 'upn', optional: true, placeholder: 'boss@contoso.com' }],
    check: (v) => (!v.title && !v.department && !v.office && !v.phone && !v.manager ? { title: 'Change at least one thing' } : {}),
    build: (v, o) => {
      const props = [['JobTitle', v.title], ['Department', v.department], ['OfficeLocation', v.office], ['MobilePhone', v.phone]].filter(([, x]) => x)
      return [
        ...(props.length ? [`Update-MgUser -UserId ${q(v.user)} ${props.map(([k, x]) => `-${k} ${q(x)}`).join(' ')}${wi(o)}`] : []),
        ...(v.manager ? [
          `$manager = Get-MgUser -UserId ${q(v.manager)}`,
          `Set-MgUserManagerByRef -UserId ${q(v.user)} -BodyParameter @{ '@odata.id' = "https://graph.microsoft.com/v1.0/users/$($manager.Id)" }${wi(o)}`,
        ] : []),
        '# Synced users: change these in on-premises AD.',
      ]
    },
    verify: (v) => [`Get-MgUser -UserId ${q(v.user)} -Property JobTitle, Department, OfficeLocation, MobilePhone -ExpandProperty Manager | Select-Object JobTitle, Department, OfficeLocation, MobilePhone, @{n='Manager';e={$_.Manager.AdditionalProperties.userPrincipalName}}`],
  },
  {
    key: 'enable-user', group: 'Entra: users', label: 'Enable or disable sign-in', module: 'graph', scopes: ['User.ReadWrite.All'], removable: true, removeLabel: 'Disable instead', whatIf: true,
    summary: 'Unblock (or block) an account without touching anything else.',
    fields: [user],
    build: (v, o) => [`Update-MgUser -UserId ${q(v.user)} -AccountEnabled:${o.remove ? '$false' : '$true'}${wi(o)}`],
    verify: (v) => [`Get-MgUser -UserId ${q(v.user)} -Property AccountEnabled | Select-Object AccountEnabled`],
  },
  {
    key: 'rename-upn', group: 'Entra: users', label: 'Change a sign-in name (UPN)', module: 'graph', scopes: ['User.ReadWrite.All'], whatIf: true,
    summary: 'For a name change: the user signs in with the new name; OneDrive links change.',
    fields: [{ ...user, label: 'Current UPN' }, { key: 'newupn', label: 'New UPN', type: 'upn', placeholder: 'jane.smith@contoso.com' }],
    build: (v, o) => [`Update-MgUser -UserId ${q(v.user)} -UserPrincipalName ${q(v.newupn)}${wi(o)}`,
      '# Change the primary email address too (Exchange task), and tell the user to sign out and back in on every device.'],
  },
  {
    key: 'restore-user', group: 'Entra: users', label: 'Restore a deleted user', module: 'graph', scopes: ['User.ReadWrite.All'],
    summary: 'Bring back a user deleted in the last 30 days, with their mailbox and OneDrive.',
    fields: [user],
    build: (v) => [
      `$deleted = Get-MgDirectoryDeletedItemAsUser -All | Where-Object { $_.UserPrincipalName -like ${q(`*${v.user}`)} -or $_.Mail -eq ${q(v.user)} }`,
      '$deleted | Select-Object Id, DisplayName, UserPrincipalName, DeletedDateTime',
      'if (@($deleted).Count -ne 1) { throw "Expected one deleted user, found $(@($deleted).Count)" }',
      'Restore-MgDirectoryDeletedItem -DirectoryObjectId $deleted.Id',
      '# Deleted UPNs are prefixed with the object ID: fix the UPN afterwards if needed, then re-assign licences.',
    ],
  },
  {
    key: 'tap', group: 'Entra: users', label: 'Temporary Access Pass', module: 'graph', scopes: ['UserAuthenticationMethod.ReadWrite.All'],
    summary: 'A time-limited pass to sign in and register MFA or passkeys, e.g. a new starter or a lost phone.',
    requires: 'Temporary Access Pass enabled in Authentication methods; Authentication Administrator',
    fields: [user, { key: 'minutes', label: 'Valid for (minutes)', type: 'number', placeholder: '60', optional: true, min: 10, max: 43200 },
      { key: 'once', label: 'One use only', type: 'bool' }],
    build: (v) => [
      `$tap = New-MgUserAuthenticationTemporaryAccessPassMethod -UserId ${q(v.user)} -BodyParameter @{ lifetimeInMinutes = ${num(v.minutes, 60, 10, 43200)}; isUsableOnce = $${on(v.once)} }`,
      'Write-Host "Temporary Access Pass: $($tap.TemporaryAccessPass)  (valid until $($tap.StartDateTime.AddMinutes($tap.LifetimeInMinutes)) UTC)"',
    ],
  },
  {
    key: 'mfa-methods', group: 'Entra: users', label: 'MFA methods for a user', module: 'graph', scopes: ['UserAuthenticationMethod.ReadWrite.All'],
    summary: 'List registered methods, with an option to remove phone and Authenticator methods so they re-register.',
    fields: [user, { key: 'reset', label: 'Remove phone and Authenticator app methods', type: 'bool', defaultOff: true, hint: 'Use when a phone is lost or the account was compromised' }],
    build: (v) => [
      `Get-MgUserAuthenticationMethod -UserId ${q(v.user)} | Select-Object Id, @{n='Method';e={$_.AdditionalProperties['@odata.type'] -replace '#microsoft.graph.', ''}} | Format-Table -AutoSize`,
      ...(on(v.reset) ? [
        `Get-MgUserAuthenticationPhoneMethod -UserId ${q(v.user)} | ForEach-Object { Remove-MgUserAuthenticationPhoneMethod -UserId ${q(v.user)} -PhoneAuthenticationMethodId $_.Id }`,
        `Get-MgUserAuthenticationMicrosoftAuthenticatorMethod -UserId ${q(v.user)} | ForEach-Object { Remove-MgUserAuthenticationMicrosoftAuthenticatorMethod -UserId ${q(v.user)} -MicrosoftAuthenticatorAuthenticationMethodId $_.Id }`,
        '# A method set as the default must be removed last; if one fails, run it again.',
      ] : []),
    ],
  },

  // ---------- Guests ----------
  {
    key: 'invite-guest', group: 'Entra: guests', label: 'Invite a guest', module: 'graph', scopes: ['User.Invite.All'],
    summary: 'Invite someone from outside, with or without the invitation email.',
    fields: [{ key: 'email', label: 'Guest’s email', type: 'upn', placeholder: 'jo@fabrikam.com' }, { key: 'name', label: 'Display name', type: 'text', placeholder: 'Jo Bloggs (Fabrikam)' },
      { key: 'url', label: 'Send them to', type: 'text', optional: true, placeholder: 'https://myapps.microsoft.com' },
      { key: 'send', label: 'Send the invitation email', type: 'bool' }],
    build: (v) => [
      `$invite = New-MgInvitation -InvitedUserEmailAddress ${q(v.email)} -InvitedUserDisplayName ${q(v.name)} -InviteRedirectUrl ${q(v.url || 'https://myapps.microsoft.com')} -SendInvitationMessage:$${on(v.send)}`,
      "Write-Host \"Redemption link: $($invite.InviteRedeemUrl)\"",
    ],
  },
  {
    key: 'guest-report', group: 'Entra: guests', label: 'Guest accounts report', module: 'graph', scopes: ['User.Read.All', 'AuditLog.Read.All'],
    summary: 'Every guest with when they were invited, whether they accepted and when they last signed in.',
    requires: 'Entra ID P1 for sign-in activity',
    fields: [days('Flag as stale after (days)', 90, 730), csvPath('.\\guests.csv')],
    build: (v) => [
      `$cutoff = (Get-Date).AddDays(-${num(v.days, 90, 1, 730)})`,
      "Get-MgUser -Filter \"userType eq 'Guest'\" -All -Property DisplayName, Mail, CreatedDateTime, ExternalUserState, SignInActivity |",
      "  Select-Object DisplayName, Mail, CreatedDateTime, ExternalUserState, @{n='LastSignIn';e={$_.SignInActivity.LastSignInDateTime}},",
      "    @{n='Stale';e={ -not $_.SignInActivity.LastSignInDateTime -or $_.SignInActivity.LastSignInDateTime -lt $cutoff }} |",
      ...csv(v.path, '.\\guests.csv'),
    ],
  },
  {
    key: 'remove-stale-guests', group: 'Entra: guests', label: 'Remove stale guests', module: 'graph', scopes: ['User.ReadWrite.All', 'AuditLog.Read.All'], whatIf: true,
    summary: 'Delete guests who haven’t signed in for a set time (recoverable for 30 days).',
    requires: 'Entra ID P1 for sign-in activity',
    fields: [days('No sign-in for (days)', 180, 1095)],
    build: (v, o) => [
      `$cutoff = (Get-Date).AddDays(-${num(v.days, 180, 30, 1095)})`,
      "$stale = Get-MgUser -Filter \"userType eq 'Guest'\" -All -Property Id, Mail, CreatedDateTime, SignInActivity |",
      '  Where-Object { $_.CreatedDateTime -lt $cutoff -and (-not $_.SignInActivity.LastSignInDateTime -or $_.SignInActivity.LastSignInDateTime -lt $cutoff) }',
      '$stale | Select-Object Mail, CreatedDateTime, @{n=\'LastSignIn\';e={$_.SignInActivity.LastSignInDateTime}} | Format-Table -AutoSize',
      ...(o.whatIf ? [] : ["Read-Host \"Delete these $(@($stale).Count) guests? Type YES\" | ForEach-Object { if ($_ -ne 'YES') { throw 'Stopped' } }"]),
      `${o.whatIf ? '# ' : ''}$stale | ForEach-Object { Remove-MgUser -UserId $_.Id }`,
      ...(o.whatIf ? ['# Dry run: nothing deleted. Untick -WhatIf to generate the delete.'] : []),
    ],
  },

  // ---------- Groups ----------
  {
    key: 'create-group', group: 'Entra: groups', label: 'Create a group', module: 'graph', scopes: ['Group.ReadWrite.All'], whatIf: true,
    summary: 'A security group, Microsoft 365 group or dynamic group.',
    fields: [{ key: 'name', label: 'Display name', type: 'text', placeholder: 'SG-Finance-Users' },
      { key: 'kind', label: 'Type', type: 'select', options: [{ value: 'security', label: 'Security group' }, { value: 'm365', label: 'Microsoft 365 group' }, { value: 'dynamic', label: 'Dynamic security group' }, { value: 'dynamic-m365', label: 'Dynamic Microsoft 365 group' }] },
      { key: 'description', label: 'Description', type: 'text', optional: true, placeholder: 'Everyone in Finance' },
      { key: 'rule', label: 'Dynamic membership rule', type: 'multiline', optional: true, placeholder: '(user.department -eq "Finance") and (user.accountEnabled -eq true)', hint: 'Dynamic types only. Needs Entra ID P1' },
      { key: 'owner', label: 'Owner', type: 'upn', optional: true, placeholder: 'manager@contoso.com' }],
    check: (v) => (v.kind?.startsWith('dynamic') && !v.rule?.trim() ? { rule: 'A dynamic group needs a rule' } : {}),
    build: (v, o) => {
      const m365 = v.kind === 'm365' || v.kind === 'dynamic-m365'
      const dynamic = v.kind?.startsWith('dynamic')
      const types = [...(m365 ? ["'Unified'"] : []), ...(dynamic ? ["'DynamicMembership'"] : [])]
      return [
        ...(v.owner ? [`$owner = Get-MgUser -UserId ${q(v.owner)}`] : []),
        '$params = @{',
        `  DisplayName     = ${q(v.name)}`,
        ...(v.description ? [`  Description     = ${q(v.description)}`] : []),
        `  MailNickname    = ${q(v.name.replace(/[^a-z0-9-]/gi, '').slice(0, 60) || 'group')}`,
        `  MailEnabled     = $${m365}`,
        `  SecurityEnabled = $${!m365 || dynamic}`,
        `  GroupTypes      = @(${types.join(', ')})`,
        ...(dynamic ? [`  MembershipRule  = ${q(v.rule.replace(/\s*\n\s*/g, ' '))}`, "  MembershipRuleProcessingState = 'On'"] : []),
        ...(v.owner ? ['  \'owners@odata.bind\' = @("https://graph.microsoft.com/v1.0/users/$($owner.Id)")'] : []),
        '}',
        `New-MgGroup -BodyParameter $params${wi(o)}`,
      ]
    },
  },
  {
    key: 'user-groups', group: 'Entra: groups', label: 'Which groups is a user in?', module: 'graph', scopes: ['User.Read.All', 'GroupMember.Read.All'],
    summary: 'Every group (and directory role) a user belongs to, directly or through nesting.',
    fields: [user, { key: 'transitive', label: 'Include nested membership', type: 'bool' }],
    build: (v) => [
      `${on(v.transitive) ? 'Get-MgUserTransitiveMemberOf' : 'Get-MgUserMemberOf'} -UserId ${q(v.user)} -All |`,
      "  Select-Object @{n='Name';e={$_.AdditionalProperties.displayName}}, @{n='Type';e={$_.AdditionalProperties['@odata.type'] -replace '#microsoft.graph.', ''}}, @{n='Mail';e={$_.AdditionalProperties.mail}} |",
      '  Sort-Object Type, Name | Format-Table -AutoSize',
    ],
  },
  {
    key: 'copy-groups', group: 'Entra: groups', label: 'Copy group memberships to another user', module: 'graph', scopes: ['GroupMember.ReadWrite.All', 'User.Read.All'], whatIf: true,
    summary: 'Give a new starter the same groups as a colleague. Dynamic and mail-enabled groups are skipped.',
    fields: [{ ...user, key: 'source', label: 'Copy from' }, { ...user, key: 'target', label: 'Copy to', placeholder: 'new.starter@contoso.com' }],
    build: (v, o) => [
      `$target = Get-MgUser -UserId ${q(v.target)}`,
      `$groups = Get-MgUserMemberOf -UserId ${q(v.source)} -All | Where-Object { $_.AdditionalProperties['@odata.type'] -eq '#microsoft.graph.group' } | ForEach-Object { Get-MgGroup -GroupId $_.Id }`,
      'foreach ($g in $groups) {',
      "  if ($g.GroupTypes -contains 'DynamicMembership') { Write-Host \"Skip (dynamic): $($g.DisplayName)\"; continue }",
      "  if ($g.MailEnabled -and -not ($g.GroupTypes -contains 'Unified')) { Write-Host \"Skip (distribution list or mail-enabled security; use Exchange): $($g.DisplayName)\"; continue }",
      `  New-MgGroupMember -GroupId $g.Id -DirectoryObjectId $target.Id -ErrorAction Continue${wi(o)}`,
      '  Write-Host "Added to $($g.DisplayName)"',
      '}',
    ],
  },
  {
    key: 'group-export', group: 'Entra: groups', label: 'Export group members', module: 'graph', scopes: ['GroupMember.Read.All'],
    summary: 'Members of a group, including nested members if you want, to CSV.',
    fields: [groupName, { key: 'transitive', label: 'Include nested members', type: 'bool', defaultOff: true }, csvPath('.\\group-members.csv')],
    build: (v) => [
      ...findGroup(v.group),
      `${on(v.transitive) ? 'Get-MgGroupTransitiveMember' : 'Get-MgGroupMember'} -GroupId $group.Id -All |`,
      "  Select-Object @{n='Name';e={$_.AdditionalProperties.displayName}}, @{n='UPN';e={$_.AdditionalProperties.userPrincipalName}}, @{n='Type';e={$_.AdditionalProperties['@odata.type'] -replace '#microsoft.graph.', ''}} |",
      ...csv(v.path, '.\\group-members.csv'),
    ],
  },
  {
    key: 'bulk-group-add', group: 'Entra: groups', label: 'Add many users to a group', module: 'graph', scopes: ['GroupMember.ReadWrite.All', 'User.Read.All'], removable: true, whatIf: true,
    summary: 'Paste a list of users to add to, or remove from, a security or Microsoft 365 group.',
    fields: [groupName, { key: 'users', label: 'Users', type: 'multiline', placeholder: 'jane@contoso.com\nsam@contoso.com' }],
    check: (v) => (list(v.users).some((m) => !UPN_RE.test(m)) ? { users: 'One or more addresses aren’t valid' } : {}),
    build: (v, o) => [
      ...findGroup(v.group),
      `$users = @(${list(v.users).map(q).join(', ')})`,
      'foreach ($u in $users) {',
      '  $id = (Get-MgUser -UserId $u).Id',
      o.remove ? `  Remove-MgGroupMemberByRef -GroupId $group.Id -DirectoryObjectId $id${wi(o)}` : `  New-MgGroupMember -GroupId $group.Id -DirectoryObjectId $id -ErrorAction Continue${wi(o)}`,
      '}',
    ],
  },
  {
    key: 'group-owner', group: 'Entra: groups', label: 'Add or remove a group owner', module: 'graph', scopes: ['Group.ReadWrite.All', 'User.Read.All'], removable: true, whatIf: true,
    summary: 'Owners can manage membership themselves, e.g. in My Groups.',
    fields: [groupName, user],
    build: (v, o) => [
      ...findGroup(v.group),
      `$user = Get-MgUser -UserId ${q(v.user)}`,
      o.remove ? `Remove-MgGroupOwnerByRef -GroupId $group.Id -DirectoryObjectId $user.Id${wi(o)}`
        : `New-MgGroupOwnerByRef -GroupId $group.Id -BodyParameter @{ '@odata.id' = "https://graph.microsoft.com/v1.0/users/$($user.Id)" }${wi(o)}`,
    ],
    verify: () => ['Get-MgGroupOwner -GroupId $group.Id | ForEach-Object { $_.AdditionalProperties.userPrincipalName }'],
  },
  {
    key: 'empty-groups', group: 'Entra: groups', label: 'Groups with no members or no owner', module: 'graph', scopes: ['Group.Read.All', 'GroupMember.Read.All'],
    summary: 'Clean-up candidates: empty groups, and Microsoft 365 groups nobody owns.',
    fields: [csvPath('.\\group-hygiene.csv')],
    build: (v) => [
      "Get-MgGroup -All -Property Id, DisplayName, GroupTypes, CreatedDateTime | Where-Object { $_.GroupTypes -notcontains 'DynamicMembership' } | ForEach-Object {",
      '  $members = (Get-MgGroupMember -GroupId $_.Id -Top 1).Count',
      '  $owners  = (Get-MgGroupOwner -GroupId $_.Id -Top 1).Count',
      "  if (-not $members -or (-not $owners -and $_.GroupTypes -contains 'Unified')) {",
      "    [pscustomobject]@{ Group = $_.DisplayName; Type = if ($_.GroupTypes -contains 'Unified') { 'Microsoft 365' } else { 'Security' }; HasMembers = [bool]$members; HasOwner = [bool]$owners; Created = $_.CreatedDateTime }",
      '  }',
      '} |', ...csv(v.path, '.\\group-hygiene.csv'),
    ],
  },

  // ---------- Licences ----------
  {
    key: 'licence-report', group: 'Entra: licences', label: 'Who has which licence', module: 'graph', scopes: ['User.Read.All', 'Organization.Read.All'],
    summary: 'Every user with their licences by name, enabled state and department, to CSV.',
    fields: [csvPath('.\\user-licences.csv')],
    build: (v) => [
      '$names = @{}; Get-MgSubscribedSku -All | ForEach-Object { $names[$_.SkuId] = $_.SkuPartNumber }',
      'Get-MgUser -All -Property DisplayName, UserPrincipalName, AccountEnabled, Department, AssignedLicenses |',
      '  Where-Object { $_.AssignedLicenses } |',
      "  Select-Object DisplayName, UserPrincipalName, AccountEnabled, Department, @{n='Licences';e={($_.AssignedLicenses.SkuId | ForEach-Object { $names[$_] }) -join '; '}} |",
      ...csv(v.path, '.\\user-licences.csv'),
    ],
  },
  {
    key: 'disabled-licensed', group: 'Entra: licences', label: 'Licences on blocked accounts', module: 'graph', scopes: ['User.Read.All', 'Organization.Read.All'],
    summary: 'Sign-in-blocked users still holding paid licences: quick savings.',
    fields: [],
    build: () => [
      '$names = @{}; Get-MgSubscribedSku -All | ForEach-Object { $names[$_.SkuId] = $_.SkuPartNumber }',
      "Get-MgUser -Filter 'accountEnabled eq false' -All -Property DisplayName, UserPrincipalName, AssignedLicenses |",
      '  Where-Object { $_.AssignedLicenses } |',
      "  Select-Object DisplayName, UserPrincipalName, @{n='Licences';e={($_.AssignedLicenses.SkuId | ForEach-Object { $names[$_] }) -join '; '}} | Format-Table -AutoSize",
      '# Check shared mailboxes over 50 GB or on hold before removing their licence.',
    ],
  },
  {
    key: 'bulk-licence', group: 'Entra: licences', label: 'Licence many users from a CSV', module: 'graph', scopes: ['User.ReadWrite.All', 'Organization.Read.All'], removable: true, whatIf: true,
    summary: 'Assign or remove one licence for every UPN in a CSV with a UserPrincipalName column.',
    fields: [{ key: 'csvin', label: 'CSV file', type: 'text', placeholder: '.\\users.csv', hint: 'Needs a UserPrincipalName column' }, SKUS, { ...location, optional: true, hint: 'Set for anyone missing one' }],
    build: (v, o) => [
      `$sku = Get-MgSubscribedSku -All | Where-Object SkuPartNumber -eq ${q(v.sku)}`,
      `foreach ($row in Import-Csv -Path ${q(v.csvin)}) {`,
      '  $upn = $row.UserPrincipalName',
      ...(o.remove ? [`  Set-MgUserLicense -UserId $upn -AddLicenses @() -RemoveLicenses @($sku.SkuId)${wi(o)}`]
        : [...(v.location ? [`  Update-MgUser -UserId $upn -UsageLocation ${q(v.location.toUpperCase())}${wi(o)}`] : []),
          `  Set-MgUserLicense -UserId $upn -AddLicenses @(@{SkuId = $sku.SkuId}) -RemoveLicenses @()${wi(o)}`]),
      '  Write-Host "Done: $upn"',
      '}',
    ],
  },
  {
    key: 'group-licence', group: 'Entra: licences', label: 'Group-based licensing', module: 'graph', scopes: ['Group.ReadWrite.All', 'Organization.Read.All'], removable: true, whatIf: true,
    summary: 'Assign a licence to a group so members get it automatically.',
    requires: 'Entra ID P1 (included in Business Premium and E3/E5)',
    fields: [groupName, SKUS],
    build: (v, o) => [
      ...findGroup(v.group),
      `$sku = Get-MgSubscribedSku -All | Where-Object SkuPartNumber -eq ${q(v.sku)}`,
      o.remove ? `Set-MgGroupLicense -GroupId $group.Id -AddLicenses @() -RemoveLicenses @($sku.SkuId)${wi(o)}`
        : `Set-MgGroupLicense -GroupId $group.Id -AddLicenses @(@{SkuId = $sku.SkuId}) -RemoveLicenses @()${wi(o)}`,
    ],
    verify: () => ["Get-MgGroup -GroupId $group.Id -Property AssignedLicenses | Select-Object -ExpandProperty AssignedLicenses"],
  },
  {
    key: 'disable-plans', group: 'Entra: licences', label: 'Turn off apps inside a licence', module: 'graph', scopes: ['User.ReadWrite.All', 'Organization.Read.All'], whatIf: true,
    summary: 'Keep the licence but disable service plans such as Viva Engage or Sway for one user.',
    fields: [user, SKUS, { key: 'plans', label: 'Service plans to turn off', type: 'text', placeholder: 'YAMMER_ENTERPRISE, SWAY', hint: 'Leave empty to just list the plans in the licence', optional: true }],
    build: (v, o) => [
      `$sku = Get-MgSubscribedSku -All | Where-Object SkuPartNumber -eq ${q(v.sku)}`,
      ...(list(v.plans).length ? [
        `$off = $sku.ServicePlans | Where-Object ServicePlanName -in @(${list(v.plans).map((p) => q(p.toUpperCase())).join(', ')}) | Select-Object -ExpandProperty ServicePlanId`,
        `Set-MgUserLicense -UserId ${q(v.user)} -AddLicenses @(@{ SkuId = $sku.SkuId; DisabledPlans = @($off) }) -RemoveLicenses @()${wi(o)}`,
        '# DisabledPlans replaces the list: include any plans that were already off.',
      ] : ['$sku.ServicePlans | Select-Object ServicePlanName, ProvisioningStatus | Format-Table -AutoSize']),
    ],
  },

  // ---------- Roles & apps ----------
  {
    key: 'admin-roles', group: 'Entra: roles & apps', label: 'Who has admin roles', module: 'graph', scopes: ['RoleManagement.Read.Directory', 'User.Read.All'],
    summary: 'Every active admin role assignment, including Global Administrators.',
    fields: [csvPath('.\\admin-roles.csv')],
    build: (v) => [
      '$roles = @{}; Get-MgRoleManagementDirectoryRoleDefinition -All | ForEach-Object { $roles[$_.Id] = $_.DisplayName }',
      'Get-MgRoleManagementDirectoryRoleAssignment -All -ExpandProperty Principal |',
      "  Select-Object @{n='Role';e={$roles[$_.RoleDefinitionId]}}, @{n='Who';e={$_.Principal.AdditionalProperties.userPrincipalName ?? $_.Principal.AdditionalProperties.displayName}},",
      "    @{n='Type';e={$_.Principal.AdditionalProperties['@odata.type'] -replace '#microsoft.graph.', ''}}, DirectoryScopeId |",
      '  Sort-Object Role |', ...csv(v.path, '.\\admin-roles.csv'),
      '# PIM-eligible assignments are listed with Get-MgRoleManagementDirectoryRoleEligibilitySchedule.',
    ],
  },
  {
    key: 'assign-role', group: 'Entra: roles & apps', label: 'Give or remove an admin role', module: 'graph', scopes: ['RoleManagement.ReadWrite.Directory', 'User.Read.All'], removable: true, whatIf: true,
    summary: 'A permanent, tenant-wide role assignment. Prefer PIM for privileged roles.',
    fields: [user, { key: 'role', label: 'Role', type: 'select', options: ROLES.map((r) => ({ value: r, label: r })) }],
    build: (v, o) => [
      `$user = Get-MgUser -UserId ${q(v.user)}`,
      `$role = Get-MgRoleManagementDirectoryRoleDefinition -Filter ${q(`displayName eq '${odata(v.role)}'`)}`,
      o.remove
        ? `Get-MgRoleManagementDirectoryRoleAssignment -Filter "principalId eq '$($user.Id)' and roleDefinitionId eq '$($role.Id)'" | ForEach-Object { Remove-MgRoleManagementDirectoryRoleAssignment -UnifiedRoleAssignmentId $_.Id${wi(o)} }`
        : `New-MgRoleManagementDirectoryRoleAssignment -PrincipalId $user.Id -RoleDefinitionId $role.Id -DirectoryScopeId '/'${wi(o)}`,
    ],
  },
  {
    key: 'app-secrets', group: 'Entra: roles & apps', label: 'App secrets and certificates expiring', module: 'graph', scopes: ['Application.Read.All'],
    summary: 'App registrations whose client secrets or certificates expire soon or already have.',
    fields: [days('Expiring within (days)', 30, 365)],
    build: (v) => [
      `$limit = (Get-Date).AddDays(${num(v.days, 30, 1, 365)})`,
      'Get-MgApplication -All -Property DisplayName, AppId, PasswordCredentials, KeyCredentials | ForEach-Object {',
      '  $app = $_',
      "  @($app.PasswordCredentials | Select-Object @{n='Kind';e={'Secret'}}, DisplayName, EndDateTime) + @($app.KeyCredentials | Select-Object @{n='Kind';e={'Certificate'}}, DisplayName, EndDateTime) |",
      '    Where-Object { $_.EndDateTime -lt $limit } |',
      "    Select-Object @{n='App';e={$app.DisplayName}}, @{n='AppId';e={$app.AppId}}, Kind, @{n='Name';e={$_.DisplayName}}, EndDateTime, @{n='Expired';e={$_.EndDateTime -lt (Get-Date)}}",
      '} | Sort-Object EndDateTime | Format-Table -AutoSize',
    ],
  },
  {
    key: 'app-consents', group: 'Entra: roles & apps', label: 'Apps users have consented to', module: 'graph', scopes: ['Directory.Read.All'],
    summary: 'Delegated permission grants: spot risky apps with mail or file access.',
    fields: [csvPath('.\\app-consents.csv')],
    build: (v) => [
      '$sp = @{}; Get-MgServicePrincipal -All -Property Id, DisplayName | ForEach-Object { $sp[$_.Id] = $_.DisplayName }',
      'Get-MgOauth2PermissionGrant -All |',
      "  Select-Object @{n='App';e={$sp[$_.ClientId]}}, @{n='API';e={$sp[$_.ResourceId]}}, ConsentType, @{n='User';e={ if ($_.PrincipalId) { (Get-MgUser -UserId $_.PrincipalId -ErrorAction SilentlyContinue).UserPrincipalName } else { 'All users (admin consent)' } }}, Scope |",
      ...csv(v.path, '.\\app-consents.csv'),
      '# Look out for Mail.Read, Mail.Send, Files.ReadWrite.All and offline_access on apps you don’t recognise.',
    ],
  },

  // ---------- Reports ----------
  {
    key: 'stale-users', group: 'Entra: reports', label: 'Users who haven’t signed in', module: 'graph', scopes: ['User.Read.All', 'AuditLog.Read.All'],
    summary: 'Enabled members with no sign-in for a set time, with their licences.',
    requires: 'Entra ID P1 for sign-in activity',
    fields: [days('No sign-in for (days)', 90, 730), csvPath('.\\stale-users.csv')],
    build: (v) => [
      `$cutoff = (Get-Date).AddDays(-${num(v.days, 90, 1, 730)})`,
      "Get-MgUser -Filter \"accountEnabled eq true and userType eq 'Member'\" -All -Property DisplayName, UserPrincipalName, CreatedDateTime, SignInActivity, AssignedLicenses |",
      '  Where-Object { $_.CreatedDateTime -lt $cutoff -and (-not $_.SignInActivity.LastSignInDateTime -or $_.SignInActivity.LastSignInDateTime -lt $cutoff) } |',
      "  Select-Object DisplayName, UserPrincipalName, @{n='LastSignIn';e={$_.SignInActivity.LastSignInDateTime}}, @{n='Licensed';e={[bool]$_.AssignedLicenses}} |",
      ...csv(v.path, '.\\stale-users.csv'),
    ],
  },
  {
    key: 'mfa-registration', group: 'Entra: reports', label: 'MFA registration report', module: 'graph', scopes: ['AuditLog.Read.All', 'UserAuthenticationMethod.Read.All'],
    summary: 'Who is registered for MFA and passwordless, and which methods they use.',
    requires: 'Entra ID P1',
    fields: [{ key: 'only', label: 'Only show people without MFA', type: 'bool', defaultOff: true }, csvPath('.\\mfa-registration.csv')],
    build: (v) => [
      'Get-MgReportAuthenticationMethodUserRegistrationDetail -All |',
      ...(on(v.only) ? ['  Where-Object { -not $_.IsMfaRegistered } |'] : []),
      "  Select-Object UserPrincipalName, UserDisplayName, IsAdmin, IsMfaRegistered, IsPasswordlessCapable, DefaultMfaMethod, @{n='Methods';e={$_.MethodsRegistered -join ', '}} |",
      ...csv(v.path, '.\\mfa-registration.csv'),
    ],
  },
  {
    key: 'new-users-report', group: 'Entra: reports', label: 'Recently created accounts', module: 'graph', scopes: ['User.Read.All'],
    summary: 'Users and guests created in the last few days: useful after an incident or for a joiners check.',
    fields: [days('Created in the last (days)', 7, 365)],
    build: (v) => [
      `$since = (Get-Date).AddDays(-${num(v.days, 7, 1, 365)})`,
      'Get-MgUser -All -Property DisplayName, UserPrincipalName, UserType, CreatedDateTime, AccountEnabled, OnPremisesSyncEnabled |',
      '  Where-Object CreatedDateTime -gt $since | Sort-Object CreatedDateTime -Descending |',
      "  Select-Object CreatedDateTime, DisplayName, UserPrincipalName, UserType, AccountEnabled, @{n='Synced';e={[bool]$_.OnPremisesSyncEnabled}} | Format-Table -AutoSize",
    ],
  },
]
