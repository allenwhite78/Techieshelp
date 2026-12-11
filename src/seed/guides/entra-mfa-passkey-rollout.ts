/**
 * G2 (lock-out risk, draft for Chalks): MFA and passkey rollout in Microsoft Entra ID (deploy). Sources checked
 * 11 Dec 2026 against Microsoft Learn: Enable passkeys (FIDO2) (Authentication Policy Administrator; Authentication
 * methods → Policies → Passkey (FIDO2); Enable and Target; Allow self-service set up; passkey profiles with Enforce
 * attestation, passkey types and key restrictions; users register in Security info), Passkeys in Microsoft
 * Authenticator (profile with Device-bound and the Authenticator AAGUIDs; Android 14+ / iOS 17+; removing an allowed
 * AAGUID stops those passkeys working), Temporary Access Pass (bootstrap passwordless registration; policy defaults;
 * value shown once), Registration campaign (Enabled / Microsoft managed; Passkey or Authenticator; snoozes; include
 * and exclude groups), Authentication strengths (built-in MFA, Passwordless MFA and Phishing-resistant MFA; Require
 * authentication strength needs Entra ID P1; can't be combined with Require multifactor authentication), and the
 * emergency access guidance (exclude emergency accounts from Conditional Access).
 */
import type { GuideSeed } from '.'

const AUTH = 'https://learn.microsoft.com/en-us/entra/identity/authentication'
const S = {
  passkey: { title: 'Enable passkeys (FIDO2) for your organisation', url: `${AUTH}/how-to-authentication-passkeys-fido2` },
  authenticator: { title: 'Enable passkeys in Microsoft Authenticator', url: `${AUTH}/how-to-enable-authenticator-passkey` },
  tap: { title: 'Configure a Temporary Access Pass', url: `${AUTH}/howto-authentication-temporary-access-pass` },
  campaign: { title: 'Run a registration campaign', url: `${AUTH}/how-to-mfa-registration-campaign` },
  strengths: { title: 'Conditional Access authentication strength', url: `${AUTH}/concept-authentication-strengths` },
  emergency: { title: 'Manage emergency access admin accounts', url: 'https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/security-emergency-access' },
}

export const entraMfaPasskeyRollout: GuideSeed = {
  slug: 'entra-mfa-passkey-rollout',
  title: 'MFA and passkey rollout in Microsoft Entra ID',
  summary: 'Move people to phishing-resistant sign-in in stages: turn on passkeys (security keys and Microsoft Authenticator) for a pilot group, give them a Temporary Access Pass to register, nudge them with a registration campaign, then require the Phishing-resistant MFA authentication strength in Conditional Access, report-only first, with emergency access accounts excluded throughout.',
  outcome: 'By the end the pilot group signs in with passkeys, and a report-only Conditional Access policy shows exactly who would be blocked before you require phishing-resistant MFA for them.',
  inShort: 'To roll out passkeys in Microsoft Entra ID, go to Entra ID → Authentication methods → Policies → Passkey (FIDO2), enable it for a pilot group and add a profile for Microsoft Authenticator. Issue Temporary Access Passes so people can register without a password, run a registration campaign for passkeys, then create a Conditional Access policy with Require authentication strength → Phishing-resistant MFA in Report-only. Exclude your emergency access accounts and switch the policy on only when the report shows nobody would be stuck.',
  keyPoints: [
    { point: 'Phishing-resistant MFA means passkeys (FIDO2), Windows Hello for Business or certificate-based authentication.' },
    { point: 'Pilot first: enable passkeys for one group and widen later.' },
    { point: 'A Temporary Access Pass lets people register a passkey without a password; its value is only shown once.' },
    { point: 'Require the strength in Conditional Access in Report-only first, with emergency access accounts excluded.' },
    { point: 'Don’t combine Require multifactor authentication and Require authentication strength in one policy.' },
  ],
  guideType: 'deploy',
  category: 'identity',
  vendors: ['microsoft'],
  product: 'Microsoft Entra ID',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'Passkeys are part of Microsoft Entra ID; authentication strengths in Conditional Access need Entra ID P1. Security keys, if used, are bought separately',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Microsoft Entra admin center, Microsoft Authenticator on Android 14+ and iOS 17+, FIDO2 security keys (December 2026)',
  licences: 'Microsoft Entra ID P1 for Conditional Access and authentication strengths.',
  roles: [{ role: 'Authentication Policy Administrator (methods, campaign)' }, { role: 'Authentication Administrator (Temporary Access Passes for users)' }, { role: 'Conditional Access Administrator (the policy)' }],
  prerequisites: [
    { item: 'Two working emergency access accounts in a group such as {{emergencyGroup}}, excluded from Conditional Access.' },
    { item: 'A pilot group ({{pilotGroup}}) of people who have Android 14+ or iOS 17+ phones, or security keys.' },
    { item: 'A way to hand Temporary Access Passes to people in person or by phone, never by email.' },
  ],
  blastRadius: 'The pilot group, until you widen it. Once the Conditional Access policy is On, anyone in scope without a passkey can’t get past sign-in to the targeted resources.',
  productionWarning: 'Switching the Conditional Access policy from Report-only to On blocks everyone in scope who hasn’t registered a phishing-resistant method. Check the report first, and do it in working hours with the service desk briefed.',
  lockout: {
    beforeYouStart: 'Sign in with both emergency access accounts today to prove they work, and check they’re in {{emergencyGroup}}, which every Conditional Access policy excludes. Keep a second admin session open in another browser for the whole change. Create the Conditional Access policy in Report-only; never create it as On.',
    undo: 'Sign in with an emergency access account. Go to Entra ID → Conditional Access → Policies, open {{policyName}}, set Enable policy to Report-only (or Off) and save. If a user is stuck, an Authentication Administrator can issue them a Temporary Access Pass to sign in and register a passkey. If a passkey profile change locked people out, re-add the removed key type or AAGUID in Passkey (FIDO2) → Configure.',
  },
  sceneSlug: 'guide-mfa-passkeys',
  variables: [
    { key: 'pilotGroup', label: 'Pilot group', default: 'Passkey pilot', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
    { key: 'emergencyGroup', label: 'Emergency access group', default: 'EmergencyAccess', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
    { key: 'policyName', label: 'Conditional Access policy name', default: 'CA - Pilot - Require phishing-resistant MFA', pattern: '^[A-Za-z0-9 ._()-]{3,100}$' },
  ],
  steps: [
    {
      key: 'passkeys',
      title: 'Enable passkeys for the pilot group',
      diagramFocus: ['methods'],
      why: 'Passkeys can’t be phished: the browser only uses them on the real Microsoft sign-in page.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra admin center' }, { item: 'Entra ID' }, { item: 'Authentication methods' }, { item: 'Policies' }, { item: 'Passkey (FIDO2)' }],
        settings: [
          { setting: 'Enable and Target', value: 'Enable; Add target → Select targets → {{pilotGroup}}' },
          { setting: 'Allow self-service set up', value: 'Yes', note: 'On the Configure tab; it applies to every passkey profile' },
        ],
      },
      verify: { expected: 'Passkey (FIDO2) shows as enabled for {{pilotGroup}}.' },
      rollback: 'Remove {{pilotGroup}} from the target, or turn Enable off.',
      sources: [S.passkey],
    },
    {
      key: 'authenticator',
      title: 'Allow passkeys in Microsoft Authenticator',
      diagramFocus: ['methods', 'users'],
      why: 'Most people don’t have a security key, but they do have a phone. A profile limited to the Authenticator app’s AAGUIDs allows exactly those passkeys.',
      portal: {
        breadcrumb: [{ item: 'Passkey (FIDO2)' }, { item: 'Configure' }, { item: '+ Add passkey profile' }],
        settings: [
          { setting: 'Passkey profiles', value: 'Opt in from the banner on Passkey (FIDO2) first', note: 'You can’t opt out again afterwards' },
          { setting: 'Profile name', value: 'Authenticator passkeys' },
          { setting: 'Passkey types', value: 'Device-bound' },
          { setting: 'Enforce key restrictions', value: 'Yes; allow Microsoft Authenticator for iOS and Android by AAGUID', note: 'Up to three profiles, including the default one' },
          { setting: 'Enable and target', value: 'Add this profile to {{pilotGroup}}’s target' },
        ],
      },
      watchOut: 'If you later remove an AAGUID you allowed, people who registered with it can no longer sign in with it.',
      verify: { expected: 'The profile is listed and assigned to {{pilotGroup}}.' },
      rollback: 'Remove the profile from the target.',
      sources: [S.authenticator],
    },
    {
      key: 'tap',
      title: 'Give pilot users a Temporary Access Pass to register',
      diagramFocus: ['users', 'methods'],
      why: 'A Temporary Access Pass lets someone sign in and register a passkey without using their password, so the new method starts strong.',
      portal: {
        breadcrumb: [{ item: 'Authentication methods' }, { item: 'Policies' }, { item: 'Temporary Access Pass' }],
        settings: [
          { setting: 'Enable', value: 'For {{pilotGroup}}' },
          { setting: 'One-time use', value: 'Your choice (it applies to every pass in the tenant)' },
          { setting: 'Per user', value: 'Users → the user → Authentication methods → Add authentication method → Temporary Access Pass' },
        ],
      },
      watchOut: 'The pass is shown once. Give it to the person directly (in person or on a call), never by email or chat. The user then registers at Security info (mysignins.microsoft.com/security-info).',
      verify: { expected: 'Pilot users have a passkey listed in their authentication methods.' },
      rollback: 'Delete any unused pass from the user’s authentication methods.',
      sources: [S.tap, S.passkey],
    },
    {
      key: 'campaign',
      title: 'Nudge everyone else with a registration campaign',
      diagramFocus: ['users'],
      why: 'A campaign asks people to set up a passkey after they next complete MFA, so registration doesn’t depend on reading an email.',
      portal: {
        breadcrumb: [{ item: 'Authentication methods' }, { item: 'Registration campaign' }, { item: 'Edit' }],
        settings: [
          { setting: 'State', value: 'Enabled' },
          { setting: 'Authentication method', value: 'Passkey' },
          { setting: 'Include', value: '{{pilotGroup}} (widen later)' },
          { setting: 'Days allowed to snooze', value: 'A few days (0–14)' },
        ],
      },
      verify: { expected: 'Pilot users without a passkey are prompted to set one up after their next MFA sign-in.' },
      rollback: 'Set State back to Microsoft managed or Disabled.',
      sources: [S.campaign],
    },
    {
      key: 'ca',
      title: 'Require phishing-resistant MFA in report-only',
      diagramFocus: ['ca', 'users'],
      why: 'Report-only shows who would be blocked without blocking anyone, so you can chase stragglers first.',
      portal: {
        breadcrumb: [{ item: 'Entra ID' }, { item: 'Conditional Access' }, { item: 'Policies' }, { item: 'New policy' }],
        settings: [
          { setting: 'Name', value: '{{policyName}}' },
          { setting: 'Users: Include', value: '{{pilotGroup}}' },
          { setting: 'Users: Exclude', value: '{{emergencyGroup}}' },
          { setting: 'Target resources', value: 'All resources' },
          { setting: 'Grant', value: 'Require authentication strength → Phishing-resistant MFA' },
          { setting: 'Enable policy', value: 'Report-only' },
        ],
      },
      watchOut: 'Don’t tick Require multifactor authentication as well: you can’t combine it with an authentication strength.',
      verify: { expected: 'Sign-in logs show the policy in Report-only with results “Success” for pilot users who have passkeys, and “Failure” (would block) only for people you can follow up.' },
      rollback: 'Delete the policy or set it to Off.',
      sources: [S.strengths, S.emergency],
    },
    {
      key: 'on',
      title: 'Switch the policy on, then widen in waves',
      diagramFocus: ['ca'],
      why: 'Once the report shows nobody would be stuck, enforcing it protects the pilot group from phishing. Each new wave repeats the same pattern.',
      portal: {
        breadcrumb: [{ item: 'Conditional Access' }, { item: '{{policyName}}' }],
        settings: [
          { setting: 'Enable policy', value: 'On' },
          { setting: 'Next wave', value: 'Add the next group to passkeys, the campaign and a new report-only policy' },
        ],
      },
      verify: { expected: 'Pilot users sign in with passkeys, the service desk has no stuck users, and the emergency accounts still sign in.' },
      rollback: 'Set Enable policy back to Report-only (see “How to undo if you lock yourself out”).',
      sources: [S.strengths],
    },
  ],
  goodLooksLike: [
    { item: 'Passkeys enabled, with an Authenticator profile, rolled out in waves.' },
    { item: 'Temporary Access Passes used for registration, handed over directly.' },
    { item: 'Phishing-resistant MFA required by Conditional Access for every wave that’s ready.' },
    { item: 'Emergency access accounts excluded from every policy, and tested regularly.' },
  ],
  teardown: 'For a pilot you’re abandoning: set the Conditional Access policy to Off, turn off the registration campaign, and remove {{pilotGroup}} from the Passkey (FIDO2) and Temporary Access Pass targets. Registered passkeys stay on users’ accounts until removed.',
  related: {
    tools: ['conditional-access-planner', 'password-policy-checker'],
    walkthroughs: ['passkeys-webauthn', 'mfa-number-matching', 'conditional-access-evaluation'],
    articles: ['least-privilege-entra-admin-roles'],
    cheatSheets: ['conditional-access-building-blocks'],
    guides: ['entra-break-glass-accounts', 'conditional-access-baseline', 'entra-self-service-password-reset'],
  },
  nextSteps: [
    { label: 'Break-glass (emergency access) accounts', href: '/guides/entra-break-glass-accounts' },
    { label: 'Passkeys and WebAuthn (walkthrough)', href: '/walkthroughs/passkeys-webauthn' },
  ],
  faqs: [
    { question: 'What counts as phishing-resistant MFA in Microsoft Entra ID?', answer: 'Passkeys (FIDO2), including security keys and passkeys in Microsoft Authenticator, Windows Hello for Business or platform credentials, and certificate-based authentication.' },
    { question: 'How do users register a passkey without a password?', answer: 'Give them a Temporary Access Pass. They sign in with it and register a passkey in Security info.' },
    { question: 'How do I require passkeys for sign-in?', answer: 'Create a Conditional Access policy with Require authentication strength set to Phishing-resistant MFA, starting in Report-only.' },
    { question: 'Which phones support passkeys in Microsoft Authenticator?', answer: 'Android 14 and later, and iOS 17 and later.' },
    { question: 'What if someone loses their only passkey?', answer: 'An Authentication Administrator issues them a Temporary Access Pass so they can sign in and register a new one.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 90,
  reviewNotes: 'Audit 11 Dec 2026 (build chat 2, focus plan C.2.4), admin only: checked all 12 steps against Learn (passkeys FIDO2, TAP, registration campaign, authentication strengths). Fixed: passkey profiles need a one-way opt-in from the banner; the button is + Add passkey profile; AAGUID limits are set with Enforce key restrictions; Allow self-service set up is on the Configure tab and applies to all profiles. Registration campaign (Passkey, 0–14 snooze days) and the CA strength step match. Draft for Chalks’ review (lock-out risk), written 11 Dec 2026 from Microsoft Learn: passkeys (FIDO2) and passkey profiles, passkeys in Authenticator (AAGUIDs, OS versions), Temporary Access Pass, registration campaign, authentication strengths, and emergency access. The TAP PowerShell isn’t used because it prints the pass.',
}
