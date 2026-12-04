/** Teams, Teams Phone, SharePoint and OneDrive, and Microsoft 365 usage reports. */
import { DOMAIN_RE, E164_RE, UPN_RE, csv, csvPath, findTeam, list, num, on, q, siteUrl, teamName, tenant, user, wi, type Task, type TaskField } from './PowerShellBuilder.core'

const POLICY_TYPES: Record<string, { label: string; cmd: string; type: string }> = {
  meeting: { label: 'Meeting policy', cmd: 'Grant-CsTeamsMeetingPolicy', type: 'TeamsMeetingPolicy' },
  messaging: { label: 'Messaging policy', cmd: 'Grant-CsTeamsMessagingPolicy', type: 'TeamsMessagingPolicy' },
  appsetup: { label: 'App setup policy (pinned apps)', cmd: 'Grant-CsTeamsAppSetupPolicy', type: 'TeamsAppSetupPolicy' },
  apppermission: { label: 'App permission policy', cmd: 'Grant-CsTeamsAppPermissionPolicy', type: 'TeamsAppPermissionPolicy' },
  calling: { label: 'Calling policy', cmd: 'Grant-CsTeamsCallingPolicy', type: 'TeamsCallingPolicy' },
  update: { label: 'Update policy (preview features)', cmd: 'Grant-CsTeamsUpdateManagementPolicy', type: 'TeamsUpdateManagementPolicy' },
  voicerouting: { label: 'Voice routing policy (Direct Routing)', cmd: 'Grant-CsOnlineVoiceRoutingPolicy', type: 'OnlineVoiceRoutingPolicy' },
}
const SHARING: TaskField = {
  key: 'sharing', label: 'Sharing', type: 'select', options: [
    { value: 'Disabled', label: 'Only people in the organisation' },
    { value: 'ExistingExternalUserSharingOnly', label: 'Existing guests only' },
    { value: 'ExternalUserSharingOnly', label: 'New and existing guests' },
    { value: 'ExternalUserAndGuestSharing', label: 'Anyone (including “Anyone” links)' },
  ],
}
const REPORTS: Record<string, { label: string; cmd: string }> = {
  active: { label: 'Microsoft 365 active users', cmd: 'Get-MgReportOffice365ActiveUserDetail' },
  apps: { label: 'Microsoft 365 apps usage', cmd: 'Get-MgReportM365AppUserDetail' },
  mailbox: { label: 'Mailbox usage', cmd: 'Get-MgReportMailboxUsageDetail' },
  email: { label: 'Email activity', cmd: 'Get-MgReportEmailActivityUserDetail' },
  onedrive: { label: 'OneDrive usage', cmd: 'Get-MgReportOneDriveUsageAccountDetail' },
  sharepoint: { label: 'SharePoint site usage', cmd: 'Get-MgReportSharePointSiteUsageDetail' },
  teams: { label: 'Teams user activity', cmd: 'Get-MgReportTeamUserActivityUserDetail' },
  teamsdevice: { label: 'Teams device usage', cmd: 'Get-MgReportTeamDeviceUsageUserDetail' },
}

export const TEAMS_SPO_TASKS: Task[] = [
  // ---------- Teams ----------
  {
    key: 'new-team', group: 'Teams', label: 'Create a team with channels', module: 'teams',
    summary: 'A new private or public team, its owner and a set of standard channels.',
    fields: [teamName, { key: 'description', label: 'Description', type: 'text', optional: true, placeholder: 'Finance department' },
      { key: 'visibility', label: 'Privacy', type: 'select', options: [{ value: 'Private', label: 'Private' }, { value: 'Public', label: 'Public (anyone in the organisation can join)' }] },
      { ...user, key: 'owner', label: 'Owner' },
      { key: 'channels', label: 'Channels', type: 'text', optional: true, placeholder: 'Month End, Payroll, Audit' }],
    build: (v) => [
      `$team = New-Team -DisplayName ${q(v.team)} -Visibility ${v.visibility}${v.description ? ` -Description ${q(v.description)}` : ''} -Owner ${q(v.owner)}`,
      ...list(v.channels).map((c) => `New-TeamChannel -GroupId $team.GroupId -DisplayName ${q(c)} | Out-Null`),
      'Write-Host "Created team $($team.GroupId)"',
    ],
    verify: () => ['Get-TeamChannel -GroupId $team.GroupId | Select-Object DisplayName, MembershipType'],
  },
  {
    key: 'team-member', group: 'Teams', label: 'Add or remove team members', module: 'teams', removable: true,
    summary: 'Members or owners of a team, one or many at a time.',
    fields: [teamName, { key: 'users', label: 'People', type: 'multiline', placeholder: 'jane@contoso.com, sam@contoso.com' },
      { key: 'role', label: 'As', type: 'select', options: [{ value: 'Member', label: 'Member' }, { value: 'Owner', label: 'Owner' }] }],
    check: (v) => (list(v.users).some((m) => !UPN_RE.test(m)) ? { users: 'One or more addresses aren’t valid' } : {}),
    build: (v, o) => [
      ...findTeam(v.team),
      ...list(v.users).map((u) => o.remove
        ? `Remove-TeamUser -GroupId $team.GroupId -User ${q(u)}${v.role === 'Owner' ? ' -Role Owner   # demotes to member' : ''}`
        : `Add-TeamUser -GroupId $team.GroupId -User ${q(u)} -Role ${v.role}`),
    ],
    verify: () => ['Get-TeamUser -GroupId $team.GroupId | Select-Object User, Role | Format-Table -AutoSize'],
  },
  {
    key: 'teams-report', group: 'Teams', label: 'Teams, owners and members report', module: 'teams',
    summary: 'Every team with privacy, owner and member counts; flags teams with fewer than two owners.',
    fields: [csvPath('.\\teams.csv')],
    build: (v) => [
      'Get-Team | ForEach-Object {',
      '  $users = Get-TeamUser -GroupId $_.GroupId',
      "  $owners = @($users | Where-Object Role -eq 'owner')",
      "  [pscustomobject]@{ Team = $_.DisplayName; Visibility = $_.Visibility; Archived = $_.Archived; Owners = $owners.Count; Members = @($users).Count; OwnerNames = ($owners.User -join '; '); NeedsOwner = $owners.Count -lt 2 }",
      '} |', ...csv(v.path, '.\\teams.csv'),
    ],
  },
  {
    key: 'archive-team', group: 'Teams', label: 'Archive a team', module: 'teams', removable: true, removeLabel: 'Unarchive instead',
    summary: 'Make a finished team read-only (and its SharePoint site too, if you choose).',
    fields: [teamName, { key: 'site', label: 'Make the SharePoint site read-only too', type: 'bool' }],
    build: (v, o) => [...findTeam(v.team),
      o.remove ? 'Set-TeamArchivedState -GroupId $team.GroupId -Archived:$false' : `Set-TeamArchivedState -GroupId $team.GroupId -Archived:$true -SetSpoSiteReadOnlyForMembers:$${on(v.site)}`],
  },
  {
    key: 'teams-policy', group: 'Teams', label: 'Assign a Teams policy', module: 'teams', removable: true, removeLabel: 'Reset to the Global default',
    summary: 'Meeting, messaging, app setup, calling and other policies for one user or a group.',
    fields: [{ key: 'kind', label: 'Policy type', type: 'select', options: Object.entries(POLICY_TYPES).map(([value, p]) => ({ value, label: p.label })) },
      { key: 'teamspolicy', label: 'Policy name', type: 'text', placeholder: 'e.g. RestrictedAnonymousAccess', hint: 'Get-CsTeamsMeetingPolicy (etc.) lists them' },
      { ...user, optional: true, hint: 'A single user…' },
      { key: 'dl', label: '…or a group (by email)', type: 'upn', optional: true, placeholder: 'sg-frontline@contoso.com' }],
    check: (v) => (!v.user && !v.dl ? { user: 'Give a user or a group' } : {}),
    build: (v, o) => {
      const p = POLICY_TYPES[v.kind] ?? POLICY_TYPES.meeting
      const name = o.remove ? '$null' : q(v.teamspolicy)
      return [
        ...(v.user ? [`${p.cmd} -Identity ${q(v.user)} -PolicyName ${name}`] : []),
        ...(v.dl && !o.remove ? [`${p.cmd} -Group ${q(v.dl)} -PolicyName ${name} -Rank 1`, '# Group assignments apply where a user has no direct assignment. Rank decides between groups.'] : []),
        ...(v.dl && o.remove ? [`Get-CsGroupPolicyAssignment -PolicyType ${p.type} | Format-Table GroupId, PolicyName, Priority`,
          `# Remove-CsGroupPolicyAssignment -GroupId <GroupId of ${v.dl.replace(/[`"$]/g, '')} from the list above> -PolicyType ${p.type}`] : []),
      ]
    },
    verify: (v) => (v.user ? [`Get-CsOnlineUser -Identity ${q(v.user)} | Select-Object TeamsMeetingPolicy, TeamsMessagingPolicy, TeamsAppSetupPolicy, TeamsCallingPolicy, OnlineVoiceRoutingPolicy`] : []),
  },
  {
    key: 'teams-federation', group: 'Teams', label: 'Allow or block an external domain', module: 'teams', removable: true, removeLabel: 'Remove from the list',
    summary: 'External access (chat and calls with other organisations) for specific domains.',
    fields: [{ key: 'domain', label: 'Domain', type: 'text', placeholder: 'fabrikam.com', pattern: { re: DOMAIN_RE, message: 'Use a domain, e.g. fabrikam.com' } },
      { key: 'list', label: 'List', type: 'select', options: [{ value: 'allow', label: 'Allowed domains' }, { value: 'block', label: 'Blocked domains' }] }],
    build: (v, o) => v.list === 'block'
      ? [`$d = New-CsEdgeDomainPattern -Domain ${q(v.domain)}`, `Set-CsTenantFederationConfiguration -BlockedDomains @{${o.remove ? 'Remove' : 'Add'}=$d}`]
      : [`Set-CsTenantFederationConfiguration -AllowedDomainsAsAList @{${o.remove ? 'Remove' : 'Add'}=${q(v.domain)}}`,
        '# An allow list means only listed domains can chat with you. Leave it empty to allow everyone except blocked domains.'],
    verify: () => ['Get-CsTenantFederationConfiguration | Select-Object AllowFederatedUsers, AllowedDomains, BlockedDomains'],
  },

  // ---------- Teams Phone ----------
  {
    key: 'phone-number', group: 'Teams Phone', label: 'Give a user a phone number', module: 'teams', removable: true, removeLabel: 'Remove their number',
    summary: 'Assign a Calling Plan, Operator Connect or Direct Routing number and enable Enterprise Voice.',
    requires: 'Teams Phone licence (and a Calling Plan for Microsoft numbers)',
    fields: [user, { key: 'number', label: 'Number (E.164)', type: 'text', placeholder: '+442071234567', pattern: { re: E164_RE, message: 'Use E.164, e.g. +442071234567' } },
      { key: 'kind', label: 'Number type', type: 'select', options: [{ value: 'CallingPlan', label: 'Calling Plan' }, { value: 'OperatorConnect', label: 'Operator Connect' }, { value: 'DirectRouting', label: 'Direct Routing' }] },
      { key: 'route', label: 'Voice routing policy', type: 'text', optional: true, placeholder: 'UK-National', hint: 'Direct Routing only' },
      { key: 'emergency', label: 'Emergency location ID', type: 'text', optional: true, hint: 'Needed for Calling Plan and Operator Connect numbers' }],
    build: (v, o) => o.remove
      ? [`Remove-CsPhoneNumberAssignment -Identity ${q(v.user)} -RemoveAll`]
      : [`Set-CsPhoneNumberAssignment -Identity ${q(v.user)} -PhoneNumber ${q(v.number)} -PhoneNumberType ${v.kind}${v.emergency ? ` -LocationId ${q(v.emergency)}` : ''}`,
        ...(v.kind === 'DirectRouting' && v.route ? [`Grant-CsOnlineVoiceRoutingPolicy -Identity ${q(v.user)} -PolicyName ${q(v.route)}`] : [])],
    verify: (v) => [`Get-CsOnlineUser -Identity ${q(v.user)} | Select-Object DisplayName, LineURI, EnterpriseVoiceEnabled, OnlineVoiceRoutingPolicy`],
  },
  {
    key: 'phone-report', group: 'Teams Phone', label: 'Phone numbers report', module: 'teams',
    summary: 'Every assigned number with its user or resource account, and every unassigned number.',
    fields: [csvPath('.\\phone-numbers.csv')],
    build: (v) => [
      'Get-CsPhoneNumberAssignment -Top 1000 |',
      "  Select-Object TelephoneNumber, NumberType, ActivationState, @{n='AssignedTo';e={ if ($_.AssignedPstnTargetId) { (Get-CsOnlineUser -Identity $_.AssignedPstnTargetId -ErrorAction SilentlyContinue).UserPrincipalName } else { '(unassigned)' } }}, City, Capability |",
      ...csv(v.path, '.\\phone-numbers.csv'),
    ],
  },
  {
    key: 'call-forward', group: 'Teams Phone', label: 'Call forwarding for a user', module: 'teams', removable: true, removeLabel: 'Turn forwarding off',
    summary: 'Forward a user’s calls to a number or colleague, immediately or when unanswered.',
    fields: [user, { key: 'target', label: 'Forward to', type: 'text', placeholder: '+447700900123 or sam@contoso.com', hint: 'A number in E.164 or a user’s sign-in name' },
      { key: 'when', label: 'When', type: 'select', options: [{ value: 'immediate', label: 'Always, immediately' }, { value: 'unanswered', label: 'When unanswered' }] }],
    check: (v) => (v.target && !E164_RE.test(v.target) && !UPN_RE.test(v.target) ? { target: 'Use +44… or an email address' } : {}),
    build: (v, o) => {
      const target = E164_RE.test(v.target) ? q(v.target) : q(`sip:${v.target}`)
      if (o.remove) return [`Set-CsUserCallingSettings -Identity ${q(v.user)} -IsForwardingEnabled $false`, `Set-CsUserCallingSettings -Identity ${q(v.user)} -IsUnansweredEnabled $false`]
      return v.when === 'unanswered'
        ? [`Set-CsUserCallingSettings -Identity ${q(v.user)} -IsUnansweredEnabled $true -UnansweredTargetType SingleTarget -UnansweredTarget ${target} -UnansweredDelay 00:00:20`]
        : [`Set-CsUserCallingSettings -Identity ${q(v.user)} -IsForwardingEnabled $true -ForwardingType Immediate -ForwardingTargetType SingleTarget -ForwardingTarget ${target}`]
    },
    verify: (v) => [`Get-CsUserCallingSettings -Identity ${q(v.user)}`],
  },

  // ---------- SharePoint & OneDrive ----------
  {
    key: 'site-storage', group: 'SharePoint & OneDrive', label: 'Site storage and activity report', module: 'spo',
    summary: 'Every site with storage used, quota, sharing setting and last change, to CSV.',
    fields: [tenant, { key: 'onedrive', label: 'OneDrives instead of sites', type: 'bool', defaultOff: true }, csvPath('.\\sites.csv')],
    build: (v) => [
      `Get-SPOSite -Limit All${on(v.onedrive) ? " -IncludePersonalSite $true -Filter \"Url -like '-my.sharepoint.com/personal/'\"" : ''} |`,
      "  Select-Object Url, Title, Owner, @{n='UsedGB';e={[math]::Round($_.StorageUsageCurrent / 1024, 2)}}, @{n='QuotaGB';e={[math]::Round($_.StorageQuota / 1024, 0)}}, SharingCapability, LastContentModifiedDate, LockState |",
      '  Sort-Object UsedGB -Descending |', ...csv(v.path, on(v.onedrive) ? '.\\onedrives.csv' : '.\\sites.csv'),
    ],
  },
  {
    key: 'site-admin', group: 'SharePoint & OneDrive', label: 'Make someone a site collection admin', module: 'spo', removable: true,
    summary: 'Full control of a site, e.g. to sort out permissions.',
    fields: [tenant, siteUrl, user],
    build: (v, o) => [`Set-SPOUser -Site ${q(v.site)} -LoginName ${q(v.user)} -IsSiteCollectionAdmin $${!o.remove}`],
    verify: (v) => [`Get-SPOUser -Site ${q(v.site)} -Limit All | Where-Object IsSiteAdmin | Select-Object DisplayName, LoginName`],
  },
  {
    key: 'onedrive-access', group: 'SharePoint & OneDrive', label: 'Give a manager a leaver’s OneDrive', module: 'spo', removable: true,
    summary: 'Find a user’s OneDrive and make their manager an admin of it, so they can move files.',
    fields: [tenant, { ...user, label: 'Leaver' }, { ...user, key: 'manager', label: 'Give access to', placeholder: 'manager@contoso.com' }],
    build: (v, o) => [
      `$od = Get-SPOSite -IncludePersonalSite $true -Limit All -Filter "Url -like '-my.sharepoint.com/personal/'" | Where-Object Owner -eq ${q(v.user)}`,
      "if (-not $od) { throw 'No OneDrive found for that user' }",
      `Set-SPOUser -Site $od.Url -LoginName ${q(v.manager)} -IsSiteCollectionAdmin $${!o.remove}`,
      'Write-Host "OneDrive: $($od.Url)"',
      '# Deleted users’ OneDrives are kept for the retention period set in the SharePoint admin centre (30 days by default).',
    ],
  },
  {
    key: 'site-sharing', group: 'SharePoint & OneDrive', label: 'External sharing for a site', module: 'spo',
    summary: 'Tighten or open sharing for one site. It can’t be more open than the tenant setting.',
    fields: [tenant, siteUrl, SHARING],
    build: (v) => [`Set-SPOSite -Identity ${q(v.site)} -SharingCapability ${v.sharing}`],
    verify: (v) => [`Get-SPOSite -Identity ${q(v.site)} | Select-Object Url, SharingCapability`],
  },
  {
    key: 'site-quota', group: 'SharePoint & OneDrive', label: 'Storage limit for a site', module: 'spo',
    summary: 'Set a site’s storage quota and warning level (manual storage management only).',
    fields: [tenant, siteUrl, { key: 'quota', label: 'Limit (GB)', type: 'number', placeholder: '100', min: 1, max: 25600 },
      { key: 'warn', label: 'Warn at (%)', type: 'number', placeholder: '90', optional: true, min: 1, max: 100 }],
    build: (v) => {
      const mb = num(v.quota, 100, 1) * 1024
      return [`Set-SPOSite -Identity ${q(v.site)} -StorageQuota ${mb} -StorageQuotaWarningLevel ${Math.round(mb * num(v.warn, 90, 1, 100) / 100)}`,
        '# Fails if the tenant uses automatic storage management (SharePoint admin centre > Settings > Site storage limits).']
    },
  },
  {
    key: 'site-lock', group: 'SharePoint & OneDrive', label: 'Lock a site', module: 'spo', removable: true, removeLabel: 'Unlock',
    summary: 'Make a site read-only or block all access, e.g. during an incident or migration.',
    fields: [tenant, siteUrl, { key: 'state', label: 'Lock', type: 'select', options: [{ value: 'ReadOnly', label: 'Read only' }, { value: 'NoAccess', label: 'No access' }] }],
    build: (v, o) => [`Set-SPOSite -Identity ${q(v.site)} -LockState ${o.remove ? 'Unlock' : v.state}`],
  },
  {
    key: 'new-site', group: 'SharePoint & OneDrive', label: 'Create a communication site', module: 'spo',
    summary: 'A new communication site (intranet-style) with an owner. Team sites come with a team or Microsoft 365 group.',
    fields: [tenant, { ...siteUrl, placeholder: 'https://contoso.sharepoint.com/sites/news' }, { key: 'title', label: 'Title', type: 'text', placeholder: 'Company News' }, { ...user, key: 'owner', label: 'Owner' }],
    build: (v) => [`New-SPOSite -Url ${q(v.site)} -Title ${q(v.title)} -Owner ${q(v.owner)} -Template 'SITEPAGEPUBLISHING#0' -StorageQuota 1024`],
  },
  {
    key: 'restore-site', group: 'SharePoint & OneDrive', label: 'Restore a deleted site', module: 'spo',
    summary: 'List sites in the recycle bin (kept 93 days) and restore one.',
    fields: [tenant, { ...siteUrl, optional: true, hint: 'Leave empty to just list deleted sites' }],
    build: (v) => [
      'Get-SPODeletedSite -Limit All | Select-Object Url, Title, DeletionTime, DaysRemaining | Format-Table -AutoSize',
      ...(v.site ? [`Restore-SPODeletedSite -Identity ${q(v.site)}`, '# Group-connected sites: restore the Microsoft 365 group in Entra instead; the site comes back with it.'] : []),
    ],
  },
  {
    key: 'site-guests', group: 'SharePoint & OneDrive', label: 'Guests with access to a site', module: 'spo',
    summary: 'External users listed on a site, for an access review.',
    fields: [tenant, siteUrl],
    build: (v) => [`Get-SPOUser -Site ${q(v.site)} -Limit All | Where-Object { $_.LoginName -like '*#ext#*' -or $_.LoginName -like '*urn:spo:guest*' } | Select-Object DisplayName, LoginName, Groups | Format-Table -AutoSize`],
  },
  {
    key: 'tenant-sharing', group: 'SharePoint & OneDrive', label: 'Tenant sharing settings', module: 'spo',
    summary: 'Review organisation-wide sharing and link defaults, with an option to tighten them.',
    fields: [tenant, { key: 'tighten', label: 'Apply safer defaults', type: 'bool', defaultOff: true, hint: 'Guests only, “Specific people” links by default, Anyone links expire in 30 days' }],
    build: (v) => [
      'Get-SPOTenant | Select-Object SharingCapability, OneDriveSharingCapability, DefaultSharingLinkType, DefaultLinkPermission, RequireAnonymousLinksExpireInDays, ExternalUserExpirationRequired, ExternalUserExpireInDays, PreventExternalUsersFromResharing | Format-List',
      ...(on(v.tighten) ? ['Set-SPOTenant -SharingCapability ExternalUserSharingOnly -DefaultSharingLinkType Direct -DefaultLinkPermission View -RequireAnonymousLinksExpireInDays 30 -PreventExternalUsersFromResharing $true'] : []),
    ],
  },
  {
    key: 'preprovision-onedrive', group: 'SharePoint & OneDrive', label: 'Pre-create OneDrives', module: 'spo',
    summary: 'Create OneDrives before users first sign in, e.g. ahead of a migration.',
    fields: [tenant, { key: 'users', label: 'Users', type: 'multiline', placeholder: 'jane@contoso.com\nsam@contoso.com', hint: 'Up to 199 per run; they must be licensed' }],
    check: (v) => (list(v.users).some((m) => !UPN_RE.test(m)) ? { users: 'One or more addresses aren’t valid' } : list(v.users).length > 199 ? { users: 'At most 199 per run' } : {}),
    build: (v) => [`Request-SPOPersonalSite -UserEmails @(${list(v.users).map(q).join(', ')}) -NoWait`, '# Creation can take up to 24 hours.'],
  },
  {
    key: 'version-trim', group: 'SharePoint & OneDrive', label: 'Version history limits', module: 'spo',
    summary: 'Cap file versions on a site to save storage, automatically or with fixed limits.',
    fields: [tenant, siteUrl, { key: 'mode', label: 'Limit', type: 'select', options: [{ value: 'auto', label: 'Automatic (Microsoft trims by age and use)' }, { value: '100', label: 'Keep 100 versions' }, { value: '50', label: 'Keep 50 versions' }] }],
    build: (v) => [
      v.mode === 'auto'
        ? `Set-SPOSite -Identity ${q(v.site)} -EnableAutoExpirationVersionTrim $true -ApplyToExistingDocumentLibraries -Confirm:$false`
        : `Set-SPOSite -Identity ${q(v.site)} -EnableAutoExpirationVersionTrim $false -MajorVersionLimit ${v.mode} -ExpireVersionsAfterDays 0 -ApplyToExistingDocumentLibraries -Confirm:$false`,
      '# Applies to new versions. To delete existing extra versions, use New-SPOSiteFileVersionBatchDeleteJob.',
    ],
  },

  // ---------- Usage reports ----------
  {
    key: 'usage-report', group: 'Usage reports', label: 'Microsoft 365 usage reports', module: 'graph', scopes: ['Reports.Read.All'],
    summary: 'Active users, mailbox, OneDrive, SharePoint and Teams usage, straight to CSV.',
    fields: [{ key: 'report', label: 'Report', type: 'select', options: Object.entries(REPORTS).map(([value, r]) => ({ value, label: r.label })) },
      { key: 'period', label: 'Period', type: 'select', options: [{ value: 'D30', label: 'Last 30 days' }, { value: 'D7', label: 'Last 7 days' }, { value: 'D90', label: 'Last 90 days' }, { value: 'D180', label: 'Last 180 days' }] },
      csvPath('.\\usage-report.csv')],
    build: (v) => {
      const r = REPORTS[v.report] ?? REPORTS.active
      return [`${r.cmd} -Period ${q(v.period)} -OutFile ${q(v.path || '.\\usage-report.csv')}`,
        `Write-Host "Saved ${(v.path || '.\\usage-report.csv').replace(/[`"$]/g, '')}"`,
        '# Names show as hashes if “Display concealed names” is on: Microsoft 365 admin centre > Settings > Org settings > Reports.']
    },
  },
]
