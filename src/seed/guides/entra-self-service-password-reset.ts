/**
 * G2: Self-service password reset (deploy). Sources checked 10 Dec 2026 against Microsoft Learn: Tutorial: enable
 * SSPR (ms.date 2025-03-04) and Manage authentication methods / migration to the Authentication methods policy
 * (2026-11-10; legacy method management ended 30 Sep 2025; "Number of methods required to reset" stays on the
 * Password reset page).
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  tutorial: { title: 'Tutorial: Enable Microsoft Entra self-service password reset', url: `${LEARN}/entra/identity/authentication/tutorial-enable-sspr` },
  methods: { title: 'Manage authentication methods for Microsoft Entra ID', url: `${LEARN}/entra/identity/authentication/concept-authentication-methods-manage` },
}

export const entraSelfServicePasswordReset: GuideSeed = {
  slug: 'entra-self-service-password-reset',
  title: 'Self-service password reset (SSPR)',
  summary: 'Let people reset their own Microsoft Entra ID password or unlock their account with two verification methods, so forgotten passwords stop being helpdesk tickets, without weakening security.',
  outcome: 'By the end a pilot group, then everyone, can reset their password at aka.ms/sspr after proving who they are twice, registration is prompted at sign-in, and users and admins are notified of every reset.',
  inShort: 'To set up self-service password reset, make sure the methods you want (such as Microsoft Authenticator) are enabled in the Authentication methods policy, then in Entra ID → Password reset set Self service password reset enabled to Selected with a pilot group, require 2 methods to reset, require registration at sign-in with reconfirmation every 180 days, turn on both notifications, test with a non-admin account at aka.ms/ssprsetup and aka.ms/sspr, and finally switch to All.',
  keyPoints: [
    { point: 'Needs Microsoft Entra ID P1 for the users who reset.' },
    { point: 'Which methods people can use is set in the Authentication methods policy; how many they need is set on the Password reset page.' },
    { point: 'Require two methods, and remind people to reconfirm them regularly.' },
    { point: 'Notify users on every reset, so a reset they didn’t do stands out.' },
    { point: 'Admins already have SSPR with two methods; test with a normal account.' },
  ],
  guideType: 'deploy',
  category: 'identity',
  vendors: ['microsoft'],
  product: 'Microsoft Entra ID',
  difficulty: 'beginner',
  timeMinutes: 40,
  costNote: 'Included in Microsoft Entra ID P1 (part of Microsoft 365 E3, E5 and Business Premium)',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'Microsoft Entra admin center (December 2026)',
  licences: 'Microsoft Entra ID P1 or higher for users who use password reset.',
  roles: [{ role: 'Authentication Policy Administrator' }],
  prerequisites: [
    { item: 'A pilot group, for example {{pilotGroup}}, and a non-administrator test account in it.' },
    { item: 'Your helpdesk’s email address or web page, for the “Contact your administrator” link.' },
    { item: 'If users are synced from on-premises Active Directory, plan password writeback as well (a separate step), or their reset won’t reach AD.' },
  ],
  blastRadius: 'Lets members of the chosen group reset their own password and prompts them to register verification methods at sign-in. Nothing changes for anyone else until you choose All.',
  sceneSlug: 'guide-entra-sspr',
  variables: [
    { key: 'pilotGroup', label: 'Pilot group', default: 'SSPR pilot', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
    { key: 'helpdesk', label: 'Helpdesk email or URL', default: 'https://helpdesk.contoso.example', pattern: '^(https://[^\\s]+|[^@\\s]+@[^@\\s]+\\.[^@\\s]+)$' },
    { key: 'reconfirmDays', label: 'Days before people reconfirm their methods', default: '180', pattern: '^([0-9]|[1-6][0-9]|[1-6][0-9][0-9]|7[0-2][0-9]|730)$' },
  ],
  steps: [
    {
      key: 'methods',
      title: 'Check which methods are enabled for sign-in and reset',
      diagramFocus: ['methods'],
      why: 'Since September 2025 the methods people can use are managed in one place, the Authentication methods policy, for both MFA and password reset. If a method is off there, it can’t be used to reset.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra admin center' }, { item: 'Entra ID' }, { item: 'Authentication methods' }, { item: 'Policies' }],
        settings: [
          { setting: 'Microsoft Authenticator', value: 'Enabled for all users (or your pilot group)' },
          { setting: 'Other methods', value: 'Enable the ones you want people to use, such as SMS or Email OTP' },
          { setting: 'Manage migration', value: 'Migration Complete, once you’re happy', note: 'Then only this policy is used' },
        ],
      },
      watchOut: 'Security questions can still only be turned on in the old Password reset → Authentication methods page. Prefer stronger methods.',
      verify: { expected: 'The methods you want are Enabled for the pilot group in the Authentication methods policy.' },
      rollback: 'Disable a method again in the same policy.',
      sources: [S.methods],
    },
    {
      key: 'enable',
      title: 'Turn on SSPR for a pilot group',
      diagramFocus: ['pilot', 'entra'],
      why: 'Starting with a group lets you test registration, the reset flow and notifications before everyone sees them.',
      portal: {
        breadcrumb: [{ item: 'Entra ID' }, { item: 'Password reset' }, { item: 'Properties' }],
        settings: [
          { setting: 'Self service password reset enabled', value: 'Selected' },
          { setting: 'Select group', value: '{{pilotGroup}}', note: 'One group; nested groups work' },
        ],
      },
      verify: { expected: 'Properties shows Selected with {{pilotGroup}}, saved.' },
      rollback: 'Set Self service password reset enabled to None and save.',
      sources: [S.tutorial],
    },
    {
      key: 'number',
      title: 'Require two methods to reset',
      diagramFocus: ['methods'],
      why: 'With one method, anyone who has a person’s phone could reset their password. Two independent proofs make a takeover much harder.',
      portal: {
        breadcrumb: [{ item: 'Password reset' }, { item: 'Authentication methods' }],
        settings: [{ setting: 'Number of methods required to reset', value: '2' }],
      },
      watchOut: 'This control stays on the Password reset page even after you migrate to the Authentication methods policy.',
      verify: { expected: 'Number of methods required to reset shows 2.' },
      rollback: 'Set it back to 1 (not recommended).',
      sources: [S.tutorial, S.methods],
    },
    {
      key: 'registration',
      title: 'Prompt people to register and reconfirm',
      diagramFocus: ['pilot', 'methods'],
      why: 'Self-service reset only helps if people registered methods before they forgot their password. Reconfirming keeps a lost phone number from becoming a dead end.',
      portal: {
        breadcrumb: [{ item: 'Password reset' }, { item: 'Registration' }],
        settings: [
          { setting: 'Require users to register when signing in', value: 'Yes', note: 'Shown once per interactive session' },
          { setting: 'Number of days before users are asked to reconfirm their authentication information', value: '{{reconfirmDays}}' },
        ],
      },
      verify: { expected: 'Both registration settings are saved.' },
      rollback: 'Set Require users to register when signing in to No.',
      sources: [S.tutorial],
    },
    {
      key: 'notifications',
      title: 'Notify users and admins of every reset',
      diagramFocus: ['notify'],
      why: 'An email saying “your password was reset” is how a person spots a reset they didn’t do, and admins should know when another admin’s password changes.',
      portal: {
        breadcrumb: [{ item: 'Password reset' }, { item: 'Notifications' }],
        settings: [
          { setting: 'Notify users on password resets?', value: 'Yes' },
          { setting: 'Notify all admins when other admins reset their password?', value: 'Yes' },
        ],
      },
      verify: { expected: 'Both notifications are set to Yes.' },
      rollback: 'Set either back to No.',
      sources: [S.tutorial],
    },
    {
      key: 'helpdesk',
      title: 'Point the help link at your helpdesk',
      diagramFocus: ['pilot'],
      why: 'When someone can’t reset (no methods registered, a new phone), the reset page shows a “contact your administrator” link. Make it go somewhere useful.',
      portal: {
        breadcrumb: [{ item: 'Password reset' }, { item: 'Customization' }],
        settings: [
          { setting: 'Customize helpdesk link', value: 'Yes' },
          { setting: 'Custom helpdesk email or URL', value: '{{helpdesk}}' },
        ],
      },
      verify: { expected: 'The link on the reset page opens {{helpdesk}}.' },
      rollback: 'Set Customize helpdesk link to No.',
      sources: [S.tutorial],
    },
    {
      key: 'test',
      title: 'Test with a non-admin account',
      diagramFocus: ['pilot', 'methods', 'notify'],
      why: 'Admins have their own reset policy, so testing with an admin account doesn’t prove what your users will see.',
      portal: {
        breadcrumb: [{ item: 'Private browser window' }],
        settings: [
          { setting: 'Register', value: 'https://aka.ms/ssprsetup, signed in as the test user', note: 'Choose “Looks good” when done' },
          { setting: 'Reset', value: 'https://aka.ms/sspr in a new private window', note: 'Enter the user, complete the CAPTCHA, verify twice, set a new password' },
        ],
      },
      verify: { expected: 'The test user resets their password, signs in with the new one, and receives the reset notification email.' },
      rollback: 'Nothing to undo: the test only changes the test user’s password.',
      sources: [S.tutorial],
    },
    {
      key: 'all',
      title: 'Turn SSPR on for everyone',
      diagramFocus: ['entra', 'pilot'],
      why: 'Once the pilot works, everyone with a P1 licence gets the same self-service help, and the helpdesk gets fewer password tickets.',
      portal: {
        breadcrumb: [{ item: 'Password reset' }, { item: 'Properties' }],
        settings: [{ setting: 'Self service password reset enabled', value: 'All' }],
      },
      watchOut: 'Tell people before you switch: they’ll be prompted to register methods the next time they sign in.',
      verify: { expected: 'Properties shows All, and new users are prompted to register at sign-in.' },
      rollback: 'Set it back to Selected with the pilot group.',
      sources: [S.tutorial],
    },
  ],
  finalChecks: 'SSPR is enabled for All; two methods are required; registration is required with reconfirmation every {{reconfirmDays}} days; users and admins are notified; the help link goes to your helpdesk; a non-admin test reset works end to end.',
  teardown: 'To turn SSPR off: Entra ID → Password reset → Properties → None → Save. Registered methods stay on people’s accounts and still work for MFA.',
  related: {
    tools: ['password-policy-checker', 'password-key-generator', 'conditional-access-planner'],
    walkthroughs: ['mfa-number-matching', 'passkeys-webauthn', 'conditional-access-evaluation'],
    articles: ['password-passphrase-api-key-strength-entropy', 'identity-architecture-oidc-saml-zero-trust'],
    cheatSheets: ['graph-powershell-m365'],
    guides: ['entra-id-tenant-security-baseline', 'conditional-access-baseline'],
  },
  nextSteps: [
    { label: 'Conditional Access baseline policy set', href: '/guides/conditional-access-baseline' },
    { label: 'MFA number matching (walkthrough)', href: '/walkthroughs/mfa-number-matching' },
    { label: 'Password Policy Checker', href: '/apps/password-policy-checker' },
  ],
  faqs: [
    { question: 'What licence does SSPR need?', answer: 'Microsoft Entra ID P1 or higher for the users who reset their password, which is included in Microsoft 365 E3, E5 and Business Premium.' },
    { question: 'Where do I choose which methods people can use?', answer: 'In the Authentication methods policy (Entra ID → Authentication methods → Policies). Since 30 September 2025, methods can’t be managed in the old SSPR policy; only the number of methods required, the admin policy and security questions remain there.' },
    { question: 'Do administrators need SSPR turned on?', answer: 'No. Microsoft Entra ID enables self-service password reset for admins by default, and they must use two methods. Your Properties setting only affects non-admins.' },
    { question: 'Will a reset change the password in on-premises Active Directory?', answer: 'Only if password writeback is set up in Microsoft Entra Connect Sync or Cloud Sync. Without it, synced users’ resets don’t reach Active Directory.' },
    { question: 'How do users register their methods?', answer: 'They’re prompted at sign-in once registration is required, or they can go to aka.ms/ssprsetup themselves.' },
  ],
  status: 'published',
  reviewNotes: 'Written 10 Dec 2026 from Microsoft Learn: SSPR tutorial (2025-03-04: P1, Authentication Policy Administrator, Properties None/Selected/All with one group, 2 methods, register at sign-in, 180 days, both notifications, helpdesk link, aka.ms/ssprsetup and aka.ms/sspr test with a non-admin, admins enabled by default with two methods, cleanup) and Manage authentication methods (2026-11-10: legacy method management ended 30 Sep 2025, migration states, Number of methods and admin policy and security questions stay in the legacy page). Reconfirm range 0–730 days is the portal’s; not quoted on these pages, so the pattern is lenient.',
}
