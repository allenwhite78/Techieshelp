/**
 * G2: macOS enrolment basics with Intune (deploy). Sources checked 11 Dec 2026 against Microsoft Learn: macOS
 * enrolment guide (BYOD through Company Portal; company-owned through Apple Automated Device Enrollment, DEM or direct
 * enrolment; prerequisites: MDM authority, Apple MDM push certificate, licences, groups, Company Portal), Get an Apple
 * MDM push certificate (Devices → Enrollment → Apple → Apple MDM Push Certificate; I agree; Download your CSR; Apple Push
 * Certificates Portal; organisation Apple ID, monitored by more than one person; valid 365 days, 30-day grace, renew with
 * the same Apple account), Set up a macOS ADE token (Enrollment program tokens → Create; Download your public key; keep
 * the tab open; Apple Business → Management Services → Connect external device management; .p7m token; renew yearly;
 * Download Token invalidates the current token), and Create an Apple ADE enrollment policy for macOS (Enroll with User
 * Affinity; Setup Assistant with modern authentication; Await final configuration; Locked enrollment; Setup Assistant
 * screens; assign the policy or a default policy, or enrolment fails).
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  overview: { title: 'macOS device enrollment guide for Microsoft Intune', url: `${LEARN}/intune/intune-service/enrollment/macos-enroll` },
  push: { title: 'Get an Apple MDM push certificate', url: `${LEARN}/intune/intune-service/enrollment/apple-mdm-push-certificate-get` },
  token: { title: 'Set up a macOS ADE token', url: `${LEARN}/intune/device-enrollment/apple/setup-macos-token` },
  policy: { title: 'Set up Automated Device Enrollment for macOS', url: `${LEARN}/intune/intune-service/enrollment/device-enrollment-program-enroll-macos` },
}

export const intuneMacosEnrolment: GuideSeed = {
  slug: 'intune-macos-enrolment',
  title: 'macOS enrolment basics with Intune',
  summary: 'Get company Macs into Intune automatically: set up the Apple MDM push certificate with a shared organisation Apple ID, connect Apple Business to Intune with an Automated Device Enrollment token, create a user-affinity enrolment policy that people can’t remove, and test with one Mac. Both Apple links need renewing every year.',
  outcome: 'By the end a new company Mac, switched on by its user, enrols in Intune during setup, can’t be un-enrolled, and the yearly certificate and token renewals are on the calendar.',
  inShort: 'To enrol company Macs in Intune, first create an Apple MDM push certificate (Devices → Enrollment → Apple → Apple MDM Push Certificate) with an organisation Apple ID. Then create an enrollment program token from Apple Business, assign your Macs to it in Apple Business, and create a macOS enrolment policy with user affinity, modern authentication and Locked enrollment set to Yes. Assign it to the devices and test. Renew both the certificate and the token every year with the same Apple ID.',
  keyPoints: [
    { point: 'Use an organisation Apple ID with a mailbox several people watch, never a personal one.' },
    { point: 'The push certificate lasts 365 days. Renew it with the same Apple ID, or every Apple device loses management.' },
    { point: 'Automated Device Enrollment (from Apple Business) is the hands-off route for Macs your organisation buys.' },
    { point: 'Set Locked enrollment to Yes so users can’t remove management.' },
    { point: 'A Mac without an assigned enrolment policy fails to enrol, so set a default policy.' },
  ],
  guideType: 'deploy',
  category: 'endpoint',
  vendors: ['microsoft'],
  product: 'Microsoft Intune',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Included with Microsoft Intune; Apple Business is free from Apple',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'Microsoft Intune admin center, Apple Business, macOS (December 2026)',
  licences: 'Microsoft Intune for each user. Macs bought through Apple or an authorised reseller so they appear in Apple Business.',
  roles: [{ role: 'Intune Administrator' }, { role: 'An Apple Business account that can manage device management services' }],
  prerequisites: [
    { item: 'An organisation Apple ID ({{appleId}}) with a monitored shared mailbox.' },
    { item: 'Your organisation in Apple Business, with purchased Macs listed.' },
    { item: 'A test Mac that appears in Apple Business and can be erased.' },
  ],
  blastRadius: 'Macs assigned to the token in Apple Business. Existing Macs aren’t affected until they’re erased and set up again.',
  productionWarning: 'Locked enrollment can’t be undone on a Mac without erasing it. Test the policy on one Mac first.',
  sceneSlug: 'guide-intune-macos',
  variables: [
    { key: 'appleId', label: 'Organisation Apple ID', default: 'apple-admin@contoso.example', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
    { key: 'adeName', label: 'Apple Business connection name', default: 'Contoso Macs', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
    { key: 'policyName', label: 'Enrolment policy name', default: 'macOS - user affinity', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
  ],
  steps: [
    {
      key: 'push',
      title: 'Create the Apple MDM push certificate',
      diagramFocus: ['apple', 'intune'],
      why: 'Intune uses this certificate to talk to Apple devices. Without it, no Mac, iPhone or iPad can be managed.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Intune admin center' }, { item: 'Devices' }, { item: 'Enrollment' }, { item: 'Apple' }, { item: 'Apple MDM Push Certificate' }],
        settings: [
          { setting: 'I agree', value: 'Tick, then Download your CSR' },
          { setting: 'Apple Push Certificates Portal', value: 'Sign in as {{appleId}}, Create a Certificate, upload the CSR, download the .pem' },
          { setting: 'Apple ID', value: '{{appleId}}' },
          { setting: 'Certificate', value: 'Upload the .pem' },
        ],
      },
      watchOut: 'The certificate is valid for 365 days, with a 30-day grace period. Renew it with the same Apple ID.',
      verify: { expected: 'Apple MDM Push Certificate shows as active, with an expiry date a year away.' },
      rollback: 'You can’t usefully remove it once devices depend on it; replace it only by renewing.',
      sources: [S.push, S.overview],
    },
    {
      key: 'token',
      title: 'Connect Apple Business with an enrolment token',
      diagramFocus: ['abm', 'intune'],
      why: 'The token tells Apple which Macs belong to your Intune tenant, so they enrol automatically when switched on.',
      portal: {
        breadcrumb: [{ item: 'Devices' }, { item: 'Enrollment' }, { item: 'Apple' }, { item: 'Enrollment program tokens' }, { item: 'Create' }],
        settings: [
          { setting: 'I agree', value: 'Tick, then Download your public key (keep this tab open)' },
          { setting: 'Apple Business', value: 'Devices → Management Services → Connect external device management; upload the key; download the .p7m token' },
          { setting: 'Apple ID', value: '{{appleId}}' },
          { setting: 'Apple token', value: 'Upload the .p7m, then Create' },
          { setting: 'Name', value: '{{adeName}}' },
        ],
      },
      watchOut: 'Closing the Intune tab invalidates the public key. Don’t select Download Token in Apple Business again unless you’re renewing: it invalidates the token in use.',
      verify: { expected: '{{adeName}} appears under Enrollment program tokens, and its devices sync from Apple.' },
      rollback: 'Delete the token in Intune and the device management service in Apple Business.',
      sources: [S.token],
    },
    {
      key: 'assign-abm',
      title: 'Assign the Macs to Intune in Apple Business',
      diagramFocus: ['abm'],
      why: 'Only Macs assigned to your Intune device management service enrol through it.',
      portal: {
        breadcrumb: [{ item: 'Apple Business' }, { item: 'Devices' }],
        settings: [{ setting: 'Device management service', value: 'The service connected to {{adeName}}' }],
      },
      verify: { expected: 'The test Mac appears under {{adeName}} → Devices in Intune after a sync.' },
      rollback: 'Unassign the Mac in Apple Business.',
      sources: [S.token],
    },
    {
      key: 'policy',
      title: 'Create the enrolment policy',
      diagramFocus: ['intune', 'mac'],
      why: 'The policy sets how the Mac enrols: tied to a user, signing in with Microsoft Entra, and with management locked on.',
      portal: {
        breadcrumb: [{ item: 'Devices' }, { item: 'Enrollment' }, { item: 'macOS' }, { item: 'Enrollment program tokens' }, { item: '{{adeName}}' }, { item: 'Enrollment policies' }, { item: 'Create policy' }],
        settings: [
          { setting: 'Name', value: '{{policyName}}' },
          { setting: 'User affinity', value: 'Enroll with User Affinity' },
          { setting: 'Authentication method', value: 'Setup Assistant with modern authentication' },
          { setting: 'Await final configuration', value: 'Yes' },
          { setting: 'Locked enrollment', value: 'Yes' },
          { setting: 'Setup Assistant screens', value: 'Hide what your users don’t need' },
        ],
      },
      verify: { expected: '{{policyName}} is listed under the token’s enrolment policies.' },
      rollback: 'Delete the policy before any Mac uses it.',
      sources: [S.policy],
    },
    {
      key: 'assign',
      title: 'Assign the policy and make it the default',
      diagramFocus: ['intune', 'mac'],
      why: 'A Mac that’s switched on with no policy assigned fails to enrol. A default policy covers new Macs automatically.',
      portal: {
        breadcrumb: [{ item: 'Enrollment program tokens' }, { item: '{{adeName}}' }],
        settings: [
          { setting: 'Devices', value: 'Select the Macs → Assign policy → {{policyName}}' },
          { setting: 'Set Default Policy', value: '{{policyName}}' },
        ],
      },
      verify: { expected: 'The test Mac shows {{policyName}} as its assigned policy.' },
      rollback: 'Assign a different policy, or clear the default.',
      sources: [S.policy],
    },
    {
      key: 'test',
      title: 'Test with one Mac, and diarise the renewals',
      diagramFocus: ['mac', 'intune'],
      why: 'One real enrolment proves the chain works. Both the certificate and the token expire yearly, and missing either stops management or enrolment.',
      portal: {
        breadcrumb: [{ item: 'Test Mac' }],
        settings: [
          { setting: 'Set up', value: 'Erase, switch on, connect to Wi-Fi, sign in with a work account' },
          { setting: 'Calendar', value: 'Push certificate and ADE token renewal dates, for the shared mailbox owners' },
        ],
      },
      verify: { expected: 'The Mac enrols during setup, shows in Intune with its user, and System Settings doesn’t let the user remove management.' },
      rollback: 'Erase the Mac and fix the policy.',
      sources: [S.push, S.token],
    },
  ],
  goodLooksLike: [
    { item: 'A shared organisation Apple ID owns both the push certificate and the ADE token.' },
    { item: 'Renewal dates for both are in a shared calendar.' },
    { item: 'A default enrolment policy with user affinity, modern authentication and Locked enrollment.' },
    { item: 'New Macs ship straight to people and enrol themselves.' },
  ],
  teardown: 'For a trial: unassign test Macs in Apple Business, delete the enrolment policy and the token in Intune, and remove the device management service in Apple Business. Keep the push certificate if any Apple device is managed.',
  related: {
    tools: ['intune-compliance-baseline', 'security-policy-generator'],
    walkthroughs: ['intune-compliance-conditional-access'],
    articles: ['intune-compliance-policies-guide'],
    guides: ['intune-windows-autopilot', 'intune-app-protection-policies'],
  },
  nextSteps: [
    { label: 'Windows Autopilot with Intune', href: '/guides/intune-windows-autopilot' },
    { label: 'iOS and Android app protection policies', href: '/guides/intune-app-protection-policies' },
  ],
  faqs: [
    { question: 'How do I enrol company Macs in Intune automatically?', answer: 'Use Apple Automated Device Enrollment: connect Apple Business to Intune with an enrollment program token, assign the Macs to it, and assign a macOS enrolment policy.' },
    { question: 'Which Apple ID should I use for Intune?', answer: 'An organisation Apple ID whose mailbox is monitored by more than one person. Avoid personal Apple IDs.' },
    { question: 'How long does the Apple MDM push certificate last?', answer: '365 days, with a 30-day grace period. Renew it with the same Apple account you created it with.' },
    { question: 'What does Locked enrollment do?', answer: 'It stops users removing management from the Mac. It can’t be changed after enrolment without erasing the Mac.' },
    { question: 'Why did my Mac fail to enrol?', answer: 'A common cause is that no enrolment policy was assigned to it when it was switched on. Assign one, or set a default policy on the token.' },
  ],
  status: 'published',
  reviewNotes: 'Written 11 Dec 2026 from Microsoft Learn: macOS enrolment guide (methods, prerequisites), Apple MDM push certificate (path, steps, Apple ID advice, 365 days, grace period, same Apple ID), macOS ADE token (paths in Intune and Apple Business, warnings, yearly renewal) and the macOS ADE enrolment policy (settings, assignment, default policy, failure without a policy). Apple Business is named as Learn now names it.',
}
