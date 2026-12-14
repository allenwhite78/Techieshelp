/**
 * SSO wave (content plan order 7, G5), guide 6: Okta admin security baseline (Identity Engine): phishing-resistant MFA
 * for the Admin Console, protected actions, IP binding and fewer super admins. Changes how admins sign in, so a lock-out
 * draft. Written after re-audit round 5: every label below was matched to a fetched Okta page (npm run guides:labels).
 * Sources checked 14 Dec 2026:
 * - Okta Help (OIE), Enable MFA for the Admin Console: enable at least two authenticators, at least one phishing-resistant
 *   (Okta FastPass or Passkey (FIDO2 WebAuthn)); Security > Authentication Policies > App sign-in > Okta Admin Console
 *   policy > Admin App Policy rule (Edit): "User must authenticate with" any 2 factor types, "Possession factor
 *   constraints are" phishing-resistant (recommended), "Prompt for authentication" every time (recommended); repeat for the
 *   Catch-all rule; before enforcing, all admins enrolled in at least two authenticators.
 * - Okta Help (OIE), Add the Passkey (FIDO2 WebAuthn) authenticator: Security > Authenticators > Setup tab > Passkey
 *   (FIDO2 WebAuthn) > Add; enable Create passkeys; Add. Customize the end-user experience: users enrol in the End-User
 *   Dashboard at Account settings > Security Methods > Set up another Security Key or Biometric Authenticator.
 * - Okta Help (OIE), Phishing-resistant authentication: Passkey (FIDO2 WebAuthn) and Okta FastPass are phishing-resistant;
 *   configure authenticator enrollment policies for them.
 * - Okta Help (OIE), Protected actions in the Admin Console: Applications > Applications > Okta Admin Console >
 *   Protected actions tab > Edit; "Authentication required every"; "Select protected actions"; Save configuration;
 *   Settings > Account > Admin email notifications > "Admin performs a protected action"; federated admins need separate
 *   credentials in the org; allow pop-ups for the org URLs.
 * - Okta Help, General Security and release notes: Security > General > Organization Security > IP binding for Admin
 *   Console, on by default, signs the admin out if the IP changes, with a System Log event; Okta recommends keeping it on.
 * - Okta Help, HealthInsight: Limit the number of super admins (Security > Administrators, Super filter, Edit, assign
 *   another role, Update Administrator; Classic Engine publication). Super administrators: every org must have at least
 *   one individually assigned super admin. Custom admin roles reduce the need for super and org admin roles.
 * - Okta Support, Best practices for securing Okta admin accounts: minimise admins and super admins, custom admin roles,
 *   phishing-resistant MFA, review admin console sign-ins with the System Log filter
 *   eventType eq "user.session.access_admin_app".
 * Not run here (no Okta org).
 */
import type { GuideSeed } from '.'

const OH = 'https://help.okta.com/oie/en-us/content/topics'
const S = {
  mfaAdmins: { title: 'Enable MFA for the Admin Console (Okta Help)', url: `${OH}/security/mfa/mfa-enable-admins.htm` },
  passkey: { title: 'Add the Passkey (FIDO2 WebAuthn) authenticator (Okta Help)', url: `${OH}/identity-engine/authenticators/add-passkeys.htm` },
  passkeyUser: { title: 'Customize the Passkey (FIDO2 WebAuthn) end-user experience (Okta Help)', url: `${OH}/identity-engine/authenticators/passkeys-end-user-experience.htm` },
  phishing: { title: 'Phishing-resistant authentication (Okta Help)', url: 'https://help.okta.com/OIE/en-us/content/topics/identity-engine/authenticators/phishing-resistant-auth.htm' },
  protected: { title: 'Protected actions in the Admin Console (Okta Help)', url: `${OH}/security/admin-console-protected-actions.htm` },
  general: { title: 'General Security (Okta Help)', url: 'https://help.okta.com/en-us/content/topics/security/security_general.htm' },
  limitAdmins: { title: 'Limit the number of super admins (Okta HealthInsight)', url: 'https://help.okta.com/en-us/Content/Topics/Security/healthinsight/limit-admins.htm' },
  superAdmin: { title: 'Super administrators (Okta Help)', url: 'https://help.okta.com/en-us/content/topics/security/administrators-super-admin.htm' },
  customRoles: { title: 'Custom admin roles (Okta Help)', url: `${OH}/security/custom-admin-role/custom-admin-roles.htm` },
  secAdmin: { title: 'Monitoring for abuse of administrative privileges (Okta Security)', url: 'https://sec.okta.com/leastprivilege/' },
  bestPractice: { title: 'Best practices for securing Okta Workforce Identity Cloud admin accounts (Okta Support)', url: 'https://support.okta.com/help/s/article/best-practices-for-securing-okta-workforce-identity-cloud-admin-accounts?language=en_US' },
}

export const oktaAdminSecurityBaseline: GuideSeed = {
  slug: 'okta-admin-security-baseline',
  title: 'Okta admin security baseline: phishing-resistant MFA and fewer super admins',
  summary: 'Lock down who can run your Okta org. Turn on passkeys, make the Admin Console demand a phishing-resistant factor every time, prompt again for protected actions such as role changes and policy edits, keep IP binding on, and cut super admins down to the few who need them.',
  outcome: 'By the end every sign-in to the Okta Admin Console needs a phishing-resistant factor, critical admin actions ask for authentication again, admin sessions end if their IP address changes, and only a small, named group holds the super admin role.',
  inShort: 'Add the Passkey (FIDO2 WebAuthn) authenticator and have every admin enrol a passkey or Okta FastPass. In Security → Authentication Policies → App sign-in → Okta Admin Console, set the Admin App Policy rule and the Catch-all rule to two factor types with a phishing-resistant possession factor, prompting every time. In the Okta Admin Console app’s Protected actions tab, choose an interval and the actions to protect. Leave IP binding for Admin Console on, then move every super admin who doesn’t need it to a narrower or custom role.',
  keyPoints: [
    { point: 'Okta recommends at least one phishing-resistant authenticator for admins: Okta FastPass or Passkey (FIDO2 WebAuthn).' },
    { point: 'Check every admin has enrolled at least two authenticators, including a phishing-resistant one, before tightening the Admin Console policy.' },
    { point: 'Protected actions prompt admins to authenticate again for critical changes such as assigning the super admin role, editing sign-in policies and creating API tokens.' },
    { point: 'IP binding for Admin Console signs an admin out if their IP address changes during a session; it’s on by default and Okta recommends keeping it on.' },
    { point: 'Every org needs at least one individually assigned super admin; everyone else should get the narrowest standard or custom admin role that does the job.' },
  ],
  guideType: 'baseline',
  category: 'identity',
  vendors: ['okta'],
  product: 'Okta Workforce Identity (Identity Engine)',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'No extra licence for these settings; security keys cost extra if you buy them',
  freeToTry: false,
  worksWith: 'Okta Identity Engine orgs (December 2026); Classic Engine has similar settings under different menus',
  licences: 'Okta Workforce Identity. FIDO2 security keys or devices that support passkeys for each admin.',
  roles: [{ role: 'Okta super admin' }],
  prerequisites: [
    { item: 'A list of everyone with an Okta admin role, and which tasks each one does.' },
    { item: 'A passkey-capable device or FIDO2 security key, or Okta Verify with FastPass, for every admin.' },
    { item: 'A second super admin ({{backupAdmin}}) who enrols in the same factors and can sign in if your own account has a problem.' },
  ],
  blastRadius: 'Changes how every admin signs in to the Okta Admin Console and adds prompts for critical admin actions. End users’ app sign-ins are not changed by these steps.',
  productionWarning: 'Tightening the Admin Console policy before admins have enrolled a phishing-resistant factor stops them reaching the console. Enrol first, check enrolment, then change the policy.',
  lockout: {
    beforeYouStart: 'Make sure you and {{backupAdmin}} have each enrolled at least two authenticators, including a passkey or Okta FastPass, and can sign in to the Admin Console with them. Okta says to confirm admin enrolment before enforcing MFA for the Admin Console.',
    undo: 'Sign in with an admin who still meets the policy and edit the Admin App Policy rule in Security → Authentication Policies → App sign-in → Okta Admin Console, setting Possession factor constraints back to what they were.',
  },
  sceneSlug: 'guide-okta-admin-baseline',
  variables: [
    { key: 'orgUrl', label: 'Okta org address', default: 'contoso-example.okta.com', pattern: '^[a-z0-9.-]+\\.(okta|oktapreview)\\.com$' },
    { key: 'backupAdmin', label: 'Second super admin', default: 'b.simon@contoso.example', pattern: '^[^\\s@]+@[^\\s@]+$' },
  ],
  steps: [
    {
      key: 'passkeys',
      title: 'Add the passkey authenticator',
      diagramFocus: ['okta'],
      why: 'Passkey (FIDO2 WebAuthn) and Okta FastPass are Okta’s phishing-resistant authenticators: the sign-in is bound to the real site, so a fake page can’t replay it. The Admin Console policy can only demand one once it’s available in the org.',
      portal: {
        breadcrumb: [{ item: 'Admin Console' }, { item: 'Security' }, { item: 'Authenticators' }, { item: 'Setup tab' }],
        settings: [
          { setting: 'Passkey (FIDO2 WebAuthn)', value: 'Add' },
          { setting: 'Create passkeys', value: 'Enabled' },
          { setting: 'Enrollment policies', value: 'Make Passkey (FIDO2 WebAuthn) or Okta FastPass available to admins' },
        ],
      },
      watchOut: 'If you already use Okta Verify, Okta FastPass is the other phishing-resistant option; enabling both gives admins a fallback.',
      verify: { expected: 'Passkey (FIDO2 WebAuthn) listed as active on the Setup tab.' },
      rollback: 'Leave it in place: it’s only used where enrolment and sign-in policies ask for it.',
      sources: [S.passkey, S.phishing],
    },
    {
      key: 'enrol',
      title: 'Have every admin enrol a phishing-resistant factor',
      diagramFocus: ['admins'],
      why: 'The policy change in the next step only lets admins in if they have what it asks for. Okta says to make sure all admins are enrolled in at least two authenticators before enforcing MFA for the Admin Console.',
      portal: {
        breadcrumb: [{ item: 'Okta End-User Dashboard' }, { item: 'Account settings' }, { item: 'Security Methods' }],
        settings: [
          { setting: 'Set up another', value: 'Security Key or Biometric Authenticator (or Okta Verify with FastPass)' },
          { setting: 'Who', value: 'Every admin, starting with you and {{backupAdmin}}' },
        ],
      },
      watchOut: 'Admins who sign in through an external identity provider also need separate credentials in this org for protected actions (step 4).',
      verify: { expected: 'Each admin’s Security Methods list shows a passkey, security key or Okta Verify, plus a second authenticator.' },
      rollback: 'Nothing to undo.',
      sources: [S.passkeyUser, S.mfaAdmins, S.protected],
    },
    {
      key: 'policy',
      title: 'Require a phishing-resistant factor for the Admin Console',
      diagramFocus: ['admins', 'console'],
      why: 'The Okta Admin Console has its own app sign-in policy. Okta recommends two factor types with a phishing-resistant possession factor, and prompting every time the admin signs in.',
      portal: {
        breadcrumb: [{ item: 'Admin Console' }, { item: 'Security' }, { item: 'Authentication Policies' }, { item: 'App sign-in' }, { item: 'Okta Admin Console' }, { item: 'Admin App Policy rule (Edit)' }],
        settings: [
          { setting: 'User must authenticate with', value: 'Any 2 factor types' },
          { setting: 'Possession factor constraints are', value: 'Phishing resistant ticked' },
          { setting: 'Prompt for authentication', value: 'Every time (Okta’s recommendation)' },
          { setting: 'Catch-all rule', value: 'Edit it the same way' },
        ],
      },
      watchOut: 'Change the policy in one browser while you stay signed in to the Admin Console in another, then test sign-in in a private window before closing your session.',
      verify: { expected: 'A fresh sign-in to the Admin Console in a private window asks for your passkey or FastPass and won’t accept a factor that isn’t phishing-resistant.' },
      rollback: 'Edit the rules again and set Possession factor constraints back to their previous value.',
      sources: [S.mfaAdmins, S.secAdmin, S.bestPractice],
    },
    {
      key: 'protected',
      title: 'Turn on protected actions',
      diagramFocus: ['console'],
      why: 'A stolen admin session is still dangerous. Protected actions make the admin authenticate again before critical changes such as assigning the super admin role, resetting a super admin’s authenticators, editing sign-in policies or creating an API token.',
      portal: {
        breadcrumb: [{ item: 'Admin Console' }, { item: 'Applications' }, { item: 'Applications' }, { item: 'Okta Admin Console' }, { item: 'Protected actions tab' }, { item: 'Edit' }],
        settings: [
          { setting: 'Authentication required every', value: 'A short interval' },
          { setting: 'Select protected actions', value: 'All of them' },
          { setting: 'Settings → Account → Admin email notifications', value: 'Admin performs a protected action' },
        ],
      },
      watchOut: 'Admins need to allow pop-ups for {{orgUrl}} and the matching -admin address, or the prompt can’t appear.',
      verify: { expected: 'Assigning an admin role to a test user prompts you to authenticate before it saves.' },
      rollback: 'Clear the actions on the Protected actions tab and Save configuration.',
      sources: [S.protected],
    },
    {
      key: 'ip-binding',
      title: 'Keep IP binding for the Admin Console on',
      diagramFocus: ['console'],
      why: 'IP binding ties each admin session to the IP address it signed in from. If the address changes, Okta signs the admin out and writes a System Log event, which stops a stolen session cookie working from somewhere else.',
      portal: {
        breadcrumb: [{ item: 'Admin Console' }, { item: 'Security' }, { item: 'General' }, { item: 'Organization Security' }],
        settings: [{ setting: 'IP binding for Admin Console', value: 'Enabled (the default)' }],
      },
      watchOut: 'Admins on networks whose public IP changes often will be signed out more; that’s the trade-off Okta’s default accepts.',
      verify: { expected: 'IP binding for Admin Console shows as enabled.' },
      rollback: 'Nothing to undo if it was already on.',
      sources: [S.general],
    },
    {
      key: 'super-admins',
      title: 'Cut super admins down to the few who need it',
      diagramFocus: ['admins', 'okta'],
      why: 'The super admin role can do everything, including creating other admins. Okta’s HealthInsight rates limiting super admins as critical; give everyone else the narrowest standard or custom admin role that does their job.',
      portal: {
        breadcrumb: [{ item: 'Admin Console' }, { item: 'Security' }, { item: 'Administrators' }],
        settings: [
          { setting: 'Admin Roles filter', value: 'Super' },
          { setting: 'Each super admin who doesn’t need it', value: 'Edit → a narrower role → Update Administrator' },
          { setting: 'Keep', value: 'You and {{backupAdmin}} as individually assigned super admins' },
        ],
      },
      watchOut: 'Every org must have at least one individually assigned super admin, and you can’t revoke the last one. Review admin console sign-ins regularly in the System Log with eventType eq "user.session.access_admin_app".',
      verify: { expected: 'The Super filter lists only the admins you meant to keep.' },
      rollback: 'Assign the super admin role back to the account (a protected action, so you’ll be prompted).',
      sources: [S.limitAdmins, S.superAdmin, S.customRoles, S.bestPractice],
    },
  ],
  finalChecks: 'A fresh Admin Console sign-in needs a phishing-resistant factor, a test role assignment prompts for authentication, IP binding is on, and only the intended admins hold the super admin role.',
  teardown: 'Set the Admin Console rules’ possession constraints back, clear the protected actions, and reassign any roles you removed.',
  goodLooksLike: [
    { item: 'Every admin has a passkey, security key or Okta FastPass enrolled, plus a second authenticator.' },
    { item: 'The Admin App Policy and Catch-all rules for the Okta Admin Console ask for two factor types with a phishing-resistant possession factor, every time.' },
    { item: 'Protected actions are on, with an email to admins whenever one is performed.' },
    { item: 'IP binding for Admin Console is on.' },
    { item: 'Only a small, named group holds the super admin role, including at least one individually assigned account.' },
  ],
  related: {
    tools: ['password-policy-checker', 'password-key-generator', 'jwt-decoder'],
    walkthroughs: ['passkeys-webauthn', 'aitm-phishing-token-theft', 'mfa-number-matching'],
    articles: ['identity-architecture-oidc-saml-zero-trust'],
    cheatSheets: [],
    guides: ['entra-mfa-passkey-rollout', 'entra-break-glass-accounts', 'entra-privileged-identity-management'],
  },
  nextSteps: [
    { label: 'How passkeys work', href: '/walkthroughs/passkeys-webauthn' },
    { label: 'How token theft beats ordinary MFA', href: '/walkthroughs/aitm-phishing-token-theft' },
  ],
  faqs: [
    { question: 'Which Okta authenticators are phishing-resistant?', answer: 'Okta names Passkey (FIDO2 WebAuthn) and Okta FastPass (which comes with Okta Verify).' },
    { question: 'Will tightening the Admin Console policy lock admins out?', answer: 'It can if they haven’t enrolled what the policy asks for. Okta says to confirm every admin has at least two authenticators enrolled first.' },
    { question: 'What are protected actions?', answer: 'Critical Admin Console tasks, such as assigning admin roles, editing sign-in policies and creating API tokens, that ask the admin to authenticate again at an interval you set.' },
    { question: 'Can I remove every super admin?', answer: 'No. Every org must have at least one individually assigned super admin.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 60,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (SSO wave), the first guide written under the label-to-source check: every portal path and setting label was matched to a fetched Okta page before the PR. Lock-out risk (Admin Console sign-in policy), so a draft for Chalks. The super admin review path (Security → Administrators, Super filter) comes from Okta’s HealthInsight page, which is a Classic Engine publication; check the label in an Identity Engine org. “Phishing resistant” as the possession constraint label comes from Okta Security’s admin-privileges article; Okta Help describes it without naming the checkbox. The step 3 watch-out (stay signed in in another browser) is our advice, not Okta’s. Not run here (no Okta org).',
}
