/**
 * Common Microsoft Graph calls and their least-privileged permissions.
 * From the Microsoft Graph API reference permission tables, last checked Dec 2026. Confirm in the docs before granting.
 */

export type Call = { area: string; what: string; method: 'GET' | 'POST' | 'PATCH' | 'DELETE' | 'PUT'; path: string; delegated: string | null; application: string | null; cmdlet: string; note?: string }

export const CALLS: Call[] = [
  { area: 'Users', what: 'Read the signed-in user', method: 'GET', path: '/me', delegated: 'User.Read', application: null, cmdlet: 'Get-MgUser -UserId (Get-MgContext).Account' },
  { area: 'Users', what: 'List users (basic profile)', method: 'GET', path: '/users', delegated: 'User.ReadBasic.All', application: 'User.Read.All', cmdlet: 'Get-MgUser -All' },
  { area: 'Users', what: 'Read a user’s full profile', method: 'GET', path: '/users/{id}', delegated: 'User.Read.All', application: 'User.Read.All', cmdlet: 'Get-MgUser -UserId {id} -Property *' },
  { area: 'Users', what: 'Create a user', method: 'POST', path: '/users', delegated: 'User.ReadWrite.All', application: 'User.ReadWrite.All', cmdlet: 'New-MgUser' },
  { area: 'Users', what: 'Update a user', method: 'PATCH', path: '/users/{id}', delegated: 'User.ReadWrite.All', application: 'User.ReadWrite.All', cmdlet: 'Update-MgUser', note: 'Updating some properties of admins also needs a directory role.' },
  { area: 'Users', what: 'Disable sign-in (accountEnabled)', method: 'PATCH', path: '/users/{id}', delegated: 'User.EnableDisableAccount.All', application: 'User.EnableDisableAccount.All', cmdlet: 'Update-MgUser -AccountEnabled:$false', note: 'Combine with User.Read.All to look the user up.' },
  { area: 'Users', what: 'Revoke sign-in sessions', method: 'POST', path: '/users/{id}/revokeSignInSessions', delegated: 'User.RevokeSessions.All', application: 'User.RevokeSessions.All', cmdlet: 'Revoke-MgUserSignInSession' },
  { area: 'Users', what: 'Read a user’s manager', method: 'GET', path: '/users/{id}/manager', delegated: 'User.Read.All', application: 'User.Read.All', cmdlet: 'Get-MgUserManager' },
  { area: 'Users', what: 'Read presence', method: 'GET', path: '/users/{id}/presence', delegated: 'Presence.Read.All', application: 'Presence.Read.All', cmdlet: 'Get-MgUserPresence' },
  { area: 'Groups', what: 'List groups and members', method: 'GET', path: '/groups/{id}/members', delegated: 'GroupMember.Read.All', application: 'GroupMember.Read.All', cmdlet: 'Get-MgGroupMember' },
  { area: 'Groups', what: 'Add a member to a group', method: 'POST', path: '/groups/{id}/members/$ref', delegated: 'GroupMember.ReadWrite.All', application: 'GroupMember.ReadWrite.All', cmdlet: 'New-MgGroupMember' },
  { area: 'Groups', what: 'Create a group', method: 'POST', path: '/groups', delegated: 'Group.Create', application: 'Group.Create', cmdlet: 'New-MgGroup' },
  { area: 'Licences', what: 'List subscribed SKUs', method: 'GET', path: '/subscribedSkus', delegated: 'LicenseAssignment.Read.All', application: 'LicenseAssignment.Read.All', cmdlet: 'Get-MgSubscribedSku' },
  { area: 'Licences', what: 'Assign a licence', method: 'POST', path: '/users/{id}/assignLicense', delegated: 'LicenseAssignment.ReadWrite.All', application: 'LicenseAssignment.ReadWrite.All', cmdlet: 'Set-MgUserLicense' },
  { area: 'Mail', what: 'Read a mailbox’s messages', method: 'GET', path: '/users/{id}/messages', delegated: 'Mail.ReadBasic', application: 'Mail.ReadBasic.All', cmdlet: 'Get-MgUserMessage', note: 'Mail.ReadBasic excludes the body; use Mail.Read for bodies and attachments. Limit app access with Exchange RBAC for Applications.' },
  { area: 'Mail', what: 'Send mail as a user', method: 'POST', path: '/users/{id}/sendMail', delegated: 'Mail.Send', application: 'Mail.Send', cmdlet: 'Send-MgUserMail', note: 'Application Mail.Send can send as anyone unless scoped with RBAC for Applications.' },
  { area: 'Mail', what: 'Create a mailbox rule', method: 'POST', path: '/users/{id}/mailFolders/inbox/messageRules', delegated: 'MailboxSettings.ReadWrite', application: 'MailboxSettings.ReadWrite', cmdlet: 'New-MgUserMailFolderMessageRule' },
  { area: 'Mail', what: 'Set automatic replies', method: 'PATCH', path: '/users/{id}/mailboxSettings', delegated: 'MailboxSettings.ReadWrite', application: 'MailboxSettings.ReadWrite', cmdlet: 'Update-MgUserMailboxSetting' },
  { area: 'Calendar', what: 'Read calendar events', method: 'GET', path: '/users/{id}/events', delegated: 'Calendars.ReadBasic', application: 'Calendars.ReadBasic', cmdlet: 'Get-MgUserEvent' },
  { area: 'Calendar', what: 'Create an event', method: 'POST', path: '/users/{id}/events', delegated: 'Calendars.ReadWrite', application: 'Calendars.ReadWrite', cmdlet: 'New-MgUserEvent' },
  { area: 'Calendar', what: 'Find free/busy times', method: 'POST', path: '/users/{id}/calendar/getSchedule', delegated: 'Calendars.ReadBasic', application: 'Calendars.ReadBasic', cmdlet: 'Get-MgUserCalendarSchedule' },
  { area: 'Files', what: 'Read files in a SharePoint site', method: 'GET', path: '/sites/{id}/drive/root/children', delegated: 'Files.Read.All', application: 'Sites.Selected', cmdlet: 'Get-MgDriveItemChild', note: 'Sites.Selected grants nothing until you give the app access to specific sites.' },
  { area: 'Files', what: 'Upload a file', method: 'PUT', path: '/drives/{id}/items/{parent}:/{name}:/content', delegated: 'Files.ReadWrite', application: 'Sites.Selected', cmdlet: 'Set-MgDriveItemContent' },
  { area: 'Files', what: 'Read a SharePoint list', method: 'GET', path: '/sites/{id}/lists/{list}/items', delegated: 'Sites.Read.All', application: 'Sites.Selected', cmdlet: 'Get-MgSiteListItem' },
  { area: 'Teams', what: 'List channels', method: 'GET', path: '/teams/{id}/channels', delegated: 'Channel.ReadBasic.All', application: 'Channel.ReadBasic.All', cmdlet: 'Get-MgTeamChannel' },
  { area: 'Teams', what: 'Post a channel message', method: 'POST', path: '/teams/{id}/channels/{id}/messages', delegated: 'ChannelMessage.Send', application: null, cmdlet: 'New-MgTeamChannelMessage', note: 'Apps can’t post as themselves through Graph; use a bot, a workflow webhook or Teamwork.Migrate.All for imports.' },
  { area: 'Teams', what: 'Read chat messages', method: 'GET', path: '/chats/{id}/messages', delegated: 'Chat.Read', application: 'Chat.Read.All', cmdlet: 'Get-MgChatMessage', note: 'Some application access to chats is metered or protected.' },
  { area: 'Teams', what: 'Create a team', method: 'POST', path: '/teams', delegated: 'Team.Create', application: 'Team.Create', cmdlet: 'New-MgTeam' },
  { area: 'Identity', what: 'Read sign-in logs', method: 'GET', path: '/auditLogs/signIns', delegated: 'AuditLog.Read.All', application: 'AuditLog.Read.All', cmdlet: 'Get-MgAuditLogSignIn', note: 'Needs an Entra ID P1 licence in the tenant.' },
  { area: 'Identity', what: 'Read directory audit logs', method: 'GET', path: '/auditLogs/directoryAudits', delegated: 'AuditLog.Read.All', application: 'AuditLog.Read.All', cmdlet: 'Get-MgAuditLogDirectoryAudit' },
  { area: 'Identity', what: 'Read Conditional Access policies', method: 'GET', path: '/identity/conditionalAccess/policies', delegated: 'Policy.Read.All', application: 'Policy.Read.All', cmdlet: 'Get-MgIdentityConditionalAccessPolicy' },
  { area: 'Identity', what: 'Create a Conditional Access policy', method: 'POST', path: '/identity/conditionalAccess/policies', delegated: 'Policy.ReadWrite.ConditionalAccess', application: 'Policy.ReadWrite.ConditionalAccess', cmdlet: 'New-MgIdentityConditionalAccessPolicy', note: 'Also needs Policy.Read.All, and Application.Read.All when targeting apps.' },
  { area: 'Identity', what: 'Read users’ authentication methods', method: 'GET', path: '/users/{id}/authentication/methods', delegated: 'UserAuthenticationMethod.Read.All', application: 'UserAuthenticationMethod.Read.All', cmdlet: 'Get-MgUserAuthenticationMethod' },
  { area: 'Identity', what: 'Create a Temporary Access Pass', method: 'POST', path: '/users/{id}/authentication/temporaryAccessPassMethods', delegated: 'UserAuthenticationMethod.ReadWrite.All', application: 'UserAuthenticationMethod.ReadWrite.All', cmdlet: 'New-MgUserAuthenticationTemporaryAccessPassMethod' },
  { area: 'Identity', what: 'Read role assignments', method: 'GET', path: '/roleManagement/directory/roleAssignments', delegated: 'RoleManagement.Read.Directory', application: 'RoleManagement.Read.Directory', cmdlet: 'Get-MgRoleManagementDirectoryRoleAssignment' },
  { area: 'Identity', what: 'Read risky users', method: 'GET', path: '/identityProtection/riskyUsers', delegated: 'IdentityRiskyUser.Read.All', application: 'IdentityRiskyUser.Read.All', cmdlet: 'Get-MgRiskyUser', note: 'Needs Entra ID P2.' },
  { area: 'Apps', what: 'List app registrations', method: 'GET', path: '/applications', delegated: 'Application.Read.All', application: 'Application.Read.All', cmdlet: 'Get-MgApplication' },
  { area: 'Apps', what: 'Add a secret to an app it owns', method: 'POST', path: '/applications/{id}/addPassword', delegated: 'Application.ReadWrite.All', application: 'Application.ReadWrite.OwnedBy', cmdlet: 'Add-MgApplicationPassword', note: 'Application.ReadWrite.All lets an app add credentials to any app: treat it like Global Administrator.' },
  { area: 'Devices', what: 'List Entra ID devices', method: 'GET', path: '/devices', delegated: 'Device.Read.All', application: 'Device.Read.All', cmdlet: 'Get-MgDevice' },
  { area: 'Devices', what: 'List Intune managed devices', method: 'GET', path: '/deviceManagement/managedDevices', delegated: 'DeviceManagementManagedDevices.Read.All', application: 'DeviceManagementManagedDevices.Read.All', cmdlet: 'Get-MgDeviceManagementManagedDevice' },
  { area: 'Devices', what: 'Wipe or retire a device', method: 'POST', path: '/deviceManagement/managedDevices/{id}/wipe', delegated: 'DeviceManagementManagedDevices.PrivilegedOperations.All', application: 'DeviceManagementManagedDevices.PrivilegedOperations.All', cmdlet: 'Clear-MgDeviceManagementManagedDevice' },
  { area: 'Devices', what: 'Read BitLocker recovery keys', method: 'GET', path: '/informationProtection/bitlocker/recoveryKeys/{id}?$select=key', delegated: 'BitlockerKey.Read.All', application: null, cmdlet: 'Get-MgInformationProtectionBitlockerRecoveryKey', note: 'Delegated only, and the user needs a role that can read keys. Every read is audited.' },
  { area: 'Security', what: 'List security alerts', method: 'GET', path: '/security/alerts_v2', delegated: 'SecurityAlert.Read.All', application: 'SecurityAlert.Read.All', cmdlet: 'Get-MgSecurityAlertV2' },
  { area: 'Security', what: 'List incidents', method: 'GET', path: '/security/incidents', delegated: 'SecurityIncident.Read.All', application: 'SecurityIncident.Read.All', cmdlet: 'Get-MgSecurityIncident' },
  { area: 'Security', what: 'Run an advanced hunting query', method: 'POST', path: '/security/runHuntingQuery', delegated: 'ThreatHunting.Read.All', application: 'ThreatHunting.Read.All', cmdlet: 'Start-MgSecurityHuntingQuery' },
  { area: 'Reports', what: 'Microsoft 365 usage reports', method: 'GET', path: "/reports/getOffice365ActiveUserDetail(period='D30')", delegated: 'Reports.Read.All', application: 'Reports.Read.All', cmdlet: 'Get-MgReportOffice365ActiveUserDetail', note: 'User names are concealed unless the report privacy setting is turned off.' },
  { area: 'Service', what: 'Service health', method: 'GET', path: '/admin/serviceAnnouncement/healthOverviews', delegated: 'ServiceHealth.Read.All', application: 'ServiceHealth.Read.All', cmdlet: 'Get-MgServiceAnnouncementHealthOverview' },
  { area: 'Service', what: 'Message Center posts', method: 'GET', path: '/admin/serviceAnnouncement/messages', delegated: 'ServiceMessage.Read.All', application: 'ServiceMessage.Read.All', cmdlet: 'Get-MgServiceAnnouncementMessage' },
  { area: 'Planner', what: 'Create a Planner task', method: 'POST', path: '/planner/tasks', delegated: 'Tasks.ReadWrite', application: 'Tasks.ReadWrite.All', cmdlet: 'New-MgPlannerTask' },
]

/** Permissions that need admin consent: everything except a few user-consentable delegated ones. */
const USER_CONSENTABLE = new Set(['User.Read', 'User.ReadBasic.All', 'Mail.ReadBasic', 'Mail.Send', 'MailboxSettings.ReadWrite', 'Calendars.ReadBasic', 'Calendars.ReadWrite', 'Files.ReadWrite', 'Files.Read.All', 'Sites.Read.All', 'ChannelMessage.Send', 'Chat.Read', 'Tasks.ReadWrite', 'Presence.Read.All', 'Team.Create', 'Channel.ReadBasic.All', 'Group.Create'])
export const needsAdminConsent = (perm: string | null, type: 'delegated' | 'application') => !!perm && (type === 'application' || !USER_CONSENTABLE.has(perm))

export const AREAS = [...new Set(CALLS.map((c) => c.area))]

export function search(q: string, area: string): Call[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  return CALLS.filter((c) => (area === 'all' || c.area === area) && words.every((w) => `${c.area} ${c.what} ${c.method} ${c.path} ${c.delegated} ${c.application} ${c.cmdlet}`.toLowerCase().includes(w)))
}

export function connect(calls: Call[], type: 'delegated' | 'application'): string {
  const perms = [...new Set(calls.map((c) => (type === 'delegated' ? c.delegated : c.application)).filter(Boolean))] as string[]
  if (!perms.length) return ''
  return type === 'delegated'
    ? `Connect-MgGraph -Scopes ${perms.map((p) => `"${p}"`).join(', ')}`
    : ['# App-only: grant these application permissions on the app registration, then:', `#   ${perms.join(', ')}`, 'Connect-MgGraph -ClientId $appId -TenantId $tenantId -CertificateThumbprint $thumb'].join('\n')
}
