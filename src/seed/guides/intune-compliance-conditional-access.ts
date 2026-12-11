/**
 * G2 (lock-out risk, draft for Chalks): Intune compliance policies with Conditional Access (integrate). Sources
 * checked 11 Dec 2026 against Microsoft Learn: Create a compliance policy (Devices → Manage devices → Compliance →
 * Create policy; platform; Actions for noncompliance default Mark device noncompliant; assignments), Windows compliance
 * settings (Require BitLocker; Require Secure Boot to be enabled on the device; Require code integrity; Firewall;
 * Trusted Platform Module (TPM); Antivirus; Real-time protection; Require the device to be at or under the machine
 * risk score), Device compliance overview (Endpoint security → Device compliance → Compliance policy settings: Mark
 * devices with no compliance policy assigned as, default Compliant; Compliance status validity period (days), default
 * 30, 1–120), and the Conditional Access policy Require compliant devices (all users excluding emergency access
 * accounts and the Directory Synchronization Accounts role; All resources; Grant Require device to be marked as
 * compliant; Report-only; doesn't block Intune enrolment; certificate prompt on iOS, Android and macOS browsers).
 */
import type { GuideSeed } from '.'

const COMP = 'https://learn.microsoft.com/en-us/intune/device-security/compliance'
const S = {
  create: { title: 'Create a compliance policy in Microsoft Intune', url: `${COMP}/create-policy` },
  windows: { title: 'Windows compliance settings in Microsoft Intune', url: `${COMP}/ref-windows-settings` },
  overview: { title: 'Device compliance policies in Microsoft Intune', url: `${COMP}/overview` },
  ca: { title: 'Require compliant devices (Conditional Access)', url: 'https://learn.microsoft.com/en-us/entra/identity/conditional-access/policy-all-users-device-compliance' },
}

export const intuneComplianceConditionalAccess: GuideSeed = {
  slug: 'intune-compliance-conditional-access',
  title: 'Intune compliance and Conditional Access',
  summary: 'Define what a healthy Windows device looks like in an Intune compliance policy (BitLocker, Secure Boot, firewall, antivirus, a minimum OS version), watch which devices pass, then require a compliant device in Conditional Access, report-only first, with emergency access accounts excluded, before treating unmanaged devices as not compliant.',
  outcome: 'By the end you know which devices are compliant, and a report-only Conditional Access policy shows who would be blocked before you require a compliant device for sign-in.',
  inShort: 'To require compliant devices, first create an Intune compliance policy: Devices → Manage devices → Compliance → Create policy, Windows 10 and later, with settings such as Require BitLocker, Firewall and Antivirus, and assign it. Once devices report compliant, create a Conditional Access policy with Grant → Require device to be marked as compliant, excluding emergency access accounts, in Report-only. Turn it on when the report shows nobody would be wrongly blocked.',
  keyPoints: [
    { point: 'Compliance policies only judge devices; Conditional Access is what blocks access.' },
    { point: 'Have compliant devices before you require them, or everyone is blocked.' },
    { point: 'By default, a device with no compliance policy counts as Compliant: change it to Not compliant once your policies are assigned.' },
    { point: 'Exclude emergency access accounts and the Directory Synchronization Accounts role.' },
    { point: 'Run the Conditional Access policy in Report-only first.' },
  ],
  guideType: 'integrate',
  category: 'endpoint',
  vendors: ['microsoft'],
  product: 'Microsoft Intune',
  difficulty: 'intermediate',
  timeMinutes: 75,
  costNote: 'Needs Microsoft Intune and Microsoft Entra ID P1 (both included in Microsoft 365 E3 and Business Premium)',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Microsoft Intune admin center and Microsoft Entra admin center, Windows 10 and later (December 2026)',
  licences: 'Microsoft Intune for the devices, and Microsoft Entra ID P1 for Conditional Access.',
  roles: [{ role: 'Intune Administrator (compliance policies)' }, { role: 'Conditional Access Administrator (the policy)' }],
  prerequisites: [
    { item: 'Windows devices enrolled in Intune.' },
    { item: 'Two working emergency access accounts in {{emergencyGroup}}.' },
    { item: 'A pilot group ({{pilotGroup}}) whose devices are enrolled.' },
  ],
  blastRadius: 'Everyone in the Conditional Access policy’s scope. Once it’s On, a user on a noncompliant or unmanaged device can’t reach the targeted resources.',
  productionWarning: 'A device that fails one setting (for example BitLocker not finished encrypting) is blocked once the policy is On. Watch compliance reports for a week before enforcing, and brief the service desk.',
  lockout: {
    beforeYouStart: 'Sign in with both emergency access accounts today to prove they work, and check they’re in {{emergencyGroup}}, excluded from this policy. Keep a second admin session open in another browser. Make sure at least one of your own admin devices reports Compliant before you go further. Create the Conditional Access policy in Report-only.',
    undo: 'Sign in with an emergency access account (or from a compliant device). In Entra ID → Conditional Access → Policies, open {{policyName}} and set Enable policy to Report-only or Off. If devices are wrongly noncompliant, set Mark devices with no compliance policy assigned as back to Compliant, or fix the failing setting in the compliance policy, then let devices check in again.',
  },
  sceneSlug: 'guide-intune-compliance-ca',
  variables: [
    { key: 'compliancePolicy', label: 'Compliance policy name', default: 'Windows - Compliance baseline', pattern: '^[A-Za-z0-9 ._()-]{3,100}$' },
    { key: 'pilotGroup', label: 'Pilot group', default: 'Compliance pilot', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
    { key: 'emergencyGroup', label: 'Emergency access group', default: 'EmergencyAccess', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
    { key: 'minOs', label: 'Minimum OS version', default: '10.0.22631', pattern: '^10\\.0\\.\\d{5}(\\.\\d+)?$' },
    { key: 'policyName', label: 'Conditional Access policy name', default: 'CA - Pilot - Require compliant device', pattern: '^[A-Za-z0-9 ._()-]{3,100}$' },
  ],
  steps: [
    {
      key: 'compliance',
      title: 'Create the Windows compliance policy',
      diagramFocus: ['intune', 'devices'],
      why: 'The compliance policy defines “healthy”, so Conditional Access has something to check.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Intune admin center' }, { item: 'Devices' }, { item: 'Manage devices' }, { item: 'Compliance' }, { item: 'Create policy' }],
        settings: [
          { setting: 'Platform', value: 'Windows 10 and later' },
          { setting: 'Name', value: '{{compliancePolicy}}' },
          { setting: 'Require BitLocker', value: 'Require' },
          { setting: 'Require Secure Boot to be enabled on the device', value: 'Require' },
          { setting: 'Minimum OS version', value: '{{minOs}}' },
          { setting: 'Firewall / Antivirus / Real-time protection', value: 'Require' },
          { setting: 'Actions for noncompliance', value: 'Mark device noncompliant (keep the default schedule, or allow a grace period)' },
          { setting: 'Assignments', value: '{{pilotGroup}}' },
        ],
      },
      watchOut: 'Start with a few settings you know your devices meet; you can tighten later.',
      verify: { expected: 'The policy appears under Compliance and is assigned to {{pilotGroup}}.' },
      rollback: 'Delete the policy or remove its assignment.',
      sources: [S.create, S.windows],
    },
    {
      key: 'watch',
      title: 'Watch which devices pass',
      diagramFocus: ['devices'],
      why: 'You need compliant devices before you require them. The reports show which setting each failing device misses.',
      portal: {
        breadcrumb: [{ item: 'Devices' }, { item: 'Manage devices' }, { item: 'Compliance' }, { item: '{{compliancePolicy}}' }, { item: 'Device status' }],
        settings: [{ setting: 'Look for', value: 'Noncompliant devices and the setting they fail' }],
      },
      verify: { expected: 'Most pilot devices, including your own admin device, show Compliant.' },
      rollback: 'Nothing to undo: this is read-only.',
      sources: [S.create],
    },
    {
      key: 'ca',
      title: 'Require a compliant device in report-only',
      diagramFocus: ['ca', 'users'],
      why: 'Report-only shows who would be blocked without blocking anyone.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra admin center' }, { item: 'Entra ID' }, { item: 'Conditional Access' }, { item: 'Policies' }, { item: 'New policy' }],
        settings: [
          { setting: 'Name', value: '{{policyName}}' },
          { setting: 'Users: Include', value: '{{pilotGroup}}' },
          { setting: 'Users: Exclude', value: '{{emergencyGroup}} and the Directory Synchronization Accounts role' },
          { setting: 'Target resources', value: 'All resources' },
          { setting: 'Grant', value: 'Require device to be marked as compliant' },
          { setting: 'Enable policy', value: 'Report-only' },
        ],
      },
      watchOut: 'This control doesn’t block Intune enrolment. On iOS, Android and macOS, browsers may show a certificate prompt during the device check.',
      verify: { expected: 'Sign-in logs show the policy in Report-only, with “would block” results only for devices you’re following up.' },
      rollback: 'Delete the policy or set it to Off.',
      sources: [S.ca],
    },
    {
      key: 'tenant',
      title: 'Treat devices with no compliance policy as not compliant',
      diagramFocus: ['intune'],
      why: 'By default a device with no compliance policy counts as Compliant, which would let it through Conditional Access.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Intune admin center' }, { item: 'Endpoint security' }, { item: 'Device compliance' }, { item: 'Compliance policy settings' }],
        settings: [
          { setting: 'Mark devices with no compliance policy assigned as', value: 'Not compliant' },
          { setting: 'Compliance status validity period (days)', value: '30 (default; 1–120)' },
        ],
      },
      watchOut: 'This applies to every device in the tenant, so make sure every platform you allow has a compliance policy assigned first.',
      verify: { expected: 'The settings show Not compliant and your validity period.' },
      rollback: 'Set it back to Compliant.',
      sources: [S.overview],
    },
    {
      key: 'on',
      title: 'Switch the policy on, then widen in waves',
      diagramFocus: ['ca'],
      why: 'Once the report is clean, enforcing it keeps unhealthy and unmanaged devices away from your data.',
      portal: {
        breadcrumb: [{ item: 'Conditional Access' }, { item: '{{policyName}}' }],
        settings: [{ setting: 'Enable policy', value: 'On' }],
      },
      verify: { expected: 'Pilot users on compliant devices sign in normally, and emergency accounts still sign in.' },
      rollback: 'Set Enable policy back to Report-only (see “How to undo if you lock yourself out”).',
      sources: [S.ca],
    },
  ],
  goodLooksLike: [
    { item: 'A compliance policy for every platform you allow.' },
    { item: 'Devices with no compliance policy marked Not compliant.' },
    { item: 'Conditional Access requires a compliant device, with emergency accounts excluded.' },
    { item: 'Noncompliance reports reviewed regularly.' },
  ],
  teardown: 'To back out: set the Conditional Access policy to Off, set Mark devices with no compliance policy assigned as back to Compliant, and remove the compliance policy’s assignment.',
  related: {
    tools: ['conditional-access-planner', 'password-policy-checker'],
    walkthroughs: ['intune-compliance-conditional-access', 'conditional-access-evaluation'],
    articles: ['least-privilege-entra-admin-roles'],
    cheatSheets: ['conditional-access-building-blocks'],
    guides: ['conditional-access-baseline', 'entra-break-glass-accounts', 'intune-windows-autopilot'],
  },
  nextSteps: [
    { label: 'Conditional Access baseline', href: '/guides/conditional-access-baseline' },
    { label: 'How compliance and Conditional Access work together (walkthrough)', href: '/walkthroughs/intune-compliance-conditional-access' },
  ],
  faqs: [
    { question: 'Does an Intune compliance policy block access on its own?', answer: 'No. It marks devices compliant or not; a Conditional Access policy with Require device to be marked as compliant is what blocks access.' },
    { question: 'Are devices with no compliance policy compliant?', answer: 'By default, yes. Change Mark devices with no compliance policy assigned as to Not compliant in Endpoint security → Device compliance → Compliance policy settings.' },
    { question: 'Will requiring compliant devices stop people enrolling in Intune?', answer: 'No. Microsoft says the control doesn’t block Intune enrolment.' },
    { question: 'Who should be excluded from the policy?', answer: 'Emergency access accounts and the Directory Synchronization Accounts role.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 90,
  reviewNotes: 'Audit 11 Dec 2026 (build chat 2, focus plan C.2.4), admin only: checked all 10 steps against Learn (Intune compliance overview and create policy, Windows settings, the all-users compliant device CA template). Paths, the tenant-wide Not compliant setting (30 days default, 1–120) and the Directory Synchronization Accounts exclusion match. No changes needed. Draft for Chalks’ review (lock-out risk), written 11 Dec 2026 from Microsoft Learn: create compliance policy, Windows compliance settings, device compliance overview (tenant settings and defaults), and the Require compliant devices policy. The minimum OS version default is only an example build number; readers set their own.',
}
