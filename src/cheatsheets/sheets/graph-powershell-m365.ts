import type { Sheet } from '../types'

export const sheet: Sheet = {
  slug: 'graph-powershell-m365',
  title: 'Microsoft Graph PowerShell for M365 admins cheat sheet',
  area: 'windows-m365',
  summary: 'Microsoft Graph PowerShell for admins: connecting with the right scopes, finding permissions, and the user, group, licence and sign-in cmdlets used most.',
  description: 'Microsoft Graph PowerShell on one page: installing, Connect-MgGraph scopes and app-only auth, finding permissions, users, groups, licences and raw Graph calls.',
  inShort:
    'The Microsoft Graph PowerShell SDK replaces the retired MSOnline and AzureAD modules. Connect-MgGraph signs you in with only the scopes you ask for, such as User.Read.All, so ask for the least you need. Cmdlets follow the Graph API, like Get-MgUser and New-MgGroupMember. Find-MgGraphCommand shows which permission a cmdlet needs, and Invoke-MgGraphRequest calls any endpoint directly.',
  version: '1.0',
  checked: '2026-12-10',
  pages: 2,
  tools: ['graph-permission-finder', 'entra-role-finder', 'm365-license-matrix'],
  walkthroughs: ['conditional-access-evaluation', 'entra-pim-activation'],
  sheets: ['powershell-essentials', 'exchange-online-powershell', 'conditional-access-building-blocks'],
  articles: ['microsoft-graph-permissions-least-privilege', 'microsoft-365-powershell-admin-guide', 'least-privilege-entra-admin-roles'],
  sources: [
    { title: 'Microsoft Learn: Microsoft Graph PowerShell overview', url: 'https://learn.microsoft.com/powershell/microsoftgraph/overview' },
    { title: 'Microsoft Learn: Authentication module cmdlets (Connect-MgGraph)', url: 'https://learn.microsoft.com/powershell/microsoftgraph/authentication-commands' },
    { title: 'Microsoft Learn: Find-MgGraphCommand and Find-MgGraphPermission', url: 'https://learn.microsoft.com/powershell/microsoftgraph/find-mg-graph-command' },
    { title: 'Microsoft Learn: Assign licenses with Microsoft Graph PowerShell', url: 'https://learn.microsoft.com/microsoft-365/enterprise/assign-licenses-to-user-accounts-with-microsoft-365-powershell' },
  ],
  faqs: [
    { question: 'Which scopes do I need for Connect-MgGraph?', answer: 'Only those your commands need. Find-MgGraphCommand -Command Get-MgUser lists the permissions for a cmdlet; read-only work usually needs a .Read.All scope rather than .ReadWrite.All.' },
    { question: 'Why does Get-MgUser not return all users?', answer: 'It returns the first page only. Add -All to get every user, and -Property to ask for properties that aren’t returned by default, such as signInActivity.' },
    { question: 'How do I run Graph PowerShell unattended?', answer: 'Use an app registration with application permissions and a certificate: Connect-MgGraph -ClientId -TenantId -CertificateThumbprint. Avoid client secrets in scripts.' },
    { question: 'Are the MSOnline and AzureAD modules still supported?', answer: 'No. Both are retired; Microsoft Graph PowerShell is the replacement, and Microsoft publishes a cmdlet map for moving scripts across.' },
  ],
  blocks: [
    {
      kind: 'commands',
      title: 'Install and connect',
      lang: 'powershell',
      items: [
        { cmd: 'Install-Module Microsoft.Graph -Scope CurrentUser', desc: 'Install the SDK' },
        { cmd: 'Connect-MgGraph -Scopes "User.Read.All","Group.Read.All"', desc: 'Delegated sign-in with chosen scopes' },
        { cmd: 'Connect-MgGraph -ClientId $app -TenantId $tenant -CertificateThumbprint $thumb', desc: 'App-only with a certificate' },
        { cmd: 'Get-MgContext', desc: 'Who you are and which scopes you have' },
        { cmd: 'Disconnect-MgGraph', desc: 'Sign out' },
      ],
    },
    {
      kind: 'commands',
      title: 'Finding permissions',
      lang: 'powershell',
      items: [
        { cmd: 'Find-MgGraphCommand -Command Get-MgUser | Select-Object -First 1 -ExpandProperty Permissions', desc: 'Permissions a cmdlet needs' },
        { cmd: 'Find-MgGraphCommand -Uri "/users/{id}/memberOf"', desc: 'Cmdlet for an API path' },
        { cmd: 'Find-MgGraphPermission mailbox -PermissionType Delegated', desc: 'Search permission names' },
      ],
    },
    {
      kind: 'commands',
      title: 'Users',
      lang: 'powershell',
      items: [
        { cmd: 'Get-MgUser -UserId priya@contoso.com', desc: 'One user' },
        { cmd: "Get-MgUser -All -Filter \"accountEnabled eq false\"", desc: 'Disabled accounts' },
        { cmd: 'Get-MgUser -All -Property DisplayName,SignInActivity | Select-Object DisplayName, @{n="Last";e={$_.SignInActivity.LastSignInDateTime}}', desc: 'Last sign-in (needs AuditLog.Read.All)' },
        { cmd: "Get-MgUser -Search '\"displayName:sam\"' -ConsistencyLevel eventual", desc: 'Search by name' },
        { cmd: 'Update-MgUser -UserId priya@contoso.com -Department "IT"', desc: 'Change a property' },
        { cmd: 'Revoke-MgUserSignInSession -UserId priya@contoso.com', desc: 'Sign a user out everywhere' },
        { cmd: 'Get-MgUserAuthenticationMethod -UserId priya@contoso.com', desc: 'Registered MFA methods' },
      ],
    },
    {
      kind: 'commands',
      title: 'Groups',
      lang: 'powershell',
      items: [
        { cmd: "Get-MgGroup -Filter \"displayName eq 'Finance'\"", desc: 'Find a group' },
        { cmd: 'Get-MgGroupMember -GroupId $gid -All', desc: 'Members (IDs; use AdditionalProperties for names)' },
        { cmd: 'New-MgGroupMember -GroupId $gid -DirectoryObjectId $uid', desc: 'Add a member' },
        { cmd: 'Remove-MgGroupMemberDirectoryObjectByRef -GroupId $gid -DirectoryObjectId $uid', desc: 'Remove a member' },
        { cmd: 'Get-MgUserMemberOf -UserId priya@contoso.com -All', desc: 'Groups and roles a user belongs to' },
      ],
    },
    {
      kind: 'commands',
      title: 'Licences',
      lang: 'powershell',
      items: [
        { cmd: 'Get-MgSubscribedSku | Select-Object SkuPartNumber, ConsumedUnits, SkuId', desc: 'Licences you own and use' },
        { cmd: 'Update-MgUser -UserId $u -UsageLocation GB', desc: 'Set usage location first (required)' },
        { cmd: 'Set-MgUserLicense -UserId $u -AddLicenses @{SkuId=$sku} -RemoveLicenses @()', desc: 'Assign a licence' },
        { cmd: 'Set-MgUserLicense -UserId $u -AddLicenses @() -RemoveLicenses @($sku)', desc: 'Remove a licence' },
        { cmd: 'Get-MgUserLicenseDetail -UserId $u', desc: 'A user’s licences' },
      ],
      note: 'Group-based licensing in Entra ID is usually easier to manage than per-user scripts.',
    },
    {
      kind: 'commands',
      title: 'Raw Graph calls',
      lang: 'powershell',
      items: [
        { cmd: 'Invoke-MgGraphRequest -Method GET -Uri "v1.0/me"', desc: 'Call any endpoint' },
        { cmd: 'Invoke-MgGraphRequest -Method GET -Uri "beta/reports/authenticationMethods/userRegistrationDetails"', desc: 'A beta endpoint' },
      ],
    },
    {
      kind: 'gotchas',
      title: 'Traps',
      items: [
        'Scopes stick to your session: reconnect to add more, and consent may need an admin.',
        'Most list cmdlets page: use -All, or you silently get the first 100.',
        'Advanced filters ($count, endsWith, ne) need -ConsistencyLevel eventual and -CountVariable.',
        'Beta cmdlets (Microsoft.Graph.Beta) can change without notice; prefer v1.0 in scripts.',
        'Delegated calls can’t do more than your role allows, whatever scope you consent to.',
      ],
    },
  ],
}
