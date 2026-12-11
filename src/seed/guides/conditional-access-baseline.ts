/**
 * G1 #3: Conditional Access baseline policy set (baseline; lock-out risk → Chalks' review).
 * Aligned with the Project doc conditional-access-automation.md and the site's Conditional Access Policy Planner.
 * Sources checked 10 Dec 2026: CA overview (ms.date 2026-04-27), report-only (2026-06-01), admin phishing-resistant
 * MFA (2026-03-24), all-users MFA (2026-03-24), block legacy auth (2026-03-24), sign-in risk (2026-03-24), user risk
 * (2026-10-06), compliant device for admins, authentication strengths (2025-03-04), security defaults (2025-07-21).
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const CA = `${LEARN}/entra/identity/conditional-access`
const S = {
  overview: { title: 'What is Conditional Access?', url: `${CA}/overview` },
  common: { title: 'Conditional Access templates', url: `${CA}/concept-conditional-access-policy-common` },
  reportOnly: { title: 'Conditional Access report-only mode', url: `${CA}/concept-conditional-access-report-only` },
  admins: { title: 'Require phishing-resistant MFA for administrators', url: `${CA}/policy-admin-phish-resistant-mfa` },
  allUsers: { title: 'Require MFA for all users with authentication strength', url: `${CA}/policy-all-users-mfa-strength` },
  legacy: { title: 'Block legacy authentication with Conditional Access', url: `${CA}/policy-block-legacy-authentication` },
  signInRisk: { title: 'Require MFA for elevated sign-in risk', url: `${CA}/policy-risk-based-sign-in` },
  userRisk: { title: 'Require risk remediation for risky users', url: `${CA}/policy-risk-based-user` },
  device: { title: 'Require compliant or hybrid joined device for administrators', url: `${CA}/policy-alt-admin-device-compliand-hybrid` },
  strengths: { title: 'Conditional Access authentication strengths', url: `${LEARN}/entra/identity/authentication/concept-authentication-strengths` },
  newPolicy: { title: 'New-MgIdentityConditionalAccessPolicy (Microsoft Graph PowerShell)', url: `${LEARN}/powershell/module/microsoft.graph.identity.signins/new-mgidentityconditionalaccesspolicy` },
  updatePolicy: { title: 'Update-MgIdentityConditionalAccessPolicy (Microsoft Graph PowerShell)', url: `${LEARN}/powershell/module/microsoft.graph.identity.signins/update-mgidentityconditionalaccesspolicy` },
  grant: { title: 'conditionalAccessGrantControls resource type (Microsoft Graph)', url: `${LEARN}/graph/api/resources/conditionalaccessgrantcontrols` },
  defaults: { title: 'Security defaults in Microsoft Entra ID', url: `${LEARN}/entra/fundamentals/security-defaults` },
  ea: { title: 'Manage emergency access admin accounts', url: `${LEARN}/entra/identity/role-based-access-control/security-emergency-access` },
  tap: { title: 'Configure a Temporary Access Pass', url: `${LEARN}/entra/identity/authentication/howto-authentication-temporary-access-pass` },
}

const ADMIN_ROLES = ['Global Administrator', 'Application Administrator', 'Authentication Administrator', 'Billing Administrator', 'Cloud Application Administrator', 'Conditional Access Administrator', 'Exchange Administrator', 'Helpdesk Administrator', 'Password Administrator', 'Privileged Authentication Administrator', 'Privileged Role Administrator', 'Security Administrator', 'SharePoint Administrator', 'User Administrator']

const setup = `Connect-MgGraph -Scopes 'Policy.ReadWrite.ConditionalAccess','Policy.Read.All','Group.Read.All','RoleManagement.Read.Directory'
$eaGroup = (Get-MgGroup -Filter "displayName eq '{{groupName}}'").Id
# Built-in authentication strengths by name
$strength = @{}
(Invoke-MgGraphRequest -Method GET -Uri "https://graph.microsoft.com/beta/identity/conditionalAccess/authenticationStrength/policies?\`$filter=policyType eq 'builtIn'").value |
  ForEach-Object { $strength[$_.displayName] = $_.id }
# The 14 admin roles Microsoft recommends, by template ID
$adminRoles = @(${ADMIN_ROLES.map((r) => `'${r}'`).join(', ')}) |
  ForEach-Object { (Get-MgRoleManagementDirectoryRoleDefinition -Filter "displayName eq '$_'").TemplateId }`

export const conditionalAccessBaseline: GuideSeed = {
  slug: 'conditional-access-baseline',
  title: 'Conditional Access baseline policy set',
  summary: 'Build Microsoft’s baseline Conditional Access policies in Microsoft Entra ID: phishing-resistant MFA for admins, MFA for everyone, block legacy authentication, risk-based policies and compliant devices for admins, all in report-only first.',
  outcome: 'By the end you’ll have six named Conditional Access policies, tested in report-only mode and switched on one at a time, with your emergency access accounts excluded from all of them.',
  inShort: 'A Conditional Access baseline is a small set of Microsoft-recommended policies: phishing-resistant MFA for admin roles, MFA for all users, a block on legacy authentication, and, with Entra ID P2, sign-in and user risk policies. Create each in report-only mode, check the sign-in logs for what it would have done, then turn them on one at a time, admins first, always excluding your emergency access group.',
  keyPoints: [
    { point: 'Needs Microsoft Entra ID P1; the two risk policies need P2.' },
    { point: 'Every policy excludes the EmergencyAccess group and starts in report-only mode.' },
    { point: 'Admins must register phishing-resistant methods before their policy is switched on.' },
    { point: 'Find legacy authentication users before blocking it.' },
    { point: 'Turn security defaults off only as you turn these policies on; never leave a gap.' },
  ],
  guideType: 'baseline',
  category: 'identity',
  vendors: ['microsoft'],
  product: 'Microsoft Entra ID',
  difficulty: 'advanced',
  timeMinutes: 120,
  costNote: 'Included in Entra ID P1 (P2 for risk policies); no running cost',
  worksWith: 'Microsoft Entra admin center (December 2026)',
  licences: 'Microsoft Entra ID P1 (included in Microsoft 365 Business Premium and E3) for Conditional Access. Microsoft Entra ID P2 (E5) for the sign-in and user risk policies. Microsoft Intune for the compliant-device policy.',
  roles: [{ role: 'Conditional Access Administrator' }, { role: 'Reports Reader (reviewing report-only results)' }, { role: 'Security Reader (policy impact)' }],
  prerequisites: [
    { item: 'Two emergency access accounts in a group (default name EmergencyAccess). Follow the break-glass guide first.' },
    { item: 'Every admin has registered a phishing-resistant method (passkey/FIDO2, Windows Hello for Business or certificate-based authentication).' },
    { item: 'Users have registered for MFA, or security defaults have been on long enough for them to do so.' },
    { item: 'Microsoft Graph PowerShell, if you use the PowerShell tabs. Run them in one session, starting with step 2.' },
  ],
  blastRadius: 'While in report-only mode, nothing changes for users: results are only logged. Once switched On, every sign-in by every user (except the excluded group) is evaluated, and legacy authentication clients stop working.',
  productionWarning: 'Switching a policy from Report-only to On affects every targeted user at their next sign-in or token refresh. Do it in working hours with the service desk briefed, one policy at a time.',
  lockout: {
    beforeYouStart: 'Confirm both emergency access accounts sign in today and are in {{groupName}}. Keep one admin session open in another browser for the whole change. Create everything in Report-only; never create a policy directly as On.',
    undo: 'Sign in with an emergency access account (it’s excluded from every policy). Open Entra ID → Conditional Access → Policies, select the policy you last switched on, set Enable policy to Report-only (or Off) and Save. Check the sign-in log entry for the blocked account to see which policy and condition caused it before switching it back on.',
  },
  sceneSlug: 'guide-conditional-access-baseline',
  variables: [
    { key: 'groupName', label: 'Emergency access group', default: 'EmergencyAccess', pattern: '^[A-Za-z0-9 _-]{3,64}$' },
    { key: 'prefix', label: 'Policy name prefix', default: 'CA', pattern: '^[A-Za-z0-9-]{1,10}$', help: 'Policies are named <prefix>001, <prefix>002…' },
  ],
  steps: [
    {
      key: 'check-prerequisites',
      title: 'Check licences, emergency access and security defaults',
      diagramFocus: ['ca'],
      why: 'Conditional Access needs Entra ID P1, and it replaces security defaults rather than adding to them. Knowing where you start decides the order you switch things on.',
      portal: {
        breadcrumb: [{ item: 'Entra admin center' }, { item: 'Entra ID' }, { item: 'Overview' }, { item: 'Properties' }, { item: 'Manage security defaults' }],
        settings: [
          { setting: 'Licence', value: 'Entra ID P1 or P2 shown on Overview', note: 'P2 for steps 6 and 7' },
          { setting: 'Security defaults', value: 'Note whether Enabled', note: 'Leave it as it is until step 10' },
        ],
      },
      verify: { expected: 'You know your licence level, that {{groupName}} contains both emergency accounts, and whether security defaults are on.' },
      rollback: 'Nothing to undo: this step only reads.',
      sources: [S.overview, S.defaults, S.ea],
    },
    {
      key: 'find-legacy-auth',
      title: 'Find who still uses legacy authentication',
      diagramFocus: ['legacy'],
      why: 'Blocking legacy authentication will stop anything still using it: old mail apps, scanners that send mail, scripts. Find and fix them first.',
      portal: {
        breadcrumb: [{ item: 'Entra admin center' }, { item: 'Entra ID' }, { item: 'Monitoring & health' }, { item: 'Sign-in logs' }, { item: 'Add filters' }, { item: 'Client App' }],
        settings: [{ setting: 'Client App', value: 'Select the legacy authentication protocols', note: 'Check the User sign-ins (non-interactive) tab as well' }],
      },
      powershell: setup,
      watchOut: 'The PowerShell tab here sets up the session the later PowerShell tabs use (group ID, authentication strengths and admin role IDs). Run it first, in the same window.',
      verify: { expected: 'A list of accounts and apps using legacy protocols, each with an owner and a plan to move to modern authentication (or a documented exclusion).' },
      rollback: 'Nothing to undo: this step only reads.',
      sources: [S.legacy, S.newPolicy],
    },
    {
      key: 'ca001-admins-phishing-resistant',
      title: '{{prefix}}001: phishing-resistant MFA for admin roles',
      diagramFocus: ['admins', 'ca'],
      why: 'Admin accounts are attackers’ first target, and ordinary MFA can be phished by adversary-in-the-middle kits. Phishing-resistant methods can’t be relayed.',
      portal: {
        breadcrumb: [{ item: 'Entra admin center' }, { item: 'Entra ID' }, { item: 'Conditional Access' }, { item: 'Policies' }, { item: 'New policy' }],
        settings: [
          { setting: 'Name', value: '{{prefix}}001 - Admins - Phishing-resistant MFA' },
          { setting: 'Users → Include', value: 'Directory roles: the 14 roles listed in Microsoft’s template', note: 'Global Administrator, Security Administrator, Exchange Administrator…' },
          { setting: 'Users → Exclude', value: '{{groupName}}' },
          { setting: 'Target resources', value: 'All resources (formerly All cloud apps)' },
          { setting: 'Grant', value: 'Require authentication strength: Phishing-resistant MFA' },
          { setting: 'Enable policy', value: 'Report-only' },
        ],
      },
      powershell: "# Same session as step 2\nNew-MgIdentityConditionalAccessPolicy -BodyParameter @{\n  displayName   = '{{prefix}}001 - Admins - Phishing-resistant MFA'\n  state         = 'enabledForReportingButNotEnforced'\n  conditions    = @{\n    users        = @{ includeRoles = $adminRoles; excludeGroups = @($eaGroup) }\n    applications = @{ includeApplications = @('All') }\n    clientAppTypes = @('all')\n  }\n  grantControls = @{ operator = 'OR'; authenticationStrength = @{ id = $strength['Phishing-resistant MFA'] } }\n}",
      watchOut: 'Admins who haven’t registered a phishing-resistant method will be locked out when this is switched On. Use a Temporary Access Pass to get them registered first. Conditional Access isn’t enforced for custom roles or roles scoped to administrative units.',
      verify: { shell: 'powershell', code: "Get-MgIdentityConditionalAccessPolicy -Filter \"startswith(displayName,'{{prefix}}001')\" | Select-Object DisplayName, State", expected: 'State enabledForReportingButNotEnforced (Report-only).' },
      rollback: 'Delete the policy, or set it to Off: Conditional Access → Policies → {{prefix}}001 → Enable policy: Off.',
      sources: [S.admins, S.strengths, S.newPolicy, S.tap],
    },
    {
      key: 'ca002-all-users-mfa',
      title: '{{prefix}}002: MFA for all users',
      diagramFocus: ['users', 'ca'],
      why: 'MFA blocks the vast majority of password attacks. This is the policy that replaces the MFA part of security defaults.',
      portal: {
        breadcrumb: [{ item: 'Entra admin center' }, { item: 'Entra ID' }, { item: 'Conditional Access' }, { item: 'Policies' }, { item: 'New policy' }],
        settings: [
          { setting: 'Name', value: '{{prefix}}002 - All users - MFA' },
          { setting: 'Users → Include', value: 'All users' },
          { setting: 'Users → Exclude', value: '{{groupName}}; Directory roles: Directory Synchronization Accounts (if you use Entra Connect or Cloud Sync)' },
          { setting: 'Target resources', value: 'All resources' },
          { setting: 'Grant', value: 'Require authentication strength: Multifactor authentication' },
          { setting: 'Enable policy', value: 'Report-only' },
        ],
      },
      powershell: "# Same session as step 2\nNew-MgIdentityConditionalAccessPolicy -BodyParameter @{\n  displayName   = '{{prefix}}002 - All users - MFA'\n  state         = 'enabledForReportingButNotEnforced'\n  conditions    = @{\n    users        = @{ includeUsers = @('All'); excludeGroups = @($eaGroup) }\n    applications = @{ includeApplications = @('All') }\n    clientAppTypes = @('all')\n  }\n  grantControls = @{ operator = 'OR'; authenticationStrength = @{ id = $strength['Multifactor authentication'] } }\n}",
      watchOut: 'If you use external authentication methods, authentication strengths don’t work with them yet: use the “Require multifactor authentication” grant instead. Service principals aren’t covered by user policies; replace service accounts in scripts with managed identities where you can.',
      verify: { shell: 'powershell', code: "Get-MgIdentityConditionalAccessPolicy -Filter \"startswith(displayName,'{{prefix}}002')\" | Select-Object DisplayName, State", expected: 'State enabledForReportingButNotEnforced.' },
      rollback: 'Set Enable policy to Off, or delete the policy.',
      sources: [S.allUsers, S.strengths, S.newPolicy],
    },
    {
      key: 'ca003-block-legacy',
      title: '{{prefix}}003: block legacy authentication',
      diagramFocus: ['legacy', 'ca'],
      why: 'Legacy protocols can’t do MFA, so every MFA policy above can be bypassed through them. Blocking them closes the gap.',
      portal: {
        breadcrumb: [{ item: 'Entra admin center' }, { item: 'Entra ID' }, { item: 'Conditional Access' }, { item: 'Policies' }, { item: 'New policy' }],
        settings: [
          { setting: 'Name', value: '{{prefix}}003 - All users - Block legacy authentication' },
          { setting: 'Users → Include / Exclude', value: 'All users / {{groupName}} and any account you must leave on legacy auth for now' },
          { setting: 'Target resources', value: 'All resources' },
          { setting: 'Conditions → Client apps', value: 'Configure: Yes; only Exchange ActiveSync clients and Other clients' },
          { setting: 'Grant', value: 'Block access' },
          { setting: 'Enable policy', value: 'Report-only' },
        ],
      },
      powershell: "# Same session as step 2\nNew-MgIdentityConditionalAccessPolicy -BodyParameter @{\n  displayName   = '{{prefix}}003 - All users - Block legacy authentication'\n  state         = 'enabledForReportingButNotEnforced'\n  conditions    = @{\n    users        = @{ includeUsers = @('All'); excludeGroups = @($eaGroup) }\n    applications = @{ includeApplications = @('All') }\n    clientAppTypes = @('exchangeActiveSync', 'other')\n  }\n  grantControls = @{ operator = 'OR'; builtInControls = @('block') }\n}",
      verify: { shell: 'powershell', code: "Get-MgIdentityConditionalAccessPolicy -Filter \"startswith(displayName,'{{prefix}}003')\" | Select-Object DisplayName, State", expected: 'State enabledForReportingButNotEnforced, and its sign-in log results show Report-only: Failure only for the legacy clients you found in step 2.' },
      rollback: 'Set Enable policy to Off, or exclude the affected account while you move it to modern authentication.',
      sources: [S.legacy, S.grant, S.newPolicy],
    },
    {
      key: 'ca004-sign-in-risk',
      title: '{{prefix}}004: MFA for medium and high sign-in risk (P2)',
      diagramFocus: ['risk', 'ca'],
      why: 'Identity Protection scores each sign-in for signs of compromise, such as anonymous IP addresses or impossible travel. Requiring fresh MFA for risky sign-ins stops a stolen password being enough.',
      portal: {
        breadcrumb: [{ item: 'Entra admin center' }, { item: 'Entra ID' }, { item: 'Conditional Access' }, { item: 'Policies' }, { item: 'New policy' }],
        settings: [
          { setting: 'Name', value: '{{prefix}}004 - All users - Sign-in risk MFA' },
          { setting: 'Users → Include / Exclude', value: 'All users / {{groupName}}' },
          { setting: 'Target resources', value: 'All resources' },
          { setting: 'Conditions → Sign-in risk', value: 'High and Medium' },
          { setting: 'Grant', value: 'Require authentication strength: Multifactor authentication' },
          { setting: 'Session → Sign-in frequency', value: 'Every time' },
          { setting: 'Enable policy', value: 'Report-only' },
        ],
      },
      watchOut: 'Users who haven’t registered MFA are blocked on a risky sign-in (error AADSTS53004), because the policy stops registration during a risky session. Skip this step if you don’t have Entra ID P2.',
      verify: { expected: 'The policy shows in the list as Report-only, and sign-ins with risk show a Report-only result for it.' },
      rollback: 'Set Enable policy to Off, or delete the policy.',
      sources: [S.signInRisk, S.overview],
    },
    {
      key: 'ca005-user-risk',
      title: '{{prefix}}005: risk remediation for high-risk users (P2)',
      diagramFocus: ['risk', 'ca'],
      why: 'User risk means the account itself looks compromised, for example leaked credentials. Requiring remediation makes the user prove who they are and clears the risk.',
      portal: {
        breadcrumb: [{ item: 'Entra admin center' }, { item: 'Entra ID' }, { item: 'Conditional Access' }, { item: 'Policies' }, { item: 'New policy' }],
        settings: [
          { setting: 'Name', value: '{{prefix}}005 - All users - User risk remediation' },
          { setting: 'Users → Include / Exclude', value: 'All users / {{groupName}} and approved service accounts' },
          { setting: 'Target resources', value: 'All resources' },
          { setting: 'Conditions → User risk', value: 'High' },
          { setting: 'Grant', value: 'Require risk remediation', note: 'Authentication strength is selected automatically' },
          { setting: 'Session → Sign-in frequency', value: 'Every time (set automatically)' },
          { setting: 'Enable policy', value: 'Report-only' },
        ],
      },
      watchOut: 'Report-only mode doesn’t trigger remediation, so test the real user journey with pilot users before switching it On. Skip this step without Entra ID P2.',
      verify: { expected: 'The policy is listed as Report-only. A pilot user flagged as high risk is asked to remediate once the policy is On for the pilot group.' },
      rollback: 'Set Enable policy to Off, or delete the policy.',
      sources: [S.userRisk, S.overview],
    },
    {
      key: 'ca006-admin-devices',
      title: '{{prefix}}006: compliant or hybrid joined device for admins',
      diagramFocus: ['admins', 'device'],
      why: 'Even with strong MFA, an admin session on an unmanaged, infected laptop is a risk. Requiring a compliant or Microsoft Entra hybrid joined device keeps admin work on devices you manage.',
      portal: {
        breadcrumb: [{ item: 'Entra admin center' }, { item: 'Entra ID' }, { item: 'Conditional Access' }, { item: 'Policies' }, { item: 'New policy' }],
        settings: [
          { setting: 'Name', value: '{{prefix}}006 - Admins - Compliant or hybrid joined device' },
          { setting: 'Users → Include / Exclude', value: 'The same admin roles as {{prefix}}001 / {{groupName}}' },
          { setting: 'Target resources', value: 'All resources' },
          { setting: 'Grant', value: 'Require device to be marked as compliant, Require Microsoft Entra hybrid joined device; Require one of the selected controls' },
          { setting: 'Enable policy', value: 'Report-only' },
        ],
      },
      powershell: "# Same session as step 2\nNew-MgIdentityConditionalAccessPolicy -BodyParameter @{\n  displayName   = '{{prefix}}006 - Admins - Compliant or hybrid joined device'\n  state         = 'enabledForReportingButNotEnforced'\n  conditions    = @{\n    users        = @{ includeRoles = $adminRoles; excludeGroups = @($eaGroup) }\n    applications = @{ includeApplications = @('All') }\n    clientAppTypes = @('all')\n  }\n  grantControls = @{ operator = 'OR'; builtInControls = @('compliantDevice', 'domainJoinedDevice') }\n}",
      watchOut: 'Needs Intune compliance policies and at least one compliant device per admin first. Report-only policies that check compliance can prompt macOS, iOS and Android users to pick a device certificate; exclude those platforms while in report-only if that happens.',
      verify: { shell: 'powershell', code: "Get-MgIdentityConditionalAccessPolicy -Filter \"startswith(displayName,'{{prefix}}006')\" | Select-Object DisplayName, State", expected: 'State enabledForReportingButNotEnforced.' },
      rollback: 'Set Enable policy to Off, or delete the policy.',
      sources: [S.device, S.grant, S.reportOnly],
    },
    {
      key: 'review-report-only',
      title: 'Review a week or two of report-only results',
      diagramFocus: ['ca'],
      why: 'Report-only shows exactly who each policy would have blocked or challenged, without blocking anyone. This is where you find the service account, the scanner or the admin without a security key.',
      portal: {
        breadcrumb: [{ item: 'Entra admin center' }, { item: 'Entra ID' }, { item: 'Monitoring & health' }, { item: 'Sign-in logs' }, { item: 'a sign-in' }, { item: 'Report-only' }],
        settings: [
          { setting: 'Look for', value: 'Report-only: Failure and Report-only: User action required' },
          { setting: 'Also', value: 'Each policy’s Policy impact view (Security Reader or above)' },
        ],
      },
      verify: { expected: 'For each policy you can explain every Report-only: Failure: it’s either expected (legacy client to be retired) or fixed (admin registered a key, account excluded with a documented reason).' },
      rollback: 'Nothing to undo: this step only reads.',
      sources: [S.reportOnly],
    },
    {
      key: 'switch-on',
      title: 'Switch policies on one at a time, admins first',
      diagramFocus: ['ca', 'apps'],
      why: 'Switching on one policy at a time means any problem has one cause you can undo in seconds. Admins first gives the most protection soonest and the people affected can fix their own issues.',
      portal: {
        breadcrumb: [{ item: 'Entra admin center' }, { item: 'Entra ID' }, { item: 'Conditional Access' }, { item: 'Policies' }, { item: 'the policy' }, { item: 'Enable policy' }],
        settings: [
          { setting: 'Order', value: '{{prefix}}001, then 003, then 002, then 004–006', note: 'Wait a day between each and check the sign-in logs' },
          { setting: 'If security defaults are on', value: 'Disable security defaults, then immediately switch {{prefix}}002 and {{prefix}}003 On', note: 'Never leave the tenant with neither' },
        ],
      },
      powershell: "# Switch one policy on (repeat per policy, a day apart)\n$p = Get-MgIdentityConditionalAccessPolicy -Filter \"startswith(displayName,'{{prefix}}001')\"\nUpdate-MgIdentityConditionalAccessPolicy -ConditionalAccessPolicyId $p.Id -State 'enabled'",
      verify: { shell: 'powershell', code: "Get-MgIdentityConditionalAccessPolicy | Where-Object DisplayName -like '{{prefix}}0*' | Select-Object DisplayName, State", expected: 'Each policy you have switched shows enabled; the rest still show enabledForReportingButNotEnforced.' },
      rollback: 'Set the last policy you switched back to Report-only (Update-MgIdentityConditionalAccessPolicy … -State enabledForReportingButNotEnforced). Sign in with an emergency account if you can’t sign in normally.',
      sources: [S.reportOnly, S.defaults, S.updatePolicy],
    },
  ],
  finalChecks: 'Sign in as an ordinary user: you are asked for MFA. Sign in as an admin: only your passkey or other phishing-resistant method is accepted. Try IMAP or SMTP AUTH from a test mail client: it is blocked. Sign in with an emergency access account: it works, and its sign-in shows every policy as Not applied.',
  goodLooksLike: [
    { item: 'Six policies named {{prefix}}001–006 (or four without P2), all excluding {{groupName}}' },
    { item: 'Admins use phishing-resistant MFA; everyone else uses MFA' },
    { item: 'Legacy authentication blocked, with no unexplained exclusions' },
    { item: 'Risk policies on (with P2), tested with pilot users' },
    { item: 'Security defaults off only because these policies are on' },
    { item: 'Every exclusion documented with a reason and a review date' },
  ],
  related: { tools: ['conditional-access-planner', 'entra-role-finder', 'intune-compliance-baseline'], walkthroughs: ['conditional-access-evaluation', 'mfa-number-matching', 'intune-compliance-conditional-access', 'aitm-phishing-token-theft', 'passkeys-webauthn'], articles: ['conditional-access-planning-automation', 'intune-compliance-policies-guide', 'least-privilege-entra-admin-roles'], cheatSheets: ['conditional-access-building-blocks', 'graph-powershell-m365'], guides: ['entra-break-glass-accounts', 'entra-id-tenant-security-baseline'] },
  nextSteps: [
    { label: 'Conditional Access Policy Planner (build and export policies as code)', href: '/apps/conditional-access-planner' },
    { label: 'Break-glass (emergency access) accounts', href: '/guides/entra-break-glass-accounts' },
    { label: 'Microsoft Entra ID tenant security baseline', href: '/guides/entra-id-tenant-security-baseline' },
  ],
  faqs: [
    { question: 'What licence do I need for Conditional Access?', answer: 'Microsoft Entra ID P1, which is included in Microsoft 365 Business Premium and E3. Sign-in and user risk policies need Entra ID P2.' },
    { question: 'Can I use Conditional Access and security defaults together?', answer: 'No. When Conditional Access policies replace security defaults, security defaults must be turned off, so switch your MFA and legacy-authentication policies on at the same moment.' },
    { question: 'Why start in report-only mode?', answer: 'Report-only evaluates and logs every sign-in against the policy without blocking anyone, so you can see who would be affected before it can lock anyone out.' },
    { question: 'Should break-glass accounts be excluded from every policy?', answer: 'Yes, from every policy that could block or restrict them. Exclude a single group that holds both emergency accounts.' },
    { question: 'Do Conditional Access policies apply to service principals?', answer: 'No. Policies scoped to users don’t block service principals; use Conditional Access for workload identities, and replace service accounts in scripts with managed identities where you can.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 90,
  reviewNotes: 'Audit 11 Dec 2026 (build chat 2, focus plan C.2.4), admin only: checked all 31 steps against Learn (CA templates for admin phishing-resistant MFA, all-users MFA strength, block legacy auth, sign-in and user risk; emergency access; Graph cmdlet references). The 14 admin roles, labels (All resources, Require authentication strength, Require risk remediation with automatic strength and Every time), legacy-auth client apps, report-only flow and Graph bodies all match. No changes needed. Written 10 Dec 2026 from Microsoft Learn CA pages (overview 2026-04-27; report-only 2026-06-01; policy-admin-phish-resistant-mfa, policy-all-users-mfa-strength, policy-block-legacy-authentication, policy-risk-based-sign-in, policy-alt-admin-device-compliand-hybrid all 2026-03-24; policy-risk-based-user 2026-10-06; concept-authentication-strengths 2025-03-04). Risk policies are portal-only because the Graph value for “Require risk remediation” isn’t documented on the pages checked. Authentication strength IDs and admin role template IDs are looked up by name at run time rather than hard-coded. Aligned with Project doc conditional-access-automation.md.',
}
