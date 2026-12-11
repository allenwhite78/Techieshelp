/**
 * G2: Windows Autopilot with Intune (deploy). Sources checked 11 Dec 2026 against Microsoft Learn, the Windows
 * Autopilot user-driven Microsoft Entra join tutorial: the workflow (automatic enrolment, allow Entra join, register
 * devices, device group, ESP, profile, optional user assignment, deploy), automatic enrolment (Entra ID → Mobility
 * (MDM and WIP) → Microsoft Intune → MDM user scope All/Some), the device group (Dynamic Device rule
 * (device.devicePhysicalIDs -any (_ -startsWith "[ZTDid]"))), the ESP (Devices → Windows → Enrollment → Enrollment
 * Status Page; recommended settings), the deployment profile (Deployment Profiles → Create Profile → Windows PC;
 * OOBE settings), and device registration (OEM/partner preferred; hardware hash import via Windows Autopilot devices →
 * Import, Sync once every 10 minutes; Entra registered or MDM-only devices must be removed first).
 */
import type { GuideSeed } from '.'

const AP = 'https://learn.microsoft.com/en-us/autopilot'
const S = {
  workflow: { title: 'Windows Autopilot user-driven Microsoft Entra join: workflow', url: `${AP}/tutorial/user-driven/azure-ad-join-workflow` },
  enrol: { title: 'Set up Windows automatic Intune enrollment', url: `${AP}/tutorial/user-driven/azure-ad-join-automatic-enrollment` },
  register: { title: 'Register devices as Windows Autopilot devices', url: `${AP}/tutorial/user-driven/azure-ad-join-register-device` },
  group: { title: 'Create a device group', url: `${AP}/tutorial/user-driven/azure-ad-join-device-group` },
  esp: { title: 'Configure and assign the Windows Autopilot Enrollment Status Page', url: `${AP}/tutorial/user-driven/azure-ad-join-esp` },
  profile: { title: 'Create and assign a Windows Autopilot profile', url: `${AP}/tutorial/user-driven/azure-ad-join-autopilot-profile` },
  licence: { title: 'Set up automatic enrollment for Windows devices', url: 'https://learn.microsoft.com/en-us/intune/device-enrollment/windows/enable-automatic-mdm' },
}

export const intuneWindowsAutopilot: GuideSeed = {
  slug: 'intune-windows-autopilot',
  title: 'Windows Autopilot with Intune',
  summary: 'Ship new Windows laptops straight to people and have them set themselves up: Microsoft Entra join, Intune enrolment, apps and policies, with no imaging. Turn on automatic enrolment, register the devices, group them, add an Enrollment Status Page and a user-driven deployment profile, then test with one laptop.',
  outcome: 'By the end a registered laptop, switched on by its user, joins Microsoft Entra ID, enrols in Intune and installs its apps and policies before the user reaches the desktop, as a standard user.',
  inShort: 'To set up Windows Autopilot, turn on Intune automatic enrolment, register devices (ideally by your OEM or reseller, or by importing hardware hashes), and create a Dynamic Device group with the rule (device.devicePhysicalIDs -any (_ -startsWith "[ZTDid]")). Then create an Enrollment Status Page and a user-driven, Microsoft Entra joined deployment profile under Devices → Windows → Enrollment, assign both to the group, and test on one device.',
  keyPoints: [
    { point: 'Have your OEM or reseller register devices: Microsoft calls it the preferred and most secure way.' },
    { point: 'One Dynamic Device group catches every Autopilot device automatically.' },
    { point: 'The Enrollment Status Page holds users until apps and policies are installed.' },
    { point: 'Make users standard users, not local administrators, in the profile.' },
    { point: 'A registered device isn’t enrolled in Intune until Autopilot runs on it the first time.' },
  ],
  guideType: 'deploy',
  category: 'endpoint',
  vendors: ['microsoft'],
  product: 'Windows Autopilot',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Included with Microsoft Intune and Microsoft Entra ID P1 or P2 (needed for automatic enrolment)',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'Microsoft Intune admin center, Windows 11 and Windows 10 (December 2026)',
  licences: 'Microsoft Intune, and Microsoft Entra ID P1 or P2 for automatic enrolment.',
  roles: [{ role: 'Intune Administrator' }, { role: 'A Microsoft Entra administrator who can change Mobility (MDM and WIP) settings, for automatic enrolment' }],
  prerequisites: [
    { item: 'Users are allowed to join devices to Microsoft Entra ID (Entra ID → Devices → Device settings).' },
    { item: 'A test laptop, factory reset, that isn’t already Entra registered or enrolled in Intune.' },
    { item: 'Your required apps and policies assigned to the device group or to users.' },
  ],
  blastRadius: 'New or reset devices registered for Autopilot. Existing devices aren’t changed until they’re reset.',
  productionWarning: 'Don’t register devices that are already Microsoft Entra registered or enrolled in Intune as MDM-only: remove them from Intune and Entra ID first.',
  sceneSlug: 'guide-autopilot',
  variables: [
    { key: 'groupName', label: 'Autopilot device group', default: 'Autopilot devices', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
    { key: 'profileName', label: 'Deployment profile name', default: 'Autopilot - user-driven', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
  ],
  steps: [
    {
      key: 'enrol',
      title: 'Turn on automatic enrolment',
      diagramFocus: ['entra', 'intune'],
      why: 'Devices that join Microsoft Entra ID during set-up are then enrolled in Intune automatically.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra ID' }, { item: 'Mobility (MDM and WIP)' }, { item: 'Microsoft Intune' }],
        settings: [{ setting: 'MDM user scope', value: 'All, or Some with your user groups' }],
      },
      verify: { expected: 'MDM user scope includes the people who’ll get Autopilot devices.' },
      rollback: 'Set MDM user scope back to its previous value.',
      sources: [S.enrol, S.workflow, S.licence],
    },
    {
      key: 'group',
      title: 'Create a group for all Autopilot devices',
      diagramFocus: ['group'],
      why: 'Every registered Autopilot device has a ZTDid, so this dynamic rule adds them automatically. The profile and ESP are assigned to it.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Intune admin center' }, { item: 'Groups' }, { item: 'New group' }],
        settings: [
          { setting: 'Group type', value: 'Security' },
          { setting: 'Group name', value: '{{groupName}}' },
          { setting: 'Membership type', value: 'Dynamic Device' },
          { setting: 'Rule syntax', value: '(device.devicePhysicalIDs -any (_ -startsWith "[ZTDid]"))' },
        ],
      },
      verify: { expected: '{{groupName}} exists with the dynamic rule. Registered devices appear in it a few minutes after import.' },
      rollback: 'Delete the group.',
      sources: [S.group],
    },
    {
      key: 'register',
      title: 'Register the devices',
      diagramFocus: ['device', 'intune'],
      why: 'Autopilot only recognises devices whose hardware hash is registered to your tenant.',
      portal: {
        breadcrumb: [{ item: 'Devices' }, { item: 'Windows' }, { item: 'Enrollment' }, { item: 'Windows Autopilot' }, { item: 'Devices' }, { item: 'Import' }],
        settings: [
          { setting: 'New devices', value: 'Ask your OEM or reseller to register them to your tenant (preferred)' },
          { setting: 'Existing or test devices', value: 'Import the hardware hash CSV, then select Sync and Refresh' },
        ],
      },
      watchOut: 'Sync can only run once every 10 minutes, and an import can take several minutes.',
      verify: { expected: 'The test laptop appears in Windows Autopilot devices, and then in {{groupName}}.' },
      rollback: 'Deregister the device from Windows Autopilot devices.',
      sources: [S.register],
    },
    {
      key: 'esp',
      title: 'Create the Enrollment Status Page',
      diagramFocus: ['intune', 'device'],
      why: 'The ESP shows progress and holds the user until apps and policies are installed, so they don’t start work on a half-configured laptop.',
      portal: {
        breadcrumb: [{ item: 'Devices' }, { item: 'Windows' }, { item: 'Enrollment' }, { item: 'Enrollment Status Page' }, { item: 'Create' }],
        settings: [
          { setting: 'Show app and profile configuration progress', value: 'Yes' },
          { setting: 'Show an error when installation takes longer than specified number of minutes', value: '60 (more if your apps are large)' },
          { setting: 'Turn on log collection and diagnostics page for end users', value: 'Yes' },
          { setting: 'Block device use until all apps and profiles are installed', value: 'Yes' },
          { setting: 'Assignments', value: '{{groupName}}' },
        ],
      },
      verify: { expected: 'The ESP is listed and assigned to {{groupName}}.' },
      rollback: 'Remove the assignment or delete the ESP.',
      sources: [S.esp],
    },
    {
      key: 'profile',
      title: 'Create the deployment profile',
      diagramFocus: ['intune', 'device'],
      why: 'The profile tells a device how to set itself up: user-driven, Entra joined, with set-up screens hidden and the user as a standard user.',
      portal: {
        breadcrumb: [{ item: 'Devices' }, { item: 'Windows' }, { item: 'Enrollment' }, { item: 'Deployment Profiles' }, { item: 'Create Profile' }, { item: 'Windows PC' }],
        settings: [
          { setting: 'Name', value: '{{profileName}}' },
          { setting: 'Convert all targeted devices to Autopilot', value: 'Yes' },
          { setting: 'Deployment mode', value: 'User-driven' },
          { setting: 'Join to Microsoft Entra ID as', value: 'Microsoft Entra joined' },
          { setting: 'Microsoft Software License Terms', value: 'Hide' },
          { setting: 'Privacy settings', value: 'Hide' },
          { setting: 'Hide change account options', value: 'Hide' },
          { setting: 'User account type', value: 'Standard' },
          { setting: 'Assignments (Included groups)', value: '{{groupName}}' },
        ],
      },
      verify: { expected: 'In Windows Autopilot devices, the test laptop shows the profile as assigned.' },
      rollback: 'Remove the assignment or delete the profile.',
      sources: [S.profile],
    },
    {
      key: 'test',
      title: 'Test with one laptop',
      diagramFocus: ['device', 'entra', 'intune'],
      why: 'One end-to-end run proves the profile, ESP and apps work together before laptops ship to people.',
      portal: {
        breadcrumb: [{ item: 'Test laptop' }],
        settings: [
          { setting: 'Start', value: 'Switch on, connect to the network, sign in with a work account' },
          { setting: 'Watch', value: 'The ESP shows device and account set-up, then the desktop' },
        ],
      },
      verify: { expected: 'The laptop is Microsoft Entra joined, appears in Intune as compliant, has its apps, and the user isn’t a local administrator.' },
      rollback: 'Reset the laptop and try again after fixing the profile or apps.',
      sources: [S.workflow],
    },
  ],
  goodLooksLike: [
    { item: 'New devices registered by the OEM or reseller, straight into your tenant.' },
    { item: 'One dynamic Autopilot device group with the profile and ESP assigned.' },
    { item: 'Users are standard users, and the ESP blocks use until set-up finishes.' },
    { item: 'A test device checked end to end after every change to apps or policies.' },
  ],
  teardown: 'For a trial: remove the profile and ESP assignments, delete the profile and ESP, and deregister test devices from Windows Autopilot devices. Delete the device group last.',
  related: {
    tools: ['windows11-readiness', 'gpo-intune-mapper', 'intune-compliance-baseline'],
    walkthroughs: ['intune-compliance-conditional-access'],
    articles: ['windows-11-readiness-and-autopilot', 'group-policy-to-intune-migration'],
    guides: ['intune-bitlocker', 'intune-windows-laps', 'intune-windows-update-rings-autopatch'],
  },
  nextSteps: [
    { label: 'BitLocker with Intune', href: '/guides/intune-bitlocker' },
    { label: 'Windows LAPS with Intune', href: '/guides/intune-windows-laps' },
  ],
  faqs: [
    { question: 'How do I set up Windows Autopilot?', answer: 'Turn on Intune automatic enrolment, register devices, create a dynamic group of Autopilot devices, then create and assign an Enrollment Status Page and a deployment profile, and test on one device.' },
    { question: 'What is the dynamic group rule for Autopilot devices?', answer: '(device.devicePhysicalIDs -any (_ -startsWith "[ZTDid]")) with membership type Dynamic Device.' },
    { question: 'How do devices get registered for Autopilot?', answer: 'Preferably by your OEM or reseller. You can also import hardware hashes as a CSV under Windows Autopilot devices → Import, mainly for small numbers, testing or emergencies.' },
    { question: 'Should Autopilot users be local administrators?', answer: 'No. Set User account type to Standard in the deployment profile.' },
    { question: 'Why isn’t my Autopilot device in Intune yet?', answer: 'A registered device isn’t enrolled in Intune until Autopilot runs on it for the first time.' },
  ],
  status: 'published',
  reviewNotes: 'Written 11 Dec 2026 from the Microsoft Learn Autopilot user-driven Entra join tutorial pages (workflow, automatic enrolment, device group rule, ESP settings, profile settings, registration and import). The hardware-hash script isn’t reproduced: the registration page links to Microsoft’s own instructions. Entra ID P1 or P2 for automatic enrolment is from the Intune Windows enrolment page.',
}
