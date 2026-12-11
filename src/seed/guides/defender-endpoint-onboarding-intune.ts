/**
 * G2: Defender for Endpoint onboarding with Intune (deploy). Sources checked 11 Dec 2026 against Microsoft Learn:
 * Configure Microsoft Defender for Endpoint in Intune (Endpoint security → Defender for Endpoint, Connection status;
 * Defender portal System → Settings → Endpoints → General → Advanced features → Intune connection On → Save
 * preferences; up to 15 minutes; roles Endpoint Security Manager and Security Administrator; Endpoint security →
 * Endpoint detection and response, EDR Onboarding Status, Deploy preconfigured policy, or Create Policy with
 * "Defender for Endpoint client configuration package type" = Auto from connector and Sample Sharing) and Onboard
 * Windows devices using Mobile Device Management tools (devices enrolled in Intune; run a detection test; offboarding
 * package, Offboard package type, packages expire after seven days, don't assign onboarding and offboarding together).
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  connect: { title: 'Configure Microsoft Defender for Endpoint in Intune', url: `${LEARN}/intune/intune-service/protect/advanced-threat-protection-configure` },
  mdm: { title: 'Onboard Windows devices using Mobile Device Management tools', url: `${LEARN}/defender-endpoint/configure-endpoints-mdm` },
  test: { title: 'Run a detection test on a device recently onboarded to Defender for Endpoint', url: `${LEARN}/defender-endpoint/run-detection-test` },
}

export const defenderEndpointOnboardingIntune: GuideSeed = {
  slug: 'defender-endpoint-onboarding-intune',
  title: 'Defender for Endpoint onboarding with Intune',
  summary: 'Get Windows devices reporting to Microsoft Defender for Endpoint by connecting Defender to Intune and deploying an endpoint detection and response (EDR) onboarding policy: pilot group first, check the onboarding status and run Microsoft’s detection test, then widen it.',
  outcome: 'By the end every Windows device enrolled in Intune is onboarded to Defender for Endpoint, so alerts, device timelines and response actions work for them.',
  inShort: 'To onboard Windows devices to Defender for Endpoint with Intune, turn on Intune connection in the Microsoft Defender portal (System → Settings → Endpoints → Advanced features), then in the Intune admin center go to Endpoint security → Endpoint detection and response and create a Windows EDR policy with the package type Auto from connector. Assign it to a pilot group, check the EDR Onboarding Status tab and run a detection test, then assign it to all devices.',
  keyPoints: [
    { point: 'Connect Defender for Endpoint and Intune first: Intune connection On in the Defender portal.' },
    { point: 'Use “Auto from connector” so Intune supplies the onboarding package for you.' },
    { point: 'Onboarding only reaches devices enrolled in Intune.' },
    { point: 'Check the EDR Onboarding Status tab, then run Microsoft’s detection test on a pilot device.' },
    { point: 'Never assign onboarding and offboarding policies to the same device.' },
  ],
  guideType: 'deploy',
  category: 'endpoint-security',
  vendors: ['microsoft'],
  product: 'Microsoft Defender for Endpoint',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'Needs Defender for Endpoint and Intune licences; check what your subscription includes',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Microsoft Intune admin center, Microsoft Defender portal, Windows 10 and 11 enrolled in Intune (December 2026)',
  licences: 'Microsoft Defender for Endpoint and Microsoft Intune for each device’s user.',
  roles: [{ role: 'Endpoint Security Manager in Intune' }, { role: 'Security Administrator in Microsoft Entra ID (to turn on the Intune connection in the Defender portal)' }],
  prerequisites: [
    { item: 'Windows devices enrolled in Intune.' },
    { item: 'A pilot device group, for example {{pilotGroup}}, with a few IT devices in it.' },
  ],
  blastRadius: 'Devices in the assigned group. Onboarding adds reporting; it doesn’t change what users can do.',
  sceneSlug: 'guide-mde-onboarding',
  variables: [
    { key: 'pilotGroup', label: 'Pilot device group', default: 'MDE pilot devices', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
    { key: 'policyName', label: 'EDR policy name', default: 'EDR - onboard Windows', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
  ],
  steps: [
    {
      key: 'status',
      title: 'Check whether Defender and Intune are already connected',
      diagramFocus: ['intune'],
      why: 'The connection lets Intune fetch the onboarding package automatically. If it’s already enabled, skip the next step.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Intune admin center' }, { item: 'Endpoint security' }, { item: 'Defender for Endpoint' }],
        settings: [{ setting: 'Connection status', value: 'Enabled, or Unavailable' }],
      },
      verify: { expected: 'You know whether Connection status is Enabled.' },
      rollback: 'Nothing to undo.',
      sources: [S.connect],
    },
    {
      key: 'connect',
      title: 'Turn on the Intune connection in the Defender portal',
      diagramFocus: ['defender', 'intune'],
      why: 'Without it, Intune can’t get the onboarding package or share device information with Defender.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Defender portal' }, { item: 'System' }, { item: 'Settings' }, { item: 'Endpoints' }, { item: 'General' }, { item: 'Advanced features' }],
        settings: [
          { setting: 'Intune connection', value: 'On' },
          { setting: 'Save preferences', value: 'Select it' },
        ],
      },
      verify: { expected: 'Back in Intune, Endpoint security → Defender for Endpoint shows Connection status: Enabled (allow up to 15 minutes).' },
      rollback: 'Turn Intune connection off and save.',
      sources: [S.connect],
    },
    {
      key: 'policy',
      title: 'Create the EDR onboarding policy for a pilot',
      diagramFocus: ['intune', 'devices'],
      why: 'The EDR policy delivers the onboarding package to devices. “Auto from connector” means you never handle the package yourself.',
      portal: {
        breadcrumb: [{ item: 'Endpoint security' }, { item: 'Endpoint detection and response' }, { item: 'Create Policy' }],
        settings: [
          { setting: 'Platform', value: 'Windows' },
          { setting: 'Profile', value: 'Endpoint detection and response' },
          { setting: 'Name', value: '{{policyName}}' },
          { setting: 'Defender for Endpoint client configuration package type', value: 'Auto from connector' },
          { setting: 'Sample Sharing', value: 'Your organisation’s choice' },
          { setting: 'Assignments', value: '{{pilotGroup}}' },
        ],
      },
      watchOut: 'The EDR Onboarding Status tab also offers “Deploy preconfigured policy”, a quicker way to the same result.',
      verify: { expected: '{{policyName}} is listed under Endpoint detection and response, assigned to {{pilotGroup}}.' },
      rollback: 'Remove the assignment. To take devices out of Defender, use the offboarding steps under Tidy up.',
      sources: [S.connect],
    },
    {
      key: 'verify',
      title: 'Check the pilot devices onboarded',
      diagramFocus: ['devices', 'defender'],
      why: 'Confirm the devices report to Defender before you widen the policy.',
      portal: {
        breadcrumb: [{ item: 'Endpoint security' }, { item: 'Endpoint detection and response' }, { item: 'EDR Onboarding Status' }],
        settings: [
          { setting: 'Onboarding status', value: 'Pilot devices show as onboarded' },
          { setting: 'Detection test', value: 'Run Microsoft’s detection test on one pilot device' },
        ],
      },
      verify: { expected: 'The pilot devices show as onboarded, and the detection test raises an alert in the Defender portal.' },
      rollback: 'Nothing to undo.',
      sources: [S.connect, S.mdm, S.test],
    },
    {
      key: 'widen',
      title: 'Assign the policy to all Windows devices',
      diagramFocus: ['intune', 'devices'],
      why: 'Every Windows device you manage should report to Defender, so nothing is invisible during an incident.',
      portal: {
        breadcrumb: [{ item: 'Endpoint detection and response' }, { item: '{{policyName}}' }, { item: 'Assignments' }],
        settings: [{ setting: 'Included groups', value: 'All devices (or your Windows device groups)' }],
      },
      verify: { expected: 'EDR Onboarding Status shows your Windows devices as onboarded over the following days.' },
      rollback: 'Narrow the assignment back to {{pilotGroup}}.',
      sources: [S.connect],
    },
  ],
  goodLooksLike: [
    { item: 'Defender for Endpoint and Intune connected (Connection status: Enabled).' },
    { item: 'One EDR onboarding policy using Auto from connector, assigned to all Windows devices.' },
    { item: 'Onboarding status checked, and a detection test run on a pilot device.' },
    { item: 'No device has both onboarding and offboarding policies.' },
  ],
  teardown: 'To offboard devices: in the Defender portal open the Offboarding page, choose Windows 10 and Windows 11 and Mobile Device Management / Microsoft Intune, and download the package (it expires after seven days). In Intune, create an Endpoint detection and response policy with the package type Offboard and paste the package contents into Offboarding (Device). Remove the onboarding policy from those devices first: never assign both.',
  related: {
    tools: ['intune-compliance-baseline', 'windows-event-id-lookup', 'log-query-translator'],
    walkthroughs: ['edr-detect-contain-remediate'],
    articles: ['incident-response-first-hour-m365-phishing-ransomware'],
    cheatSheets: ['kql'],
    guides: ['defender-antivirus-asr-baseline', 'intune-bitlocker'],
  },
  nextSteps: [
    { label: 'Defender Antivirus and ASR rules baseline', href: '/guides/defender-antivirus-asr-baseline' },
    { label: 'EDR: detect, contain, remediate (walkthrough)', href: '/walkthroughs/edr-detect-contain-remediate' },
  ],
  faqs: [
    { question: 'How do I onboard devices to Defender for Endpoint with Intune?', answer: 'Turn on the Intune connection in the Defender portal, then create a Windows Endpoint detection and response policy in Intune with the package type Auto from connector and assign it to your devices.' },
    { question: 'Where is the Intune connection setting in Defender?', answer: 'In the Microsoft Defender portal under System → Settings → Endpoints → General → Advanced features. Turn Intune connection on and save.' },
    { question: 'How do I check a device is onboarded?', answer: 'Look at the EDR Onboarding Status tab under Endpoint security → Endpoint detection and response in Intune, and run Microsoft’s detection test on the device.' },
    { question: 'How do I offboard a device managed by Intune?', answer: 'Download an offboarding package from the Defender portal and deploy it with an EDR policy set to Offboard, after removing the onboarding policy from that device.' },
  ],
  status: 'published',
  reviewNotes: 'Written 11 Dec 2026 from Microsoft Learn: Configure Defender for Endpoint in Intune (connection path, toggle, 15 minutes, roles, EDR policy settings, onboarding status) and the MDM onboarding page (enrolment prerequisite, detection test, offboarding steps). Licensing named in general terms only.',
}
