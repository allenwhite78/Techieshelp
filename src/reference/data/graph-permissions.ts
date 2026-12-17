import type { CatalogueItem, CatalogueRef } from '../engine/types'
import { GRAPH_CONSENT } from './graph-permissions.generated'

/**
 * Reference R7a: Microsoft Graph permissions (claude/build-handoff-reference-guides.md §R7). Written by build chat 2.
 * The ~100 permissions admins are asked to grant most often. Which types exist and which need admin consent come
 * from Microsoft's permissions reference (graph-permissions.generated.ts); what each allows, the least-privilege
 * alternative and the notes are ours, checked against the same reference and the API pages. Checked 16 Dec 2026.
 */

const CHECKED = '2026-12-16'
const REF = 'https://learn.microsoft.com/en-us/graph/permissions-reference'

const SOURCES = {
  ref: { title: 'Microsoft Graph permissions reference (Microsoft Learn, updated 2 Dec 2026)', url: REF },
  overview: { title: 'Overview of Microsoft Graph permissions (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/graph/permissions-overview' },
  leastPriv: { title: 'Best practices for least-privileged access for applications (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/graph/best-practices-graph-permission' },
  sitesSelected: { title: 'Selected permissions in OneDrive and SharePoint (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/graph/permissions-selected-overview' },
  rbacApps: { title: 'Role Based Access Control for Applications in Exchange Online (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/exchange/permissions-exo/application-rbac' },
  protectedApis: { title: 'Protected APIs in Microsoft Teams (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/graph/teams-protected-apis' },
}
type Src = keyof typeof SOURCES

const anchor = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
const yesNo = (v: boolean | null) => (v === null ? 'Not offered' : v ? 'Admin consent required' : 'Users can consent (unless your tenant blocks it)')

function p(name: string, category: string, summary: string, o: { alt?: string; note?: string; src?: Src[]; tools?: string[]; guides?: string[] } = {}): CatalogueItem {
  const c = GRAPH_CONSENT[name]
  if (!c) throw new Error(`No consent data for ${name}`)
  const details = [
    { label: 'Delegated', text: yesNo(c.delegated) },
    { label: 'Application', text: c.application === null ? 'Not offered' : c.application ? 'Admin consent required' : 'No admin consent needed' },
  ]
  if (o.alt) details.push({ label: 'Least-privilege alternative', text: o.alt })
  return {
    id: anchor(name),
    name,
    category,
    summary,
    src: ['ref', ...(o.src ?? [])],
    details,
    ...(o.note ? { note: o.note, noteSrc: o.src?.length ? o.src : ['ref'] } : {}),
    links: { tools: ['graph-permission-finder', ...(o.tools ?? [])], ...(o.guides ? { guides: o.guides } : {}) },
  }
}

const ITEMS: CatalogueItem[] = [
  // Sign-in basics
  p('openid', 'sign-in', 'Lets the app sign the user in with OpenID Connect and get an ID token.'),
  p('profile', 'sign-in', 'Adds the user’s basic profile (name, username) to the ID token.'),
  p('email', 'sign-in', 'Adds the user’s primary email address to the ID token.'),
  p('offline_access', 'sign-in', 'Gives the app a refresh token so it keeps access to what you’ve granted when you’re not using it.', { note: 'Keeps access going long after sign-in; worth reviewing on any app that doesn’t need background work.' }),
  // Users
  p('User.Read', 'users', 'Sign in and read the signed-in user’s own profile. The usual minimum for any app.'),
  p('User.ReadBasic.All', 'users', 'Read basic profile fields (name, email, photo) of every user, for people pickers.', { alt: 'Use this instead of User.Read.All when the app only needs names and addresses.' }),
  p('User.Read.All', 'users', 'Read every user’s full profile, including manager and reports.', { alt: 'User.ReadBasic.All for directory look-ups.' }),
  p('User.ReadWrite', 'users', 'Let signed-in users update their own profile.'),
  p('User.ReadWrite.All', 'users', 'Create, update and delete users and read their full profiles.', { alt: 'User.EnableDisableAccount.All just to switch accounts on and off; User.RevokeSessions.All just to sign people out.', tools: ['jml-access-checklist'] }),
  p('User.EnableDisableAccount.All', 'users', 'Turn user accounts on or off (accountEnabled) and nothing else.', { note: 'Pair with User.Read.All to look users up first.', tools: ['jml-access-checklist'] }),
  p('User.RevokeSessions.All', 'users', 'Sign a user out everywhere by revoking their refresh tokens.', { tools: ['incident-response-playbooks'] }),
  p('User.Invite.All', 'users', 'Invite guest users into the tenant.', { guides: ['entra-b2b-guest-settings'] }),
  p('User-PasswordProfile.ReadWrite.All', 'users', 'Reset users’ passwords and change password-profile settings.', { alt: 'Use self-service password reset rather than an app that resets passwords.', guides: ['entra-self-service-password-reset'] }),
  p('User.Export.All', 'users', 'Export a user’s personal data, for data-subject requests.'),
  // Groups
  p('GroupMember.Read.All', 'groups', 'Read groups’ basic properties and their members.', { alt: 'Use this instead of Group.Read.All when you only need membership.' }),
  p('GroupMember.ReadWrite.All', 'groups', 'Add and remove group members, without changing other group settings.', { alt: 'Use this instead of Group.ReadWrite.All for membership automation.' }),
  p('Group.Read.All', 'groups', 'Read all groups’ properties and, for Microsoft 365 groups, their content such as conversations and files.'),
  p('Group.ReadWrite.All', 'groups', 'Create, change and delete groups and their content.', { alt: 'GroupMember.ReadWrite.All for membership; Group.Create to create groups.' }),
  p('Group.Create', 'groups', 'Create groups without a signed-in user (application only), without access to existing groups.'),
  // Directory
  p('Directory.Read.All', 'directory', 'Read everything in the directory: users, groups, devices, apps and more.', { alt: 'The specific read permission instead (User.Read.All, Group.Read.All, Device.Read.All).', src: ['leastPriv'] }),
  p('Directory.ReadWrite.All', 'directory', 'Read and change most directory objects.', { alt: 'The specific write permission for the object you change.', note: 'Very broad; Microsoft recommends the narrower permissions wherever an API supports them.', src: ['leastPriv'] }),
  p('Directory.AccessAsUser.All', 'directory', 'Act in the directory with everything the signed-in user can do, as that user.', { note: 'Effectively hands the app the user’s admin rights. Mostly used by older tools.' }),
  // Apps and consent
  p('Application.Read.All', 'apps', 'Read all app registrations and enterprise apps (service principals).'),
  p('Application.ReadWrite.OwnedBy', 'apps', 'Manage only the apps this app owns, such as rotating their secrets.', { alt: 'Use this instead of Application.ReadWrite.All for secret-rotation automation.', guides: ['entra-app-secret-certificate-rotation'] }),
  p('Application.ReadWrite.All', 'apps', 'Create and change any app registration, including adding credentials.', { note: 'An app with this can add a secret to a more powerful app and act as it: treat it as a path to Global Administrator.', alt: 'Application.ReadWrite.OwnedBy.', tools: ['entra-role-finder'] }),
  p('AppRoleAssignment.ReadWrite.All', 'apps', 'Grant and revoke app roles, including application permissions to other apps.', { note: 'Lets an app grant itself any permission, including to Microsoft Graph: as powerful as Global Administrator.' }),
  p('DelegatedPermissionGrant.ReadWrite.All', 'apps', 'Grant and revoke delegated permissions (consent) for apps.', { note: 'Can grant any delegated permission without an admin: treat as highly privileged.' }),
  // Roles and PIM
  p('RoleManagement.Read.Directory', 'roles', 'Read Entra ID role definitions and assignments.', { tools: ['entra-role-finder'] }),
  p('RoleManagement.ReadWrite.Directory', 'roles', 'Assign and remove Entra ID roles, including Global Administrator.', { note: 'Lets an app make anyone (including itself) a Global Administrator.', alt: 'PIM eligibility schedules for time-bound access.', tools: ['entra-role-finder'] }),
  p('RoleAssignmentSchedule.ReadWrite.Directory', 'roles', 'Manage active (time-bound) role assignments in Privileged Identity Management.'),
  p('RoleEligibilitySchedule.ReadWrite.Directory', 'roles', 'Manage eligible role assignments in Privileged Identity Management.'),
  p('PrivilegedAccess.ReadWrite.AzureADGroup', 'roles', 'Manage PIM for Groups: eligible and active membership of privileged groups.'),
  // Policies
  p('Policy.Read.All', 'policies', 'Read the tenant’s policies, including Conditional Access and authentication policies.', { tools: ['conditional-access-planner'] }),
  p('Policy.ReadWrite.ConditionalAccess', 'policies', 'Create and change Conditional Access policies and named locations.', { note: 'Also needs Policy.Read.All, and Application.Read.All to target apps.', tools: ['conditional-access-planner'] }),
  p('Policy.ReadWrite.AuthenticationMethod', 'policies', 'Change the tenant’s authentication methods policy (which MFA methods are allowed).'),
  p('Policy.ReadWrite.ApplicationConfiguration', 'policies', 'Change app configuration policies such as token lifetimes and home realm discovery.'),
  // Authentication methods
  p('UserAuthenticationMethod.Read', 'auth-methods', 'Read the signed-in user’s own registered authentication methods.'),
  p('UserAuthenticationMethod.Read.All', 'auth-methods', 'Read every user’s registered authentication methods, for MFA registration reports.'),
  p('UserAuthenticationMethod.ReadWrite.All', 'auth-methods', 'Add, change and remove users’ authentication methods, including Temporary Access Passes.', { note: 'Can register a method on someone else’s account and sign in as them; restrict who holds it.' }),
  // Audit and reports
  p('AuditLog.Read.All', 'audit', 'Read sign-in and directory audit logs.', { note: 'Sign-in logs through Graph need an Entra ID P1 licence in the tenant.', tools: ['log-query-translator'] }),
  p('Reports.Read.All', 'audit', 'Read Microsoft 365 usage reports.', { note: 'User names are hidden in reports unless the report privacy setting is turned off.' }),
  p('IdentityRiskyUser.Read.All', 'audit', 'Read risky users from Entra ID Protection.', { note: 'Full risk detail needs Entra ID P2.' }),
  p('IdentityRiskyUser.ReadWrite.All', 'audit', 'Dismiss or confirm user risk in Entra ID Protection.'),
  p('IdentityRiskEvent.Read.All', 'audit', 'Read risk detections from Entra ID Protection.'),
  // Devices
  p('Device.Read.All', 'devices', 'Read Entra ID device objects.'),
  p('Device.ReadWrite.All', 'devices', 'Change and delete Entra ID device objects.'),
  p('DeviceManagementManagedDevices.Read.All', 'devices', 'Read Intune managed devices and their properties.', { tools: ['intune-compliance-baseline'] }),
  p('DeviceManagementManagedDevices.ReadWrite.All', 'devices', 'Change Intune managed devices, such as their ownership or category.'),
  p('DeviceManagementManagedDevices.PrivilegedOperations.All', 'devices', 'Run remote actions on Intune devices: wipe, retire, reset passcode.', { note: 'Can wipe every device in the tenant; keep it to tightly controlled automation.' }),
  p('DeviceManagementConfiguration.Read.All', 'devices', 'Read Intune configuration and compliance policies.', { tools: ['intune-compliance-baseline', 'gpo-intune-mapper'] }),
  p('DeviceManagementConfiguration.ReadWrite.All', 'devices', 'Create and change Intune configuration and compliance policies.'),
  p('DeviceManagementApps.ReadWrite.All', 'devices', 'Manage Intune apps and app protection policies.'),
  p('BitlockerKey.ReadBasic.All', 'devices', 'Read BitLocker key metadata (which keys exist), not the keys themselves.', { alt: 'Use this unless you really need the recovery key value.', guides: ['intune-bitlocker'] }),
  p('BitlockerKey.Read.All', 'devices', 'Read BitLocker recovery keys, including the key value.', { note: 'The signed-in user also needs a role that can read keys, and every read is audited.', guides: ['intune-bitlocker'] }),
  // Mail
  p('Mail.ReadBasic', 'mail', 'Read message headers and properties but not bodies or attachments.', { alt: 'Use this instead of Mail.Read when the app doesn’t need content.' }),
  p('Mail.ReadBasic.All', 'mail', 'Application access to headers and properties of mail in every mailbox, without bodies.', { src: ['rbacApps'], note: 'Scope it to particular mailboxes with Exchange RBAC for Applications.' }),
  p('Mail.Read', 'mail', 'Read mail, including bodies and attachments.', { src: ['rbacApps'], note: 'As an application permission it reaches every mailbox; limit it with Exchange RBAC for Applications.' }),
  p('Mail.ReadWrite', 'mail', 'Read, create, change and delete mail.', { src: ['rbacApps'] }),
  p('Mail.Send', 'mail', 'Send mail as the user (delegated) or as any user (application).', { src: ['rbacApps'], note: 'Application Mail.Send can send as anyone in the tenant unless you scope it; a common gap in notification apps.', tools: ['email-auth-record-generator'] }),
  p('Mail.Send.Shared', 'mail', 'Send mail as or on behalf of a shared mailbox or another user the signed-in user has rights to.'),
  p('MailboxSettings.Read', 'mail', 'Read mailbox settings such as time zone, language and automatic replies.'),
  p('MailboxSettings.ReadWrite', 'mail', 'Change mailbox settings and inbox rules.', { note: 'Inbox rules are a favourite way for attackers to hide replies; watch for apps asking for this.' }),
  // Calendars and contacts
  p('Calendars.ReadBasic', 'calendars', 'Read events without their body, attendees’ notes or attachments.', { alt: 'Use this instead of Calendars.Read for availability and room displays.' }),
  p('Calendars.Read', 'calendars', 'Read calendar events in full.'),
  p('Calendars.ReadWrite', 'calendars', 'Create, change and delete calendar events.'),
  p('Contacts.Read', 'calendars', 'Read the user’s Outlook contacts.'),
  // Files and SharePoint
  p('Files.Read', 'files', 'Read the signed-in user’s own OneDrive files.'),
  p('Files.ReadWrite', 'files', 'Read and write the signed-in user’s own OneDrive files.'),
  p('Files.Read.All', 'files', 'Read every file the user can open (delegated) or every file in the tenant (application).', { alt: 'Sites.Selected or Files.SelectedOperations.Selected for app access to specific sites or files.', src: ['sitesSelected'] }),
  p('Files.ReadWrite.All', 'files', 'Read and write every file the user can open (delegated) or every file in the tenant (application).', { alt: 'Sites.Selected or Files.SelectedOperations.Selected.', src: ['sitesSelected'] }),
  p('Files.SelectedOperations.Selected', 'files', 'Access only the specific files, folders or libraries an admin grants the app.', { src: ['sitesSelected'], note: 'Grants nothing until access to each item is granted separately.' }),
  p('Sites.Selected', 'files', 'Access only the SharePoint sites an admin grants the app, at the level granted.', { src: ['sitesSelected'], note: 'Grants nothing until you give the app access to each site; the safest way to give an app SharePoint access.', tools: ['sharepoint-permission-planner'] }),
  p('Sites.Read.All', 'files', 'Read items in every site collection.', { alt: 'Sites.Selected.', src: ['sitesSelected'] }),
  p('Sites.ReadWrite.All', 'files', 'Read and write items in every site collection.', { alt: 'Sites.Selected.', src: ['sitesSelected'] }),
  p('Sites.Manage.All', 'files', 'Create and delete lists and document libraries in every site collection.', { alt: 'Sites.Selected with the manage role.', src: ['sitesSelected'] }),
  p('Sites.FullControl.All', 'files', 'Full control of every site collection, including permissions.', { alt: 'Sites.Selected with the fullcontrol role.', src: ['sitesSelected'] }),
  // Teams
  p('Team.ReadBasic.All', 'teams', 'Read the names and descriptions of teams.'),
  p('Team.Create', 'teams', 'Create teams.'),
  p('Channel.ReadBasic.All', 'teams', 'Read channel names and descriptions.'),
  p('TeamMember.ReadWrite.All', 'teams', 'Add and remove team members and change their roles.'),
  p('ChannelMessage.Read.All', 'teams', 'Read every channel message.', { src: ['protectedApis'], note: 'Application access to messages is a protected API: you must request access from Microsoft, and some use is metered.' }),
  p('ChannelMessage.Send', 'teams', 'Post channel messages as the signed-in user.', { note: 'There’s no application version for normal posting; use a bot or a workflow webhook instead.' }),
  p('Chat.Read', 'teams', 'Read the signed-in user’s chats.'),
  p('Chat.Read.All', 'teams', 'Application access to read every chat in the tenant.', { src: ['protectedApis'], note: 'A protected API: you must request access from Microsoft.' }),
  p('OnlineMeetings.ReadWrite', 'teams', 'Create and change online meetings for the signed-in user.'),
  p('Presence.Read.All', 'teams', 'Read every user’s Teams presence (available, busy, away).'),
  // Security
  p('SecurityAlert.Read.All', 'security', 'Read alerts from Microsoft Defender XDR and other security products.', { tools: ['incident-response-playbooks'] }),
  p('SecurityIncident.Read.All', 'security', 'Read Defender XDR incidents.'),
  p('SecurityIncident.ReadWrite.All', 'security', 'Update incidents: assign, classify, comment and close.'),
  p('ThreatHunting.Read.All', 'security', 'Run advanced hunting (KQL) queries.', { tools: ['log-query-translator'] }),
  p('SecurityEvents.Read.All', 'security', 'Read security events through the older Microsoft Graph security API.', { alt: 'SecurityAlert.Read.All for alerts (the newer API).' }),
  // Tenant and service
  p('Organization.Read.All', 'tenant', 'Read the tenant’s organisation details and subscriptions.'),
  p('Domain.Read.All', 'tenant', 'Read the tenant’s domains.'),
  p('LicenseAssignment.Read.All', 'tenant', 'Read subscribed SKUs and licence assignments.', { tools: ['m365-license-matrix'] }),
  p('LicenseAssignment.ReadWrite.All', 'tenant', 'Assign and remove licences for users and groups.', { tools: ['m365-license-matrix'] }),
  p('ServiceHealth.Read.All', 'tenant', 'Read Microsoft 365 service health and incidents.'),
  p('ServiceMessage.Read.All', 'tenant', 'Read Message Center posts.'),
  // Governance
  p('AccessReview.ReadWrite.All', 'governance', 'Create, run and change access reviews.', { guides: ['entra-access-reviews'] }),
  p('EntitlementManagement.ReadWrite.All', 'governance', 'Manage access packages, catalogues and assignments in entitlement management.'),
  p('Tasks.ReadWrite', 'governance', 'Create and change the signed-in user’s Planner and To Do tasks.'),
]

export const graphPermissions: CatalogueRef = {
  kind: 'catalogue',
  id: 'microsoft-graph-permissions',
  group: 'microsoft',
  title: 'Microsoft Graph permissions: what each allows and the least-privilege option',
  shortName: 'Graph permissions',
  tagline: `The ${ITEMS.length} Microsoft Graph permissions admins are asked to grant most often: delegated or application, admin consent, what each really allows, and a narrower option where there is one.`,
  description: `Microsoft Graph permissions explained: ${ITEMS.length} common permissions, delegated vs application, admin consent, what each allows and least-privilege alternatives.`,
  inShort:
    'Microsoft Graph permissions decide what an app can do in your Microsoft 365 tenant. Delegated permissions act as the signed-in user (and can never exceed what that user can do); application permissions act as the app itself, across the whole tenant. This page covers the permissions you’re most often asked to approve, with the narrower one to grant instead and the ones that are as powerful as Global Administrator.',
  version: `${ITEMS.length} permissions from Microsoft’s Graph permissions reference (updated 2 Dec 2026)`,
  updated: CHECKED,
  faqs: [
    {
      question: 'What’s the difference between delegated and application permissions?',
      answer:
        'Delegated permissions let an app act as the signed-in user, limited to what that user can do. Application permissions let the app act on its own with no user, across the whole tenant, and always need an admin to consent.',
    },
    {
      question: 'Which permissions are as dangerous as Global Administrator?',
      answer:
        'Application.ReadWrite.All, AppRoleAssignment.ReadWrite.All and RoleManagement.ReadWrite.Directory can each be used to gain Global Administrator-level control. DelegatedPermissionGrant.ReadWrite.All and Directory.ReadWrite.All are close behind. Review any app that holds them.',
    },
    {
      question: 'How do I give an app access to one SharePoint site rather than all of them?',
      answer:
        'Grant Sites.Selected (or Files.SelectedOperations.Selected for specific files), then give the app access to each site with the permissions API. Until you do, Sites.Selected grants nothing.',
    },
    {
      question: 'How do I stop an app with Mail.Send sending as anyone?',
      answer:
        'Use Exchange Online RBAC for Applications to scope the app’s mail permissions to a set of mailboxes. The older application access policies are being replaced by it.',
    },
    {
      question: 'How do I find the least-privileged permission for an API call?',
      answer:
        'Each Graph API page lists its permissions from least to most privileged. Our Graph Permission Finder looks up common calls for you.',
    },
  ],
  sources: SOURCES,
  mainSources: ['ref', 'overview', 'leastPriv'],
  notice:
    'Permission names and consent requirements are Microsoft’s, from its Graph permissions reference; descriptions and recommendations are ours. Microsoft, Microsoft 365 and Microsoft Graph are trademarks of the Microsoft group of companies, which doesn’t endorse this site. Check Microsoft’s reference before granting anything.',
  termSetName: 'Microsoft Graph permissions',
  published: true,
  related: {
    tools: ['graph-permission-finder', 'entra-role-finder', 'conditional-access-planner'],
    guides: ['entra-app-secret-certificate-rotation', 'entra-saml-sso-enterprise-app'],

    references: ['entra-id'],
  },
  providers: [],
  categories: [
    { id: 'sign-in', name: 'Sign-in' },
    { id: 'users', name: 'Users' },
    { id: 'groups', name: 'Groups' },
    { id: 'directory', name: 'Directory' },
    { id: 'apps', name: 'Apps and consent' },
    { id: 'roles', name: 'Roles and PIM' },
    { id: 'policies', name: 'Policies' },
    { id: 'auth-methods', name: 'Authentication methods' },
    { id: 'audit', name: 'Audit, reports and risk' },
    { id: 'devices', name: 'Devices and Intune' },
    { id: 'mail', name: 'Mail' },
    { id: 'calendars', name: 'Calendars and contacts' },
    { id: 'files', name: 'Files and SharePoint' },
    { id: 'teams', name: 'Teams' },
    { id: 'security', name: 'Security' },
    { id: 'tenant', name: 'Tenant and service' },
    { id: 'governance', name: 'Governance and tasks' },
  ],
  itemNoun: { one: 'permission', many: 'permissions' },
  items: ITEMS,
}
