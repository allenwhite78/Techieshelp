/**
 * G2: Microsoft Entra B2B guest settings (baseline). Sources checked 11 Dec 2026 against Microsoft Learn: Configure
 * external collaboration settings (Entra ID → External Identities → External collaboration settings; guest user
 * access levels; guest invite settings; self-service sign-up; external user leave settings; collaboration
 * restrictions allow/deny domains; least-privileged roles, Guest Inviter; authorizationPolicy) and Cross-tenant access
 * overview (defaults: B2B collaboration on, MFA/device claims not trusted, direct connect blocked; organisational
 * settings override defaults; trust settings and scoping need P1; review sign-in logs first; protected actions;
 * CrossTenantAccessSettings audit category).
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  collab: { title: 'Configure external collaboration settings', url: `${LEARN}/entra/external-id/external-collaboration-settings-configure` },
  xtap: { title: 'Cross-tenant access overview', url: `${LEARN}/entra/external-id/cross-tenant-access-overview` },
  authPolicy: { title: 'Get-MgPolicyAuthorizationPolicy', url: `${LEARN}/powershell/module/microsoft.graph.identity.signins/get-mgpolicyauthorizationpolicy` },
}

export const entraB2bGuestSettings: GuideSeed = {
  slug: 'entra-b2b-guest-settings',
  title: 'Microsoft Entra B2B guest settings',
  summary: 'Decide who can invite guests into your Microsoft Entra tenant, what guests can see once they’re in, which organisations they can come from, and whether to trust their home tenant’s MFA, so outside collaboration works without becoming a back door.',
  outcome: 'By the end guests see only their own directory objects, only named roles can invite them, invitations are limited to the domains you choose (if you need that), and partner organisations you trust have their MFA claims accepted.',
  inShort: 'To lock down Microsoft Entra B2B guests, open Entra ID → External Identities → External collaboration settings and set Guest user access to the most restrictive option, Guest invite settings to "Only users assigned to specific admin roles can invite guest users" (then give the Guest Inviter role to the people who need it), and use Collaboration restrictions to allow or deny specific domains. In Cross-tenant access settings, add partner organisations and trust their MFA if they enforce it. Check sign-in logs before tightening anything.',
  keyPoints: [
    { point: 'By default guests have limited access to directory objects; the most restrictive option limits them to their own.' },
    { point: 'Restrict invitations to named roles and use the Guest Inviter role for the people who genuinely need it.' },
    { point: 'Out of the box, B2B collaboration is allowed with every Microsoft Entra organisation and their MFA isn’t trusted.' },
    { point: 'Per-partner organisational settings override the defaults; trust settings need Microsoft Entra ID P1.' },
    { point: 'Look at who actually collaborates with you before blocking anything: blocking by default can break business-critical access.' },
  ],
  guideType: 'baseline',
  category: 'identity',
  vendors: ['microsoft'],
  product: 'Microsoft Entra ID',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'External collaboration settings are included; cross-tenant trust settings and per-user/app scoping need Microsoft Entra ID P1',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'Microsoft Entra admin center, Microsoft Graph PowerShell (December 2026)',
  licences: 'Microsoft Entra ID (any edition) for external collaboration settings; Microsoft Entra ID P1 for cross-tenant trust settings and scoping.',
  roles: [{ role: 'External Identity Provider Administrator (avoid Global Administrator)' }, { role: 'Security Administrator for cross-tenant access settings' }],
  prerequisites: [
    { item: 'A list of partner organisations you work with, and their domains (for example {{partnerDomain}}).' },
    { item: 'The people who should be able to invite guests.' },
    { item: 'Access to sign-in logs to see current guest activity.' },
  ],
  blastRadius: 'Tenant-wide: changes what every guest can see, who can invite, and which organisations can collaborate.',
  productionWarning: 'Tightening invitation rights or domain restrictions stops people inviting guests straight away. Changing guest access affects existing guests. Tell team owners and the service desk first.',
  sceneSlug: 'guide-entra-b2b',
  variables: [
    { key: 'partnerDomain', label: 'A partner domain', default: 'fabrikam.example', pattern: '^[a-z0-9.-]+\\.[a-z]{2,}$' },
    { key: 'inviterUpn', label: 'A user who should invite guests', default: 'projects.lead@contoso.example', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
  ],
  steps: [
    {
      key: 'review',
      title: 'Check who you actually collaborate with',
      diagramFocus: ['partners'],
      why: 'Microsoft warns that blocking by default can break business-critical access. Sign-in logs show which organisations your guests come from today.',
      powershell: "Connect-MgGraph -Scopes 'AuditLog.Read.All'\n# Recent sign-ins by guests (cross-tenant), grouped by their home tenant\nGet-MgAuditLogSignIn -Filter \"userType eq 'guest'\" -Top 500 | Group-Object HomeTenantId | Sort-Object Count -Descending | Select-Object Count, Name",
      verify: { expected: 'A list of the tenants your guests sign in from, with counts. Logs may only go back 30 days.' },
      rollback: 'Nothing to undo: this step only reads.',
      sources: [S.xtap],
    },
    {
      key: 'guest-access',
      title: 'Limit what guests can see',
      diagramFocus: ['guests', 'tenant'],
      why: 'Guests rarely need to browse your directory. The most restrictive option limits them to their own objects.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra admin center' }, { item: 'Entra ID' }, { item: 'External Identities' }, { item: 'External collaboration settings' }],
        settings: [{ setting: 'Guest user access', value: 'Guest user access is restricted to properties and memberships of their own directory objects (most restrictive)' }],
      },
      verify: { shell: 'powershell', code: "Connect-MgGraph -Scopes 'Policy.Read.All'\nGet-MgPolicyAuthorizationPolicy | Format-List GuestUserRoleId, AllowInvitesFrom", expected: 'GuestUserRoleId changes after you save (it maps to the access level you chose).' },
      rollback: 'Set Guest user access back to the default (limited access) and save.',
      sources: [S.collab, S.authPolicy],
    },
    {
      key: 'invites',
      title: 'Choose who can invite guests',
      diagramFocus: ['tenant', 'inviter'],
      why: 'If anyone can invite anyone, guest accounts appear with no owner. Limiting invitations to specific roles, and handing out Guest Inviter, keeps it deliberate.',
      portal: {
        breadcrumb: [{ item: 'External Identities' }, { item: 'External collaboration settings' }],
        settings: [
          { setting: 'Guest invite settings', value: 'Only users assigned to specific admin roles can invite guest users' },
          { setting: 'Enable guest self-service sign up via user flows', value: 'No (unless you’ve built a user flow for it)' },
        ],
      },
      powershell: "Connect-MgGraph -Scopes 'RoleManagement.ReadWrite.Directory'\n$role = Get-MgDirectoryRole | Where-Object { $_.DisplayName -eq 'Guest Inviter' }\n$user = Get-MgUser -UserId {{inviterUpn}}\nNew-MgDirectoryRoleMemberByRef -DirectoryRoleId $role.Id -BodyParameter @{ '@odata.id' = \"https://graph.microsoft.com/v1.0/directoryObjects/$($user.Id)\" }",
      watchOut: 'Get-MgDirectoryRole only returns roles that have been activated (used at least once); if Guest Inviter isn’t listed, assign it once in the portal first.',
      verify: { expected: '{{inviterUpn}} can invite a guest; an ordinary user can’t.' },
      rollback: 'Set Guest invite settings back to the previous option, or remove {{inviterUpn}} from Guest Inviter.',
      sources: [S.collab],
    },
    {
      key: 'domains',
      title: 'Optional: allow or deny specific domains',
      diagramFocus: ['partners', 'tenant'],
      why: 'Collaboration restrictions let you deny invitations to particular domains, or allow them only to named partners.',
      portal: {
        breadcrumb: [{ item: 'External Identities' }, { item: 'External collaboration settings' }, { item: 'Collaboration restrictions' }],
        settings: [{ setting: 'Allow or deny invitations to the domains you specify', value: 'For example, allow {{partnerDomain}} and your other partners', note: 'One domain per line' }],
      },
      watchOut: 'An allow list blocks invitations to every other domain, including new suppliers. Agree how people ask for additions.',
      verify: { expected: 'An invitation to an address outside the allowed domains is refused.' },
      rollback: 'Set Collaboration restrictions back to allowing invitations to any domain.',
      sources: [S.collab],
    },
    {
      key: 'xtap',
      title: 'Add trusted partners and accept their MFA',
      diagramFocus: ['partners'],
      why: 'Out of the box your tenant doesn’t trust another organisation’s MFA, so guests are prompted again. For partners that enforce MFA, trusting their claim avoids double prompts while your Conditional Access still applies.',
      portal: {
        breadcrumb: [{ item: 'External Identities' }, { item: 'Cross-tenant access settings' }, { item: 'Organizational settings' }, { item: 'Add organization' }],
        settings: [
          { setting: 'Organisation', value: '{{partnerDomain}}' },
          { setting: 'Inbound access → Trust settings', value: 'Trust multifactor authentication from Microsoft Entra tenants' },
        ],
      },
      watchOut: 'If you trust partner MFA, consider excluding external users from the Microsoft Entra ID Protection MFA registration policy: together they can block access.',
      verify: { expected: 'A guest from {{partnerDomain}} who has done MFA at home isn’t prompted again by your tenant.' },
      rollback: 'Remove the organisation, or clear the trust setting.',
      sources: [S.xtap],
    },
    {
      key: 'audit',
      title: 'Watch for changes',
      diagramFocus: ['tenant'],
      why: 'Cross-tenant settings change who can get in. Their changes are logged, and can be protected with Conditional Access as protected actions.',
      portal: {
        breadcrumb: [{ item: 'Entra ID' }, { item: 'Monitoring & health' }, { item: 'Audit logs' }],
        settings: [{ setting: 'Category', value: 'CrossTenantAccessSettings' }],
      },
      verify: { expected: 'Your changes from this guide appear in the audit log.' },
      rollback: 'Nothing to undo: this step only reads.',
      sources: [S.xtap],
    },
  ],
  goodLooksLike: [
    { item: 'Guests can see only their own directory objects.' },
    { item: 'Only specific roles (and named Guest Inviters) can invite guests.' },
    { item: 'Partner organisations are listed in cross-tenant access, with MFA trust where they enforce it.' },
    { item: 'Changes to external settings are audited, and guest accounts are reviewed with access reviews.' },
  ],
  related: {
    tools: ['entra-role-finder', 'conditional-access-planner', 'm365-governance-generator'],
    walkthroughs: ['conditional-access-evaluation'],
    articles: ['microsoft-365-teams-governance'],
    cheatSheets: ['graph-powershell-m365'],
    guides: ['teams-external-access-guest-settings', 'sharepoint-onedrive-external-sharing', 'entra-access-reviews'],
  },
  nextSteps: [
    { label: 'Teams external access and guest settings', href: '/guides/teams-external-access-guest-settings' },
    { label: 'SharePoint and OneDrive external sharing lockdown', href: '/guides/sharepoint-onedrive-external-sharing' },
    { label: 'Entra Role Finder', href: '/apps/entra-role-finder' },
  ],
  faqs: [
    { question: 'What’s the default guest user access in Microsoft Entra ID?', answer: 'Limited access to properties and memberships of directory objects. The most restrictive option limits guests to their own directory objects.' },
    { question: 'How do I stop everyone inviting guests?', answer: 'Set Guest invite settings to “Only users assigned to specific admin roles can invite guest users”, then give the Guest Inviter role to the people who need it.' },
    { question: 'Does my tenant trust a guest’s MFA from their home tenant?', answer: 'Not by default. Add the partner in Cross-tenant access settings and turn on MFA trust (needs Microsoft Entra ID P1).' },
    { question: 'Can I block invitations to certain domains?', answer: 'Yes. Collaboration restrictions let you deny invitations to specific domains or allow only the domains you list.' },
    { question: 'Which role do I need to change these settings?', answer: 'External Identity Provider Administrator for external collaboration settings, and Security Administrator for cross-tenant access settings. Avoid Global Administrator.' },
  ],
  status: 'published',
  reviewNotes: 'Written 11 Dec 2026 from Microsoft Learn: external collaboration settings (path, labels for guest access and invite settings, self-service sign-up, leave settings, collaboration restrictions wording, roles, Guest Inviter, authorizationPolicy, the Guest Inviter Graph PowerShell pattern), cross-tenant access overview (defaults, organisational settings precedence, trust settings and P1, review logs first and 30-day logs, MFA registration policy note, protected actions, CrossTenantAccessSettings audit category). The cross-tenant settings breadcrumb under External Identities is not spelt out on the overview page (it says the settings are configured in the portal). The guest sign-in grouping query and the activated-roles watch-out are our own; Get-MgAuditLogSignIn is named on the overview page.',
}
