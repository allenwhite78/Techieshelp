/**
 * SSO wave (content plan order 7, G5), guide 7: Duo two-factor authentication for RDP and console logons on Windows
 * Server (Duo Authentication for Windows Logon). A credential provider that can block every logon, so a lock-out draft.
 * Written under the label-to-source check (npm run guides:labels): every label below is on Duo's own page.
 * Source checked 14 Dec 2026: Duo, "Duo Authentication for Windows Logon & RDP" (duo.com/docs/rdp, updated 10 Dec 2026):
 * - Requirements: Windows Server 2016 (v2.1.0+), 2019 (v4.0.0+), 2022 (v4.2.0+), 2025 (v5.0.0+), GUI installs only from
 *   v4.0.0; TLS 1.2 or later for v6.0.0+ over TCP 443; users must have passwords; the EXE adds the Visual C++ 2022
 *   Redistributable.
 * - Admin Panel: Applications > Application Catalog > "Microsoft RDP" (2FA) > + Add; Integration key, Secret key, API
 *   hostname; treat the secret key like a password; New user policy "Block access" recommended, "Allow access without
 *   MFA" for a pilot; enrol users before installing (users not in Duo may be unable to log in).
 * - Installer options: "Bypass Duo authentication when offline" (FailOpen; off by default from 4.3.0); "Use auto push to
 *   authenticate if available" (on by default); "Only prompt for Duo authentication when logging in via RDP" (unticked
 *   protects console logons too).
 * - Offline access (Essentials, Advantage, Premier; v4.0.0+; FailOpen and RDP-only must be off).
 * - Install in a maintenance window (may need a reboot) with the correct system time.
 * - Locked out: reboot into Safe Mode (have the BitLocker recovery key); uninstall from Control Panel > Programs and
 *   Features; don't delete the Microsoft RDP application in the Admin Panel until Duo is uninstalled everywhere.
 * - Never copy an encrypted secret key between systems.
 * Not run here (no Windows Server or Duo account).
 */
import type { GuideSeed } from '.'

const S = {
  duo: { title: 'Duo Authentication for Windows Logon & RDP (Duo)', url: 'https://duo.com/docs/rdp' },
}

export const duoRdpWindowsLogon: GuideSeed = {
  slug: 'duo-rdp-windows-logon',
  title: 'Duo two-factor authentication for RDP on Windows Server',
  summary: 'Add Duo two-factor authentication to Remote Desktop and console logons on Windows Server. Create the Microsoft RDP application in Duo, enrol users first, install on one server with fail-open off, test with a pilot, and know the Safe Mode way back in before you need it.',
  outcome: 'By the end RDP and console logons to the servers you choose need a Duo push or passcode as well as the Windows password, and logons fail closed if Duo can’t be reached.',
  inShort: 'In the Duo Admin Panel, add the “Microsoft RDP” application from the Application Catalog and note its integration key, API hostname and secret key. Enrol the users who log on to the server in Duo. On one server, run the installer with those values, leave “Bypass Duo authentication when offline” and “Only prompt for Duo authentication when logging in via RDP” unticked, and test an RDP logon. Keep the BitLocker recovery key to hand: Safe Mode bypasses Duo if you’re locked out.',
  keyPoints: [
    { point: 'Enrol users in Duo before installing: users Duo doesn’t know may be unable to log on.' },
    { point: '“Bypass Duo authentication when offline” (fail-open) is off by default from version 4.3.0; leaving it off means no Duo, no logon.' },
    { point: 'Leave “Only prompt for Duo authentication when logging in via RDP” unticked to protect console logons too.' },
    { point: 'If Duo locks you out, reboot into Safe Mode, which bypasses it; have the BitLocker recovery key ready first.' },
    { point: 'Treat the secret key like a password, and don’t delete the Microsoft RDP application in Duo until it’s uninstalled from every server.' },
  ],
  guideType: 'deploy',
  category: 'identity',
  vendors: ['duo'],
  product: 'Duo Authentication for Windows Logon & RDP',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'Needs a Duo plan; offline access needs Duo Essentials, Advantage or Premier',
  freeToTry: false,
  worksWith: 'Windows Server 2016, 2019, 2022 and 2025 with a GUI, Duo Authentication for Windows Logon 6.x (December 2026)',
  licences: 'A Duo subscription that includes Windows Logon protection.',
  roles: [{ role: 'Duo: an Admin Panel role that can add applications' }, { role: 'Windows: local administrator on the server' }],
  prerequisites: [
    { item: 'Users who log on to {{server}} enrolled in Duo, each with a Windows password (blank-password accounts may not log on afterwards).' },
    { item: 'The server’s BitLocker recovery key, if the system drive is encrypted, and console access (hypervisor, iLO, iDRAC or physical).' },
    { item: 'Outbound HTTPS (TCP 443, TLS 1.2 or later) from the server to your Duo API hostname, and correct system time.' },
  ],
  blastRadius: 'Changes how everyone logs on to each server you install it on, at the console and over RDP. Other servers are unaffected until you install there.',
  productionWarning: 'Install in a maintenance window: the installer may need a reboot. Start with one server you can reach at the console.',
  lockout: {
    beforeYouStart: 'Get the BitLocker recovery key and confirm console access to {{server}}. Make sure your own account is enrolled in Duo and can approve a push before installing.',
    undo: 'Reboot into Safe Mode, which bypasses Duo (enter the BitLocker recovery key if asked), then uninstall Duo Authentication for Windows Logon from Control Panel → Programs and Features.',
  },
  sceneSlug: 'guide-duo-rdp',
  variables: [
    { key: 'server', label: 'First server to protect', default: 'APP01', pattern: '^[A-Za-z0-9-]{1,15}$' },
    { key: 'pilotGroup', label: 'Pilot users', default: 'RDP admins', pattern: '^[A-Za-z0-9 ._-]{1,60}$' },
  ],
  steps: [
    {
      key: 'app',
      title: 'Add the Microsoft RDP application in Duo',
      diagramFocus: ['duo'],
      why: 'The application gives the server its identity in Duo: an integration key, a secret key and your API hostname. Its new user policy decides what happens to people Duo doesn’t know.',
      portal: {
        breadcrumb: [{ item: 'Duo Admin Panel' }, { item: 'Applications' }, { item: 'Application Catalog' }, { item: 'Microsoft RDP (2FA)' }, { item: '+ Add' }],
        settings: [
          { setting: 'Integration key, API hostname', value: 'Note them for the installer' },
          { setting: 'Secret key', value: 'Copy it into your password manager; you’ll paste it at the installer prompt' },
          { setting: 'New user policy', value: 'Block access (Duo’s recommendation)' },
        ],
      },
      watchOut: 'The secret key is a credential: don’t put it in tickets, scripts or email.',
      verify: { expected: 'The Microsoft RDP application listed under Applications with its integration key and API hostname.' },
      rollback: 'Delete the application (only while it isn’t installed on any server).',
      sources: [S.duo],
    },
    {
      key: 'enrol',
      title: 'Enrol the users first',
      diagramFocus: ['users', 'duo'],
      why: 'With the new user policy on Block access, anyone Duo doesn’t know can’t log on. Enrolling {{pilotGroup}} and the server’s admins before installing avoids locking them out.',
      portal: {
        breadcrumb: [{ item: 'Duo Admin Panel' }],
        settings: [
          { setting: 'Each user who logs on to {{server}}', value: 'Enrolled, with Duo Mobile or another authentication device' },
          { setting: 'Usernames', value: 'Matching their Windows logon names' },
        ],
      },
      verify: { expected: 'Every user who logs on to {{server}} is listed in Duo with an active device.' },
      rollback: 'Nothing to undo.',
      sources: [S.duo],
    },
    {
      key: 'install',
      title: 'Install on one server with fail-open off',
      diagramFocus: ['server'],
      why: 'Duo installs as a Windows credential provider. Leaving “Bypass Duo authentication when offline” unticked means logons fail closed if Duo can’t be reached, and leaving the RDP-only option unticked protects console logons as well.',
      portal: {
        breadcrumb: [{ item: '{{server}}' }, { item: 'Duo Authentication for Windows Logon installer' }],
        settings: [
          { setting: 'Integration key, API hostname', value: 'From the Admin Panel' },
          { setting: 'Secret key', value: 'Paste it at the installer prompt from your password manager' },
          { setting: 'Bypass Duo authentication when offline', value: 'Unticked' },
          { setting: 'Use auto push to authenticate if available', value: 'Ticked (the default)' },
          { setting: 'Only prompt for Duo authentication when logging in via RDP', value: 'Unticked' },
        ],
      },
      watchOut: 'Never copy an encrypted secret key from one server to another: Duo blocks logons it can’t decrypt. Run the installer on each server with the plain secret key.',
      verify: { expected: 'The installer finishes (reboot if asked) and Duo Authentication for Windows Logon appears in Programs and Features.' },
      rollback: 'Uninstall it from Control Panel → Programs and Features.',
      sources: [S.duo],
    },
    {
      key: 'test',
      title: 'Test an RDP logon',
      diagramFocus: ['users', 'server', 'duo'],
      why: 'A real logon proves the server can reach Duo, the user is matched and the push arrives, before anyone else depends on it.',
      portal: {
        breadcrumb: [{ item: 'Remote Desktop Connection' }, { item: '{{server}}' }],
        settings: [
          { setting: 'Logon', value: 'A {{pilotGroup}} user with their Windows password, then approve the Duo prompt' },
          { setting: 'Console', value: 'Log on at the console too and check it also asks for Duo' },
        ],
      },
      watchOut: 'Keep a console session to {{server}} open while you test, so you can uninstall if RDP fails.',
      verify: { expected: 'The RDP and console logons both prompt for Duo and succeed after approval; an unenrolled test account is refused.' },
      rollback: 'Uninstall from Programs and Features, or reboot into Safe Mode if you can’t log on.',
      sources: [S.duo],
    },
    {
      key: 'rollout',
      title: 'Roll out to other servers',
      diagramFocus: ['server', 'duo'],
      why: 'Once the first server works, install the same way on others, in maintenance windows. Offline access, on Duo Essentials and above, lets users log on with a passcode when the server can’t reach Duo, but only with fail-open and RDP-only both off.',
      portal: {
        breadcrumb: [{ item: 'Each further server' }],
        settings: [
          { setting: 'Installer options', value: 'The same as the first server' },
          { setting: 'Offline access (optional)', value: 'Version 4.0.0 or later, fail-open off, RDP-only off' },
        ],
      },
      watchOut: 'Don’t delete the Microsoft RDP application in the Admin Panel until Duo has been uninstalled from every server that uses it, or users may be unable to log on.',
      verify: { expected: 'Each server prompts for Duo at logon.' },
      rollback: 'Uninstall from the server’s Programs and Features.',
      sources: [S.duo],
    },
  ],
  finalChecks: 'RDP and console logons to each protected server need Duo, unenrolled users are refused, the secret key lives only in your password manager, and you have each server’s BitLocker recovery key for the Safe Mode way back in.',
  teardown: 'Uninstall Duo Authentication for Windows Logon from each server’s Programs and Features, then delete the Microsoft RDP application in the Duo Admin Panel.',
  related: {
    tools: ['port-lookup', 'password-policy-checker'],
    walkthroughs: ['mfa-number-matching', 'aitm-phishing-token-theft'],
    articles: ['identity-architecture-oidc-saml-zero-trust'],
    cheatSheets: [],
    guides: ['okta-admin-security-baseline', 'entra-mfa-passkey-rollout', 'aws-ec2-session-manager'],
  },
  nextSteps: [
    { label: 'How MFA number matching works', href: '/walkthroughs/mfa-number-matching' },
    { label: 'Port lookup', href: '/apps/port-lookup' },
  ],
  faqs: [
    { question: 'What happens if the server can’t reach Duo?', answer: 'With “Bypass Duo authentication when offline” unticked (the default from 4.3.0), logons are refused unless you’ve set up offline access.' },
    { question: 'Does it protect console logons as well as RDP?', answer: 'Yes, unless you tick “Only prompt for Duo authentication when logging in via RDP”.' },
    { question: 'How do I get back in if Duo locks me out?', answer: 'Reboot into Safe Mode, which bypasses Duo, then uninstall it. Have the BitLocker recovery key ready.' },
    { question: 'Which Windows Server versions are supported?', answer: 'Windows Server 2016, 2019, 2022 and 2025, installed with a GUI, on the Duo versions listed in Duo’s requirements.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 60,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (SSO wave) under the label-to-source check. Lock-out risk (a credential provider that fails closed), so a draft for Chalks. All from Duo’s Windows Logon & RDP documentation (updated 10 Dec 2026). The “keep a console session open while testing” watch-out is our advice, not Duo’s. Duo’s page doesn’t list silent-install properties, so the guide uses the GUI installer. Not run here (no Windows Server or Duo account).',
}
