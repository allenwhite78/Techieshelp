/**
 * 2027 guide YG3 (content plan section 7): move Windows 11 Enterprise 24H2 devices to a supported version with an Intune feature update policy.
 * Sources checked 12 Dec 2026:
 * - Microsoft Lifecycle, Windows 11 Enterprise and Education (updated 6 Oct 2026): 24H2 ends 13 Oct 2027, 06:59:59 Pacific Time;
 *   25H2 ends 11 Oct 2028; 26H2 (released 29 Sep 2026) ends 9 Oct 2029.
 * - 26H1 is preinstalled on select new devices only and isn't offered as an update from 24H2 or 25H2 (Learn, What's new 26H1).
 * - KB5121794 (29 Sep 2026): 24H2 and 25H2 move to 26H2 with an enablement package and one restart; they need the
 *   22 Sep 2026 preview update (KB5124010, OS build 26100.9546) or later. The KB doesn't describe uninstalling the package.
 * - Intune, Manage feature updates (updated 9 Apr 2026):
 *   - prerequisites: Intune Plan 1, a Windows licence with the Autopatch entitlement, Windows diagnostic data allowed in Intune,
 *     telemetry at least Required, wlidsvc running; Pro/Enterprise/Education, not LTSC;
 *   - set the update ring's Feature update deferral to 0 and don't pause feature updates;
 *   - restarts, deadlines and active hours still come from update rings.
 * - Intune, Configure feature update policy (updated 9 Apr 2026): Devices > Windows > Windows updates > Feature updates >
 *   Create profile; Feature update to deploy; "Make available to users as a required update"; Rollout options; Assignments;
 *   Delete removes the policy from devices.
 * - Intune, Rollout options: as soon as possible / on a specific date / gradually (first group at least two days ahead,
 *   final group, days between groups).
 * - Intune, Monitor feature updates: Reports > Windows Updates > Reports > Windows Feature Update Report; OfferReady, Installing, Installed.
 * - Intune, update ring settings: "Set feature update uninstall period (2 – 60 days)", default 10, and the ring's Uninstall action.
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  lifecycle: { title: 'Windows 11 Enterprise and Education lifecycle', url: `${LEARN}/lifecycle/products/windows-11-enterprise-and-education` },
  ekb: { title: 'KB5121794: Feature update to Windows 11, version 26H2 by using an enablement package', url: 'https://support.microsoft.com/en-us/servicing/os/windows-11/2026/09/kb5121794-feature-update-to-windows-11-version-26h2' },
  h261: { title: 'What’s new in Windows 11, version 26H1', url: `${LEARN}/windows/whats-new/windows-11-version-26h1` },
  manage: { title: 'Manage Windows feature updates with Intune', url: `${LEARN}/intune/device-updates/windows/manage-feature-updates` },
  configure: { title: 'Configure feature update policies in Intune', url: `${LEARN}/intune/device-updates/windows/configure-feature-update-policy` },
  rollout: { title: 'Rollout options for Windows updates in Intune', url: `${LEARN}/intune/device-updates/windows/configure-rollout-options` },
  monitor: { title: 'Monitor Windows feature updates in Intune', url: `${LEARN}/intune/device-updates/windows/monitor-feature-updates` },
  rings: { title: 'Configure Windows update rings in Intune', url: `${LEARN}/intune/device-updates/windows/manage-update-rings` },
  settings: { title: 'Windows update ring settings reference', url: `${LEARN}/intune/device-updates/windows/ref-update-ring-settings` },
  releaseInfo: { title: 'Windows 11 release information', url: `${LEARN}/windows/release-health/windows11-release-information` },
}

export const windows1124h2FeatureUpdateIntune: GuideSeed = {
  slug: 'windows-11-24h2-feature-update-intune',
  title: 'Windows 11 24H2 end of servicing 2027: move Enterprise devices on with Intune',
  summary: 'Windows 11 Enterprise and Education 24H2 stops getting security updates in October 2027. Find the 24H2 devices, get your update rings out of the way, then use an Intune feature update policy to move a pilot group and then everyone to 26H2, which arrives as a small enablement package with one restart.',
  outcome: 'By the end your Windows 11 Enterprise devices are on 26H2 (supported to October 2029), rolled out pilot first and then in waves, with a report showing who’s left and a tested way to stop or roll back.',
  inShort: 'Windows 11 Enterprise and Education 24H2 leaves servicing on 13 October 2027. In Intune, set your update rings’ feature update deferral to 0, then create a feature update policy under Devices > Windows > Windows updates > Feature updates for Windows 11, version 26H2. On 24H2 it installs as an enablement package with one restart. Assign it to a pilot group first, check the Windows Feature Update Report, then roll out to everyone gradually. Keep the uninstall period long enough to roll back.',
  keyPoints: [
    { point: 'Windows 11 Enterprise 24H2 servicing ends on 13 October 2027; 26H2 is supported until October 2029.' },
    { point: '24H2 and 25H2 move to 26H2 with an enablement package: a small download and one restart.' },
    { point: 'Feature update policies need update ring deferrals at 0 and feature updates not paused.' },
    { point: 'Roll out to a pilot group first, then gradually with Intune’s rollout options.' },
    { point: 'The update ring’s uninstall period decides how long you can roll back.' },
  ],
  guideType: 'operate',
  category: 'windows',
  vendors: ['microsoft'],
  product: 'Microsoft Intune',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Included with Intune Plan 1 and a Windows licence with the Autopatch entitlement (such as Windows Enterprise E3)',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'Microsoft Intune, Windows 11 Enterprise and Education 24H2 or 25H2 to 26H2 (December 2026)',
  licences: 'Microsoft Intune Plan 1, plus a Windows licence that includes the Windows Autopatch entitlement.',
  roles: [{ role: 'Intune Policy and Profile Manager (to create policies)' }, { role: 'Read Only Operator or Help Desk Operator (to view the reports)' }],
  prerequisites: [
    { item: 'Devices enrolled in Intune and Microsoft Entra joined or hybrid joined; not Enterprise LTSC (use update rings for those).' },
    { item: 'Windows diagnostic data turned on for Intune, and device telemetry at Required or higher.' },
    { item: 'A pilot device group with people from each department and each hardware model.' },
  ],
  blastRadius: 'The Windows version on the devices in the groups you assign. Each device restarts once to finish the update.',
  productionWarning: 'Check Windows release health for known issues and safeguard holds on 26H2 before the broad rollout, and give the pilot at least a week.',
  sceneSlug: 'guide-win11-feature-update',
  variables: [
    { key: 'pilotGroup', label: 'Pilot device group', default: 'Win11-26H2-Pilot', pattern: '^[A-Za-z0-9 _.-]{1,64}$' },
    { key: 'broadGroup', label: 'All other Windows 11 devices', default: 'Win11-All-Devices', pattern: '^[A-Za-z0-9 _.-]{1,64}$' },
  ],
  steps: [
    {
      key: 'find',
      title: 'Find the devices still on 24H2',
      diagramFocus: ['devices'],
      why: 'You need to know how many devices are affected and which hardware models they run before you plan the pilot.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Intune admin center' }, { item: 'Devices' }, { item: 'Windows' }],
        settings: [
          { setting: 'Filter or sort by', value: 'OS version: 24H2 devices report 10.0.26100.x' },
          { setting: 'Export', value: 'The list, with model and primary user, for planning' },
        ],
      },
      watchOut: 'Windows 11 26H1 only comes preinstalled on some new devices and isn’t offered as an update, so leave those devices out of this plan.',
      verify: { expected: 'A count of 24H2 devices by model, and a pilot group of {{pilotGroup}} covering each model and department.' },
      rollback: 'Nothing to undo: this only reads.',
      sources: [S.lifecycle, S.ekb, S.h261],
    },
    {
      key: 'rings',
      title: 'Get your update rings out of the way',
      diagramFocus: ['rings'],
      why: 'A feature update deferral or a pause in an update ring stops the feature update policy from working.',
      portal: {
        breadcrumb: [{ item: 'Devices' }, { item: 'Windows' }, { item: 'Windows updates' }, { item: 'Update rings' }, { item: 'Each ring' }, { item: 'Properties' }],
        settings: [
          { setting: 'Feature update deferral period (days)', value: '0' },
          { setting: 'Feature updates', value: 'Not paused' },
          { setting: 'Set feature update uninstall period (2 – 60 days)', value: 'Long enough to roll back after the pilot, e.g. 30 (default 10)' },
          { setting: 'Deadlines and restarts', value: 'Keep your existing settings: the rings still control these' },
        ],
      },
      verify: { expected: 'Every ring that targets these devices shows a feature update deferral of 0 and isn’t paused.' },
      rollback: 'Put the previous values back on each ring.',
      sources: [S.manage, S.settings, S.rings],
    },
    {
      key: 'pilot',
      title: 'Create the pilot feature update policy',
      diagramFocus: ['policy', 'pilot'],
      why: 'A feature update policy says exactly which Windows version devices should run, and holds them there.',
      portal: {
        breadcrumb: [{ item: 'Devices' }, { item: 'Windows' }, { item: 'Windows updates' }, { item: 'Feature updates' }, { item: 'Create profile' }],
        settings: [
          { setting: 'Name', value: 'Windows 11 26H2 - Pilot' },
          { setting: 'Feature update to deploy', value: 'Windows 11, version 26H2' },
          { setting: 'Make available to users as a required update', value: 'Selected' },
          { setting: 'Rollout options', value: 'Make update available as soon as possible' },
          { setting: 'Assignments', value: '{{pilotGroup}}' },
        ],
      },
      watchOut: 'On 24H2 devices the update installs as an enablement package and needs the September 2026 preview update (KB5124010) or later. Devices that are further behind install the latest cumulative update first.',
      verify: { expected: 'The policy is assigned to {{pilotGroup}}, and pilot devices restart once and show Version 26H2 in winver.' },
      rollback: 'Remove {{pilotGroup}} from the policy before devices install it. Devices that already installed it can be rolled back with the ring’s Uninstall action (last step).',
      sources: [S.configure, S.rollout, S.ekb],
    },
    {
      key: 'report',
      title: 'Watch the pilot in the feature update report',
      diagramFocus: ['report', 'pilot'],
      why: 'The report shows which devices have been offered the update, which installed it and which are stuck or held back.',
      portal: {
        breadcrumb: [{ item: 'Reports' }, { item: 'Windows Updates' }, { item: 'Reports' }, { item: 'Windows Feature Update Report' }],
        settings: [
          { setting: 'Select a feature update profile', value: 'Windows 11 26H2 - Pilot' },
          { setting: 'Healthy progress', value: 'OfferReady → Installing → Installed' },
          { setting: 'Not offered', value: 'Check Windows release health for a safeguard hold on that hardware' },
        ],
      },
      verify: { expected: 'Most pilot devices show Installed within a week, any errors have a ticket, and the pilot users report no problems.' },
      rollback: 'Nothing to undo: this only reads.',
      sources: [S.monitor, S.releaseInfo],
    },
    {
      key: 'broad',
      title: 'Roll out to everyone in waves',
      diagramFocus: ['policy', 'broad'],
      why: 'A gradual rollout spreads restarts and helpdesk calls over days instead of hitting everyone at once.',
      portal: {
        breadcrumb: [{ item: 'Feature updates' }, { item: 'Create profile' }],
        settings: [
          { setting: 'Name', value: 'Windows 11 26H2 - Broad' },
          { setting: 'Feature update to deploy', value: 'Windows 11, version 26H2' },
          { setting: 'Rollout options', value: 'Make update available gradually' },
          { setting: 'First group availability', value: 'At least two days from today' },
          { setting: 'Final group availability / Days between groups', value: 'For example two weeks later, every three days' },
          { setting: 'Assignments', value: '{{broadGroup}}' },
        ],
      },
      watchOut: 'Finish well before 13 October 2027, so the last stragglers have months to sort out, not weeks.',
      verify: { expected: 'The Windows Feature Update Report for the broad policy shows each wave moving to Installed.' },
      rollback: 'Remove {{broadGroup}} from the policy to stop devices that haven’t installed it yet.',
      sources: [S.configure, S.rollout, S.monitor],
    },
    {
      key: 'rollback',
      title: 'Know how to roll a device back',
      diagramFocus: ['rings', 'devices'],
      why: 'If 26H2 breaks something for a group, you can return them to the previous version, but only within the uninstall period.',
      portal: {
        breadcrumb: [{ item: 'Devices' }, { item: 'Windows' }, { item: 'Windows updates' }, { item: 'Update rings' }, { item: 'The ring for those devices' }],
        settings: [
          { setting: 'First', value: 'Remove the devices’ group from the feature update policy, so they aren’t offered 26H2 again' },
          { setting: 'Uninstall', value: 'Feature update: works only on devices still inside the uninstall period' },
        ],
      },
      watchOut: 'Microsoft’s KB for the 26H2 enablement package doesn’t describe uninstalling it, so test Uninstall on one pilot device before you rely on it.',
      verify: { expected: 'A test device returns to 24H2 and stays there while it’s outside the policy.' },
      rollback: 'Add the devices back to the feature update policy.',
      sources: [S.settings, S.rings, S.configure],
    },
  ],
  finalChecks: 'Before October 2027, filter Devices > Windows by OS version again: no Windows 11 Enterprise or Education device should still report 24H2.',
  teardown: 'Keep the feature update policy: it holds devices on 26H2 until you change it. Next autumn, edit it to the next version rather than creating a new one.',
  related: {
    tools: ['windows11-readiness', 'gpo-intune-mapper'],
    walkthroughs: ['intune-compliance-conditional-access'],
    articles: ['it-end-of-support-dates'],
    guides: ['intune-windows-update-rings-autopatch'],
  },
  nextSteps: [
    { label: 'Windows update rings and Autopatch', href: '/guides/intune-windows-update-rings-autopatch' },
    { label: 'IT end-of-support dates in 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When does Windows 11 24H2 Enterprise support end?', answer: 'Windows 11 Enterprise and Education 24H2 leaves servicing on 13 October 2027 (06:59:59 Pacific Time).' },
    { question: 'Which version should 24H2 devices move to?', answer: 'Windows 11 26H2, released on 29 September 2026 and supported for Enterprise and Education until October 2029. 25H2 is also supported, to October 2028.' },
    { question: 'Is the upgrade from 24H2 to 26H2 a full reinstall?', answer: 'No. 24H2, 25H2 and 26H2 share the same core, so 26H2 arrives as a small enablement package that needs one restart.' },
    { question: 'Why isn’t my feature update policy working?', answer: 'Usually an update ring has a feature update deferral above 0 or has feature updates paused. Also check Windows diagnostic data is allowed in Intune and the device isn’t under a safeguard hold.' },
    { question: 'Can I move devices to Windows 11 26H1?', answer: 'No. 26H1 only comes preinstalled on some new devices and isn’t offered as an update from 24H2 or 25H2.' },
  ],
  status: 'published',
  reviewIntervalDays: 30,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (content plan YG3). Dates from the Windows 11 Enterprise and Education lifecycle page (updated 6 Oct 2026). Intune paths, field labels and statuses copied from the Intune feature update pages (Manage, Configure, Rollout options, Monitor; updated 9 Apr 2026) and the update ring settings reference. The enablement package details are from KB5121794. Not lock-out risk: the policy changes the Windows version, never sign-in. Rollback caveat stated honestly: the ring’s Uninstall action applies to feature updates within the uninstall period, but the KB doesn’t describe removing the 26H2 enablement package, so the guide asks readers to test it on a pilot device. Review every 30 days: Intune paths change often.',
}
