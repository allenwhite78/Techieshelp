/**
 * Migration guide (C2 proposal batch C, 19 Dec 2026): move scripts from the MSOnline and AzureAD PowerShell modules to
 * the Microsoft Graph PowerShell SDK. No /end-of-support page (the modules are retired, not versioned products).
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 19 Dec 2026:
 * - Learn, Azure AD PowerShell migration FAQ: AzureAD, AzureADPreview and MSOnline deprecated 30 March 2024; support
 *   only for critical security fixes until 30 March 2025; MSOnline retired as of 30 May 2025; cmdlet maps to Graph
 *   PowerShell and to Microsoft Entra PowerShell.
 * - Microsoft Entra blog, "Action required: MSOnline and AzureAD PowerShell retirement" (Jan 2025): MSOnline retirement
 *   April to late May 2025; AzureAD retirement after 1 July 2025; the Entra recommendation "Migrate from the retiring
 *   MSOnline and AzureAD PowerShell usage to Microsoft Graph PowerShell" reports usage in the last 30 days.
 * - Microsoft Entra blog, "Important Update: AzureAD PowerShell retirement" (Jun 2025): Microsoft Entra PowerShell's
 *   compatibility mode: Import-Module Microsoft.Entra.Users, Connect-Entra, Enable-EntraAzureADAlias.
 * - Learn, "Find Azure AD PowerShell and MSOnline cmdlets in Microsoft Graph PowerShell" (cmdlet map): the pairs used here.
 * - Learn, Upgrade from Azure AD PowerShell to Microsoft Graph PowerShell (migration steps): scripts won't work unchanged;
 *   map cmdlets, parameters and filters; Find-MgGraphCommand and Find-MgGraphPermission; -ConsistencyLevel.
 * - Learn, Install the Microsoft Graph PowerShell SDK: Install-Module Microsoft.Graph -Scope CurrentUser -Repository
 *   PSGallery -Force; PowerShell 7+ recommended; Windows PowerShell 5.1 needs .NET Framework 4.7.2 and RemoteSigned;
 *   Get-InstalledModule Microsoft.Graph.
 * - Learn, Find-MgGraphCommand: Find-MgGraphCommand -Command Get-MgUser | Select -First 1 -ExpandProperty Permissions.
 * - Learn, Get-MgUser and Set-MgUserLicense references: -All; -ConsistencyLevel eventual with -Count and -Filter;
 *   User.ReadBasic.All least privileged for Get-MgUser; Set-MgUserLicense -AddLicenses @{SkuId = …} -RemoveLicenses @(),
 *   least privileged LicenseAssignment.ReadWrite.All.
 * - Learn, Authentication module cmdlets: app-only with Connect-MgGraph -ClientId -TenantId -CertificateThumbprint,
 *   certificate loaded from Cert:\CurrentUser\My or Cert:\LocalMachine\My.
 * - Learn, Microsoft Entra PowerShell overview and migration guide: over 98% compatible with AzureAD PowerShell, over
 *   80% parity with MSOnline; Test-EntraScript checks a script.
 * - Learn, Get started with the Microsoft Graph PowerShell SDK: Application Administrator or Cloud Application Administrator
 *   to grant consent.
 * Not run here: the PowerShell Gallery isn't reachable from this workspace.
 */
import type { GuideSeed } from '.'

const S = {
  faq: { title: 'Azure AD PowerShell to Microsoft Graph and Microsoft Entra PowerShell migration FAQ (Microsoft Learn)', url: 'https://learn.microsoft.com/powershell/azure/active-directory/migration-faq' },
  blog: { title: 'Action required: MSOnline and AzureAD PowerShell retirement, 2025 info and resources (Microsoft Entra blog)', url: 'https://techcommunity.microsoft.com/blog/microsoft-entra-blog/action-required-msonline-and-azuread-powershell-retirement---2025-info-and-resou/4364991' },
  blogAzureAd: { title: 'Important Update: AzureAD PowerShell retirement (Microsoft Entra blog)', url: 'https://techcommunity.microsoft.com/blog/microsoft-entra-blog/important-update-azuread-powershell-retirement/4364989' },
  map: { title: 'Find Azure AD PowerShell and MSOnline cmdlets in Microsoft Graph PowerShell (Microsoft Learn)', url: 'https://learn.microsoft.com/powershell/microsoftgraph/azuread-msoline-cmdlet-map' },
  steps: { title: 'Upgrade from Azure AD PowerShell to Microsoft Graph PowerShell (Microsoft Learn)', url: 'https://learn.microsoft.com/powershell/microsoftgraph/migration-steps' },
  install: { title: 'Install the Microsoft Graph PowerShell SDK (Microsoft Learn)', url: 'https://learn.microsoft.com/powershell/microsoftgraph/installation' },
  findCmd: { title: 'Use Find-MgGraphCommand (Microsoft Learn)', url: 'https://learn.microsoft.com/powershell/microsoftgraph/find-mg-graph-command' },
  getUser: { title: 'Get-MgUser (Microsoft Learn)', url: 'https://learn.microsoft.com/powershell/module/microsoft.graph.users/get-mguser' },
  license: { title: 'Set-MgUserLicense (Microsoft Learn)', url: 'https://learn.microsoft.com/powershell/module/microsoft.graph.users.actions/set-mguserlicense' },
  auth: { title: 'Authentication module cmdlets in Microsoft Graph PowerShell (Microsoft Learn)', url: 'https://learn.microsoft.com/powershell/microsoftgraph/authentication-commands' },
  entra: { title: 'Microsoft Entra PowerShell overview (Microsoft Learn)', url: 'https://learn.microsoft.com/powershell/entra-powershell/overview' },
  entraMigrate: { title: 'Migrate to Microsoft Entra PowerShell (Microsoft Learn)', url: 'https://learn.microsoft.com/powershell/entra-powershell/migration-guide' },
}

export const msonlineAzureadToGraphPowershell: GuideSeed = {
  slug: 'msonline-azuread-to-graph-powershell',
  title: 'Move scripts from MSOnline and AzureAD PowerShell to Microsoft Graph PowerShell',
  summary: 'Find every script that still uses the retired MSOnline module or the retiring AzureAD module, install the Microsoft Graph PowerShell SDK, map each cmdlet with Microsoft’s cmdlet map, connect with the least permissions each script needs, switch unattended scripts to certificate-based app-only sign-in, then test and remove the old modules.',
  outcome: 'By the end your scripts use Microsoft Graph PowerShell (Connect-MgGraph, Get-MgUser and the rest) with the least permissions they need, unattended jobs sign in with a certificate, and the MSOnline and AzureAD modules are gone from your machines.',
  inShort: 'Microsoft deprecated the MSOnline and AzureAD PowerShell modules in March 2024. MSOnline was retired on 30 May 2025, and Microsoft said AzureAD would be retired after 1 July 2025, so scripts that use them fail or soon will. Find them with the Microsoft Entra recommendation and a search of your script folders, install Microsoft.Graph, and rewrite each cmdlet using Microsoft’s cmdlet map (Get-MsolUser becomes Get-MgUser, Set-MsolUserLicense becomes Set-MgUserLicense). Use Find-MgGraphCommand to see the permissions each cmdlet needs, connect with only those, and give unattended scripts an app registration with a certificate. For AzureAD scripts, Microsoft Entra PowerShell’s compatibility mode is a quicker stopgap.',
  keyPoints: [
    { point: 'MSOnline was retired on 30 May 2025; Microsoft set AzureAD’s retirement for after 1 July 2025.' },
    { point: 'Scripts don’t work unchanged: cmdlet names, parameters and filters differ in Microsoft Graph PowerShell.' },
    { point: 'Microsoft’s cmdlet map gives the Graph equivalent for each MSOnline and AzureAD cmdlet.' },
    { point: 'Ask for the least permissions: Find-MgGraphCommand lists the permissions each cmdlet can use.' },
    { point: 'Unattended scripts should sign in as an app with a certificate, not a stored password.' },
  ],
  guideType: 'migrate',
  category: 'identity',
  vendors: ['microsoft'],
  product: 'Microsoft Graph PowerShell',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'Free',
  freeToTry: true,
  worksWith: 'Microsoft Graph PowerShell SDK v1.0 module on PowerShell 7+ or Windows PowerShell 5.1; Microsoft Entra ID (December 2026)',
  licences: 'None for the SDK. The tenant needs whatever licences the scripts manage.',
  roles: [{ role: 'An admin with the Application Administrator or Cloud Application Administrator role, to grant consent to Microsoft Graph permissions' }, { role: 'Application Administrator, for an app registration for unattended scripts' }],
  prerequisites: [
    { item: 'The scripts that use MSOnline or AzureAD cmdlets, in version control.' },
    { item: 'PowerShell 7 or later (recommended), or Windows PowerShell 5.1 with .NET Framework 4.7.2.' },
    { item: 'A test tenant or test accounts to run the rewritten scripts against first.' },
  ],
  blastRadius: 'Whatever each script changes: users, groups, licences or devices in the tenant.',
  productionWarning: 'Run each rewritten script against test accounts or with read-only cmdlets first. Graph cmdlets return different objects and properties from the old modules, so check the output before letting a script change anything.',
  sceneSlug: 'guide-graph-powershell',
  variables: [
    { key: 'tenantId', label: 'Tenant ID', default: '00000000-0000-0000-0000-000000000000', pattern: '^[0-9a-fA-F-]{36}$' },
    { key: 'appId', label: 'App registration (client) ID for unattended scripts', default: '00000000-0000-0000-0000-000000000001', pattern: '^[0-9a-fA-F-]{36}$' },
    { key: 'certThumbprint', label: 'Certificate thumbprint', default: '0000000000000000000000000000000000000000', pattern: '^[0-9A-Fa-f]{40}$' },
  ],
  steps: [
    {
      key: 'find',
      title: 'Find the scripts that still use MSOnline or AzureAD',
      diagramFocus: ['old'],
      why: 'Microsoft Entra has a recommendation that reports use of the retiring modules in the last 30 days. Combine it with a search of your script folders, scheduled tasks and runbooks, so nothing is missed.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra admin center' }, { item: 'Identity' }, { item: 'Overview' }, { item: 'Recommendations' }],
        settings: [
          { setting: 'Recommendation', value: 'Migrate from the retiring MSOnline and AzureAD PowerShell usage to Microsoft Graph PowerShell' },
          { setting: 'More details', value: 'The operations used, last request time and how many users ran them' },
        ],
      },
      cli: { tool: 'other', code: "Get-ChildItem -Path .\\scripts -Recurse -Include *.ps1, *.psm1 |\n  Select-String -Pattern '\\b(Connect-MsolService|Connect-AzureAD|[A-Za-z]+-Msol[A-Za-z]+|[A-Za-z]+-AzureAD[A-Za-z]+)\\b' |\n  Select-Object Path, LineNumber, Line" },
      watchOut: 'Look beyond the script folder: scheduled tasks, Azure Automation runbooks and other people’s machines often hold copies.',
      verify: { expected: 'A list of scripts, with each MSOnline or AzureAD cmdlet they use.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.blog, S.faq],
    },
    {
      key: 'install',
      title: 'Install the Microsoft Graph PowerShell SDK',
      diagramFocus: ['graph'],
      why: 'Microsoft Graph PowerShell is the replacement for both modules. PowerShell 7 or later is recommended; Windows PowerShell 5.1 also works with .NET Framework 4.7.2 and an execution policy of RemoteSigned.',
      cli: { tool: 'other', code: 'Install-Module Microsoft.Graph -Scope CurrentUser -Repository PSGallery -Force\nGet-InstalledModule Microsoft.Graph' },
      watchOut: 'Install the beta module (Microsoft.Graph.Beta) only if a cmdlet you need exists only in beta; the cmdlet map shows these as Get-MgBeta… names.',
      verify: { expected: 'Get-InstalledModule lists Microsoft.Graph with a current version.' },
      rollback: 'Uninstall-Module Microsoft.Graph.',
      sources: [S.install],
    },
    {
      key: 'map',
      title: 'Map each cmdlet with Microsoft’s cmdlet map',
      diagramFocus: ['old', 'graph'],
      why: 'Scripts written for the old modules won’t run in Microsoft Graph PowerShell unchanged. Microsoft’s cmdlet map gives the Graph equivalent of each MSOnline and AzureAD cmdlet; then map parameters and filters to the new syntax.',
      cli: { tool: 'other', code: '# Common pairs from Microsoft’s cmdlet map\n# Connect-MsolService, Connect-AzureAD   -> Connect-MgGraph\n# Get-MsolUser, Get-AzureADUser          -> Get-MgUser\n# Set-MsolUser, Set-MsolUserPrincipalName -> Update-MgUser\n# Set-MsolUserLicense                    -> Set-MgUserLicense\n# Get-MsolAccountSku                     -> Get-MgSubscribedSku\n# Get-MsolGroupMember                    -> Get-MgGroupMember\n# Add-MsolGroupMember                    -> New-MgGroupMemberByRef\n# Get-MsolRoleMember                     -> Get-MgDirectoryRoleMember\n# Set-MsolUserPassword                   -> Reset-MgUserAuthenticationMethodPassword\n# Get-MsolCompanyInformation             -> Get-MgOrganization' },
      watchOut: 'Some cmdlets map to a beta cmdlet or have no equivalent. Check every cmdlet in your list against the map rather than guessing from the name.',
      verify: { expected: 'Each old cmdlet in your list has a Graph cmdlet next to it, or a note that it has none.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.map, S.steps],
    },
    {
      key: 'permissions',
      title: 'Find the least permissions each script needs',
      diagramFocus: ['graph'],
      why: 'Connect-MgGraph asks for permission scopes rather than a role. Find-MgGraphCommand lists the permissions a cmdlet can use; ask for the least privileged ones that cover the whole script.',
      cli: { tool: 'other', code: "Find-MgGraphCommand -Command Get-MgUser | Select -First 1 -ExpandProperty Permissions\nConnect-MgGraph -TenantId '{{tenantId}}' -Scopes 'User.Read.All'" },
      watchOut: 'Find-MgGraphCommand doesn’t show how privileged each permission is; each cmdlet’s reference page lists them from least to most privileged. For example, Get-MgUser’s least privileged is User.ReadBasic.All, and Set-MgUserLicense’s is LicenseAssignment.ReadWrite.All.',
      verify: { expected: 'A short list of scopes per script, with admin consent granted once for the Microsoft Graph Command Line Tools app or your own app.' },
      rollback: 'Remove consented permissions from the app in Enterprise applications.',
      sources: [S.findCmd, S.steps, S.getUser, S.license],
    },
    {
      key: 'rewrite',
      title: 'Rewrite and test the scripts',
      diagramFocus: ['graph', 'tenant'],
      why: 'Graph cmdlets page results, filter on the server and return Graph objects. Ask for all results with -All, and use -ConsistencyLevel eventual with a count for advanced queries.',
      cli: { tool: 'other', code: "Get-MgUser -All | Format-List Id, DisplayName, Mail, UserPrincipalName\nGet-MgUser -ConsistencyLevel eventual -Count userCount -Filter \"startsWith(DisplayName, 'a')\"\n\n$sku = Get-MgSubscribedSku -All | Where SkuPartNumber -eq 'EMSPREMIUM'\nSet-MgUserLicense -UserId 'pat@contoso.example' -AddLicenses @{SkuId = $sku.SkuId} -RemoveLicenses @()" },
      watchOut: 'Properties that aren’t returned by default need -Property. Run read-only cmdlets first and compare their output with the old script’s before changing anything.',
      verify: { expected: 'Each rewritten script gives the same result as the old one against test accounts.' },
      rollback: 'Keep running the old script where it still works while you fix the new one; MSOnline no longer works, so prioritise its scripts.',
      sources: [S.getUser, S.license, S.steps],
    },
    {
      key: 'unattended',
      title: 'Sign unattended scripts in with a certificate',
      diagramFocus: ['graph', 'app'],
      why: 'Scheduled scripts can’t sign in interactively. App-only access uses an app registration with application permissions and a certificate; Connect-MgGraph loads the certificate by thumbprint from Cert:\\CurrentUser\\My or Cert:\\LocalMachine\\My.',
      cli: { tool: 'other', code: "Connect-MgGraph -ClientId '{{appId}}' -TenantId '{{tenantId}}' -CertificateThumbprint '{{certThumbprint}}'" },
      watchOut: 'Don’t store passwords or client secrets in scripts. Grant the app only the application permissions its script needs, and rotate the certificate before it expires.',
      verify: { expected: 'Get-MgContext shows the app ID and AppOnly authentication, and the scheduled run succeeds.' },
      rollback: 'Disable the app registration and remove its permissions.',
      sources: [S.auth],
    },
    {
      key: 'retire',
      title: 'Remove the old modules',
      diagramFocus: ['old'],
      why: 'Once every script runs on Graph, uninstall MSOnline and AzureAD everywhere, so nothing falls back to them. For AzureAD scripts you can’t rewrite yet, Microsoft Entra PowerShell’s compatibility mode runs most of them with a couple of changed lines.',
      cli: { tool: 'other', code: "Uninstall-Module MSOnline -AllVersions\nUninstall-Module AzureAD -AllVersions\n\n# Stopgap for AzureAD scripts only\nImport-Module -Name Microsoft.Entra.Users\nConnect-Entra\nEnable-EntraAzureADAlias" },
      watchOut: 'Microsoft Entra PowerShell is over 98% compatible with AzureAD PowerShell but has only about 80% parity with MSOnline, so rewrite MSOnline scripts for Graph. Test-EntraScript checks whether an AzureAD script works with it.',
      verify: { expected: 'Get-InstalledModule shows no MSOnline or AzureAD module, and the Entra recommendation shows no recent use.' },
      rollback: 'Not needed: MSOnline is retired, and AzureAD is retiring.',
      sources: [S.faq, S.blogAzureAd, S.entra, S.entraMigrate],
    },
  ],
  finalChecks: 'No script in your repositories, scheduled tasks or runbooks uses an MSOnline or AzureAD cmdlet; every script connects with Connect-MgGraph using the least scopes it needs; unattended scripts use certificate-based app-only access; and the Entra recommendation shows no recent use of the old modules.',
  teardown: 'Delete any old credentials the scripts used to sign in (service accounts with passwords) once the certificate-based app is working.',
  related: {
    tools: ['graph-permission-finder', 'powershell-admin-builder', 'entra-role-finder'],
    walkthroughs: ['oauth2-authorisation-code-pkce'],
    articles: ['decode-jwt-entra-id-claims'],
    cheatSheets: [],
    guides: ['entra-app-secret-certificate-rotation'],
  },
  nextSteps: [
    { label: 'Graph Permission Finder', href: '/apps/graph-permission-finder' },
    { label: 'Rotate app registration secrets and certificates', href: '/guides/entra-app-secret-certificate-rotation' },
  ],
  faqs: [
    { question: 'Does the MSOnline PowerShell module still work?', answer: 'No. Microsoft retired the MSOnline module on 30 May 2025, after deprecating it in March 2024. Move its scripts to Microsoft Graph PowerShell.' },
    { question: 'When is AzureAD PowerShell retired?', answer: 'Support ended on 30 March 2025, and Microsoft said it would retire the AzureAD module after 1 July 2025. Move its scripts to Microsoft Graph PowerShell, or use Microsoft Entra PowerShell’s compatibility mode as a stopgap.' },
    { question: 'What replaces Get-MsolUser?', answer: 'Get-MgUser in Microsoft Graph PowerShell. Use -All to return every user and -Filter for server-side filtering.' },
    { question: 'What replaces Set-MsolUserLicense?', answer: 'Set-MgUserLicense, with -AddLicenses @{SkuId = …} and -RemoveLicenses. Get the SKU IDs with Get-MgSubscribedSku.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 19 Dec 2026 by build chat 2 (C2 proposal batch C) under the label-to-source check, from Microsoft Learn (migration FAQ, migration steps, the MSOnline and AzureAD cmdlet map, install, Find-MgGraphCommand, Get-MgUser, Set-MgUserLicense, authentication cmdlets, Microsoft Entra PowerShell overview and migration guide) and two Microsoft Entra blog posts (the 2025 retirement timeline and the AzureAD update). Not run: the PowerShell Gallery isn’t reachable from this workspace, so no module could be installed. Ours, not Microsoft’s: the Select-String search for old cmdlets, the Get-MgContext check, Uninstall-Module for the old modules, and the teardown. The cmdlet pairs are copied from the cmdlet map as read on 19 Dec 2026. Re-audit round 9 (19 Dec 2026): 18 items re-checked; 1 error fixed (the consent roles now follow Learn’s get-started page: Application Administrator or Cloud Application Administrator); AzureAD’s retirement is stated as Microsoft announced it (after 1 July 2025), and Find-MgGraphCommand is described as not showing privilege levels.',
}
