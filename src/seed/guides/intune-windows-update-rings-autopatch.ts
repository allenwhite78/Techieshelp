/**
 * G2: Windows update rings and Autopatch (operate). Sources checked 10 Dec 2026 against Microsoft Learn: Configure
 * Windows update rings in Intune (Devices → By platform → Windows → Manage updates → Windows updates → Update rings →
 * Create profile; assign to device groups; Delete/Pause/Resume/Extend/Uninstall; don't assign custom rings to
 * Autopatch-managed devices) and Windows update ring settings reference (labels and ranges for product updates,
 * drivers, deferrals 0–30 / 0–365, Windows 11 upgrade, uninstall period 2–60, automatic update behaviour, deadlines
 * 0–30, grace period 0–7, quality deadline 0 or 1 and grace 1 or 2 recommended, auto reboot before deadline).
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  rings: { title: 'Configure Windows update rings in Intune', url: `${LEARN}/intune/intune-service/protect/windows-10-update-rings` },
  settings: { title: 'Windows update ring settings reference', url: `${LEARN}/intune/device-updates/windows/ref-update-ring-settings` },
}

export const intuneWindowsUpdateRingsAutopatch: GuideSeed = {
  slug: 'intune-windows-update-rings-autopatch',
  title: 'Windows update rings and Autopatch',
  summary: 'Keep Windows devices patched without surprising anyone: a small pilot ring that gets quality updates first, a broad ring a few days behind, deadlines that make sure updates actually install, and a clear rule about when to use Windows Autopatch instead of your own rings.',
  outcome: 'By the end you have a pilot and a broad update ring assigned to device groups, with deadlines that keep devices current, and you know how to pause a ring if an update causes trouble.',
  inShort: 'To manage Windows updates with Intune, go to Devices → By platform → Windows → Manage updates → Windows updates → Update rings and create a pilot ring (short or no quality update deferral) and a broad ring (a few days’ deferral), both with deadline settings: Microsoft recommends a quality update deadline of 0 or 1 day and a grace period of 1 or 2 days. Assign rings to device groups. If devices are managed by Windows Autopatch, don’t assign your own rings to them.',
  keyPoints: [
    { point: 'Two or more rings let a small pilot find problems before everyone gets an update.' },
    { point: 'Deadlines are what make updates actually install: Microsoft recommends a quality deadline of 0 or 1 day with a 1 or 2 day grace period.' },
    { point: 'Assign rings to device groups, so they apply before anyone signs in.' },
    { point: 'If an update causes trouble, pause the ring rather than deleting it.' },
    { point: 'Windows Autopatch creates and maintains its own rings: don’t assign custom rings to Autopatch devices.' },
  ],
  guideType: 'operate',
  category: 'endpoint',
  vendors: ['microsoft'],
  product: 'Microsoft Intune',
  difficulty: 'beginner',
  timeMinutes: 40,
  costNote: 'Included with Microsoft Intune; Windows Autopatch has its own licensing requirements',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'Microsoft Intune admin center, Windows 10 and 11 (December 2026)',
  licences: 'Microsoft Intune for the devices.',
  roles: [{ role: 'Policy and Profile Manager (or Intune Administrator) in Intune' }],
  prerequisites: [
    { item: 'Windows devices enrolled in Intune.' },
    { item: 'Two device groups: a pilot (IT and a few volunteers from each team), {{pilotGroup}}, and everyone else, {{broadGroup}}.' },
    { item: 'A decision on whether these devices use your own rings or Windows Autopatch.' },
  ],
  blastRadius: 'Controls when Windows updates install and when devices restart for every device in the assigned groups.',
  productionWarning: 'Deadlines force restarts once the grace period ends. Tell users before turning them on, and keep the broad ring a few days behind the pilot.',
  sceneSlug: 'guide-update-rings',
  variables: [
    { key: 'pilotGroup', label: 'Pilot device group', default: 'Updates - Pilot devices', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
    { key: 'broadGroup', label: 'Broad device group', default: 'Updates - Broad devices', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
    { key: 'broadDeferral', label: 'Broad ring quality deferral (days)', default: '5', pattern: '^([0-9]|[12][0-9]|30)$', help: '0 to 30.' },
  ],
  steps: [
    {
      key: 'autopatch',
      title: 'Decide: your own rings or Windows Autopatch',
      diagramFocus: ['devices'],
      why: 'Windows Autopatch creates and maintains its own rings and policies. Mixing your rings with Autopatch on the same devices causes conflicts.',
      portal: {
        settings: [
          { setting: 'Devices managed by Windows Autopatch', value: 'Don’t assign custom update rings to them' },
          { setting: 'Everything else', value: 'Use the rings in this guide' },
        ],
      },
      verify: { expected: 'You know which devices get your rings, and none of them are Autopatch-managed.' },
      rollback: 'Nothing to undo: this step is planning only.',
      local: true,
      sources: [S.rings],
    },
    {
      key: 'pilot',
      title: 'Create the pilot ring',
      diagramFocus: ['pilot'],
      why: 'The pilot gets quality updates first, so IT and a few volunteers find problems before everyone else.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Intune admin center' }, { item: 'Devices' }, { item: 'By platform' }, { item: 'Windows' }, { item: 'Manage updates' }, { item: 'Windows updates' }, { item: 'Update rings' }, { item: 'Create profile' }],
        settings: [
          { setting: 'Name', value: 'Ring - Pilot' },
          { setting: 'Microsoft product updates', value: 'Allow' },
          { setting: 'Windows drivers', value: 'Allow' },
          { setting: 'Quality update deferral period (days)', value: '0' },
          { setting: 'Feature update deferral period (days)', value: 'Your choice (0–365)' },
          { setting: 'Automatic update behavior', value: 'Auto install at maintenance time' },
        ],
      },
      verify: { expected: 'Ring - Pilot is listed under Update rings.' },
      rollback: 'Delete the ring before it’s assigned.',
      sources: [S.rings, S.settings],
    },
    {
      key: 'deadlines',
      title: 'Add deadlines so updates actually install',
      diagramFocus: ['pilot', 'broad'],
      why: 'Without deadlines, users can postpone updates indefinitely. Microsoft recommends a quality update deadline of 0 or 1 day and a grace period of 1 or 2 days to keep devices secure.',
      portal: {
        breadcrumb: [{ item: 'Ring - Pilot' }, { item: 'Update ring settings' }, { item: 'Use deadline settings' }],
        settings: [
          { setting: 'Deadline for quality updates', value: '1' },
          { setting: 'Deadline for feature updates', value: 'Your choice (0–30)' },
          { setting: 'Grace period', value: '2' },
          { setting: 'Auto reboot before deadline', value: 'Yes', note: 'Restarts when the device isn’t in use' },
        ],
      },
      verify: { expected: 'The deadline settings show the values above.' },
      rollback: 'Turn off Use deadline settings (users can then postpone updates again).',
      sources: [S.settings],
    },
    {
      key: 'assign-pilot',
      title: 'Assign the pilot ring to the pilot device group',
      diagramFocus: ['pilot', 'devices'],
      why: 'Assigning to device groups means the ring applies even before anyone signs in.',
      portal: {
        breadcrumb: [{ item: 'Ring - Pilot' }, { item: 'Assignments' }],
        settings: [
          { setting: '+ Select groups to include', value: '{{pilotGroup}}' },
          { setting: '+ Select groups to exclude', value: '{{broadGroup}} (so a device is only in one ring)' },
        ],
      },
      verify: { expected: 'The ring is assigned to {{pilotGroup}} and shows pilot devices checking in.' },
      rollback: 'Remove the group from Assignments.',
      sources: [S.rings],
    },
    {
      key: 'broad',
      title: 'Create the broad ring a few days behind',
      diagramFocus: ['broad'],
      why: 'The broad ring uses the same settings with a short quality deferral, giving the pilot a few days to spot problems.',
      portal: {
        breadcrumb: [{ item: 'Update rings' }, { item: 'Create profile' }],
        settings: [
          { setting: 'Name', value: 'Ring - Broad' },
          { setting: 'Quality update deferral period (days)', value: '{{broadDeferral}}' },
          { setting: 'Deadlines', value: 'As the pilot ring' },
          { setting: 'Assignments', value: 'Include {{broadGroup}}, exclude {{pilotGroup}}' },
        ],
      },
      verify: { expected: 'Ring - Broad is assigned to {{broadGroup}} with a {{broadDeferral}}-day quality deferral.' },
      rollback: 'Remove the assignment or delete the ring.',
      sources: [S.rings, S.settings],
    },
    {
      key: 'pause',
      title: 'Know how to stop a bad update',
      diagramFocus: ['broad'],
      why: 'If the pilot finds a problem, pausing the broad ring stops the update reaching everyone while you investigate.',
      portal: {
        breadcrumb: [{ item: 'Update rings' }, { item: 'Ring - Broad' }],
        settings: [
          { setting: 'Pause', value: 'Quality or feature updates, while you investigate' },
          { setting: 'Resume / Extend', value: 'When fixed, or if you need longer' },
          { setting: 'Uninstall', value: 'Removes the latest update where it’s still possible' },
        ],
      },
      watchOut: 'Deleting a ring doesn’t undo settings already applied to devices. Pause instead.',
      verify: { expected: 'Everyone who manages updates knows where Pause is, and when to use it.' },
      rollback: 'Resume the ring.',
      sources: [S.rings],
    },
    {
      key: 'monthly',
      title: 'Run the monthly rhythm',
      diagramFocus: ['pilot', 'broad'],
      why: 'Quality updates arrive monthly. A short check after each release keeps the rings working for you.',
      portal: {
        settings: [
          { setting: 'Day 0–2', value: 'Pilot installs; watch for problems and helpdesk tickets' },
          { setting: 'Day {{broadDeferral}}', value: 'Broad ring starts, unless you paused it' },
          { setting: 'End of month', value: 'Check for devices that haven’t updated' },
        ],
      },
      verify: { expected: 'A named owner checks the pilot after each monthly release.' },
      rollback: 'Nothing to undo.',
      local: true,
      sources: [S.rings, S.settings],
    },
  ],
  goodLooksLike: [
    { item: 'Every Windows device is in exactly one ring (or managed by Autopatch, not both).' },
    { item: 'Rings are assigned to device groups, with the pilot a few days ahead of everyone else.' },
    { item: 'Quality update deadlines of 0–1 days with a 1–2 day grace period.' },
    { item: 'Someone checks the pilot each month and knows how to pause.' },
  ],
  related: {
    tools: ['intune-compliance-baseline', 'windows11-readiness', 'gpo-intune-mapper'],
    walkthroughs: ['intune-compliance-conditional-access'],
    articles: ['windows-11-readiness-and-autopilot', 'intune-compliance-policies-guide'],
    cheatSheets: ['graph-powershell-m365'],
    guides: ['intune-bitlocker', 'defender-antivirus-asr-baseline'],
  },
  nextSteps: [
    { label: 'Windows 11 & Autopilot Readiness Checker', href: '/apps/windows11-readiness' },
    { label: 'Defender Antivirus and ASR rules baseline', href: '/guides/defender-antivirus-asr-baseline' },
    { label: 'BitLocker with Intune', href: '/guides/intune-bitlocker' },
  ],
  faqs: [
    { question: 'How many update rings do I need?', answer: 'At least two: a small pilot that gets updates first and a broad ring a few days behind. Larger organisations often add a middle ring.' },
    { question: 'What deadline should I set for quality updates?', answer: 'Microsoft recommends 0 or 1 day, with a grace period of 1 or 2 days, to keep devices secure.' },
    { question: 'Should update rings go to user or device groups?', answer: 'Device groups, so the policy applies before a user signs in.' },
    { question: 'Can I use update rings with Windows Autopatch?', answer: 'Not on the same devices. Autopatch creates and maintains its own rings, so don’t assign custom rings to Autopatch-managed devices.' },
    { question: 'What if an update breaks something?', answer: 'Pause the ring’s quality or feature updates while you investigate; resume when it’s fixed. Uninstall can remove the latest update where that’s still possible.' },
  ],
  status: 'published',
  reviewNotes: 'Written 10 Dec 2026 from Microsoft Learn: update rings page (portal path, create flow, include/exclude groups, device groups recommended, five actions with Delete behaviour, don’t assign custom rings to Autopatch devices) and the settings reference (labels, ranges, automatic update options, deadline and grace recommendations, auto reboot behaviour). The pilot/broad ring design and the example values (0-day pilot, 5-day broad) are our own advice within those ranges.',
}
