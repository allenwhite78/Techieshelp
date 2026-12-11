/**
 * G2: iOS and Android app protection (MAM) policies (baseline). Sources checked 11 Dec 2026 against Microsoft Learn:
 * App protection policies overview / how to create them (Apps → Protection → Create policy → iOS/iPadOS or Android;
 * tabs Basics, Apps, Data protection, Access requirements, Conditional launch, Assignments; Target policy to All Apps /
 * Microsoft Apps / Core Microsoft Apps; works on devices that may not be managed by Intune; it can take time to apply)
 * and the data protection framework (Level 1 enterprise basic and Level 2 enterprise enhanced settings; ring rollout;
 * target Core Microsoft Apps; check delivery with about:Intunehelp in Microsoft Edge).
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  create: { title: 'How to create and assign app protection policies', url: `${LEARN}/intune/app-management/protection/create-policy` },
  framework: { title: 'Data protection framework using app protection policies', url: `${LEARN}/intune/app-management/protection/data-protection-framework` },
}

const level2 = [
  { setting: 'Back up org data to…', value: 'Block' },
  { setting: 'Send org data to other apps', value: 'Policy managed apps' },
  { setting: 'Save copies of org data', value: 'Block (allow OneDrive for Business and SharePoint)' },
  { setting: 'Restrict cut, copy, and paste between apps', value: 'Policy managed apps with paste in' },
  { setting: 'Encrypt org data', value: 'Require' },
]
const access = [
  { setting: 'PIN for access', value: 'Require' },
  { setting: 'Select Minimum PIN length', value: '4 (Level 1–2) or 6 for Level 3' },
  { setting: 'Recheck the access requirements after (minutes of inactivity)', value: '30' },
]

export const intuneAppProtectionPolicies: GuideSeed = {
  slug: 'intune-app-protection-policies',
  title: 'iOS and Android app protection (MAM) policies',
  summary: 'Protect work data in Outlook, Teams, OneDrive and the other Microsoft apps on phones, including personal phones that aren’t enrolled, with Intune app protection policies: Microsoft’s Level 2 data protection settings for iOS/iPadOS and Android, piloted with a group before everyone gets them.',
  outcome: 'By the end work data in Microsoft’s mobile apps is encrypted, behind a PIN, can’t be backed up or copied into personal apps, and is wiped if the device is jailbroken or offline for too long.',
  inShort: 'To protect work data on phones with Intune, go to the Microsoft Intune admin center → Apps → Protection → Create policy, once for iOS/iPadOS and once for Android. Target Core Microsoft Apps, use Microsoft’s Level 2 data protection settings (no backups, share only with policy managed apps, paste in only), require a PIN, block jailbroken or rooted devices, and assign it to a pilot group first. The device doesn’t need to be enrolled.',
  keyPoints: [
    { point: 'App protection works on personal phones that aren’t enrolled in Intune: it protects the data, not the device.' },
    { point: 'Microsoft’s framework has three levels; Level 2 (enterprise enhanced) suits most users of email and files.' },
    { point: 'Create one policy for iOS/iPadOS and one for Android, targeted at Core Microsoft Apps.' },
    { point: 'Roll out in rings: test, IT and a pilot, then everyone.' },
    { point: 'Check delivery on a device with about:Intunehelp in Microsoft Edge.' },
  ],
  guideType: 'baseline',
  category: 'endpoint',
  vendors: ['microsoft'],
  product: 'Microsoft Intune',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'Included with Microsoft Intune',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'Microsoft Intune admin center, iOS/iPadOS and Android Microsoft 365 apps (December 2026)',
  licences: 'Microsoft Intune for each user the policy applies to.',
  roles: [{ role: 'Intune Administrator (or a custom Intune role that can manage app protection policies)' }],
  prerequisites: [
    { item: 'A pilot group of users with work data on their phones, for example {{pilotGroup}}.' },
    { item: 'A test phone of each kind (iOS/iPadOS and Android) with Outlook and Microsoft Edge installed.' },
  ],
  blastRadius: 'Users in the assigned group, in the targeted apps only. Personal apps and data on the phone aren’t touched.',
  productionWarning: 'Level 2 stops people pasting work data into personal apps and blocks backups. Tell the pilot group first so it doesn’t surprise them.',
  sceneSlug: 'guide-intune-mam',
  variables: [
    { key: 'pilotGroup', label: 'Pilot group', default: 'MAM pilot', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
    { key: 'policyPrefix', label: 'Policy name prefix', default: 'APP-L2', pattern: '^[A-Za-z0-9 ._-]{2,32}$' },
  ],
  steps: [
    {
      key: 'level',
      title: 'Choose the protection level',
      diagramFocus: ['policy'],
      why: 'Microsoft’s framework sets out three levels. Level 1 is the minimum for any work device; Level 2 adds controls on where data can go, for people who handle more sensitive information.',
      portal: {
        breadcrumb: [{ item: 'Microsoft’s data protection framework' }],
        settings: [
          { setting: 'Level 1 (enterprise basic)', value: 'Encryption, PIN, block jailbroken/rooted devices' },
          { setting: 'Level 2 (enterprise enhanced)', value: 'Level 1 plus no backups and data only in policy managed apps' },
        ],
      },
      verify: { expected: 'You’ve chosen a level for most users (this guide uses Level 2).' },
      rollback: 'Nothing to undo: this step is planning.',
      sources: [S.framework],
    },
    {
      key: 'ios',
      title: 'Create the iOS/iPadOS policy',
      diagramFocus: ['policy', 'ios'],
      why: 'Policies are per platform. Targeting Core Microsoft Apps covers Outlook, Teams, OneDrive, Edge and the Office apps.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Intune admin center' }, { item: 'Apps' }, { item: 'Protection' }, { item: 'Create policy' }, { item: 'iOS/iPadOS' }],
        settings: [
          { setting: 'Name', value: '{{policyPrefix}} iOS' },
          { setting: 'Target policy to', value: 'Core Microsoft Apps' },
          ...level2,
          ...access,
          { setting: 'Conditional launch: Jailbroken/rooted devices', value: 'Block access' },
          { setting: 'Assignments', value: '{{pilotGroup}}' },
        ],
      },
      verify: { expected: '{{policyPrefix}} iOS appears under Apps → Protection, assigned to {{pilotGroup}}.' },
      rollback: 'Remove the assignment or delete the policy.',
      sources: [S.create, S.framework],
    },
    {
      key: 'android',
      title: 'Create the Android policy',
      diagramFocus: ['policy', 'android'],
      why: 'Android has a few settings of its own, such as blocking screen capture of work data.',
      portal: {
        breadcrumb: [{ item: 'Apps' }, { item: 'Protection' }, { item: 'Create policy' }, { item: 'Android' }],
        settings: [
          { setting: 'Name', value: '{{policyPrefix}} Android' },
          { setting: 'Target policy to', value: 'Core Microsoft Apps' },
          ...level2,
          { setting: 'Screen capture and Google Assistant', value: 'Block' },
          ...access,
          { setting: 'Conditional launch: Jailbroken/rooted devices', value: 'Block access' },
          { setting: 'Assignments', value: '{{pilotGroup}}' },
        ],
      },
      verify: { expected: '{{policyPrefix}} Android appears under Apps → Protection, assigned to {{pilotGroup}}.' },
      rollback: 'Remove the assignment or delete the policy.',
      sources: [S.create, S.framework],
    },
    {
      key: 'check',
      title: 'Check it on a test phone',
      diagramFocus: ['ios', 'android'],
      why: 'Policies can take a while to reach existing devices. Checking on a real phone confirms people will see what you expect.',
      portal: {
        breadcrumb: [{ item: 'Test phone' }],
        settings: [
          { setting: 'Outlook', value: 'Sign in as a pilot user; you’re asked to set a PIN' },
          { setting: 'Copy test', value: 'Copy text from a work email; pasting into a personal app is blocked' },
          { setting: 'Microsoft Edge', value: 'Open about:Intunehelp to see which policy applied' },
        ],
      },
      verify: { expected: 'The PIN prompt appears, pasting into a personal app is blocked, and about:Intunehelp shows the policy.' },
      rollback: 'Nothing to undo.',
      sources: [S.create, S.framework],
    },
    {
      key: 'rollout',
      title: 'Roll out in rings',
      diagramFocus: ['policy', 'users'],
      why: 'Microsoft recommends test, then a subset of production users, then everyone, slowing down if a change affects people.',
      portal: {
        breadcrumb: [{ item: 'Apps' }, { item: 'Protection' }, { item: '{{policyPrefix}} iOS / Android' }, { item: 'Assignments' }],
        settings: [{ setting: 'Included groups', value: 'Widen from {{pilotGroup}} to all mobile users' }],
      },
      watchOut: 'To make sure people can only reach work data through protected apps, add a Conditional Access policy requiring an app protection policy. Plan that separately: it can lock people out.',
      verify: { expected: 'All mobile users are assigned, with no rise in help desk calls.' },
      rollback: 'Narrow the assignment back to {{pilotGroup}}.',
      sources: [S.framework],
    },
  ],
  goodLooksLike: [
    { item: 'An iOS/iPadOS and an Android policy at Level 2, targeted at Core Microsoft Apps.' },
    { item: 'Work data is encrypted, PIN-protected and stays in managed apps.' },
    { item: 'Jailbroken or rooted devices are blocked.' },
    { item: 'Rolled out in rings, with users told what changes.' },
  ],
  related: {
    tools: ['intune-compliance-baseline', 'security-policy-generator'],
    walkthroughs: ['zero-trust-request-path'],
    articles: ['intune-compliance-policies-guide'],
    guides: ['intune-bitlocker', 'conditional-access-baseline'],
  },
  nextSteps: [
    { label: 'Conditional Access baseline', href: '/guides/conditional-access-baseline' },
    { label: 'Intune compliance policies guide', href: '/articles/intune-compliance-policies-guide' },
  ],
  faqs: [
    { question: 'Do app protection policies need the phone to be enrolled in Intune?', answer: 'No. They protect work data inside the apps, so they work on personal phones that aren’t managed by Intune.' },
    { question: 'How do I create an app protection policy?', answer: 'In the Microsoft Intune admin center go to Apps → Protection → Create policy, pick iOS/iPadOS or Android, choose the apps, set data protection and access requirements, then assign it to a group.' },
    { question: 'Which apps should a MAM policy target?', answer: 'Microsoft recommends Core Microsoft Apps: Edge, Excel, Office, OneDrive, OneNote, Outlook, PowerPoint, SharePoint, Teams, To Do and Word.' },
    { question: 'What does Level 2 app protection add?', answer: 'On top of Level 1’s encryption, PIN and jailbreak checks, it blocks backups, only lets work data go to policy managed apps, blocks saving copies to personal storage and limits pasting.' },
    { question: 'How do I check an app protection policy applied?', answer: 'On the device, open about:Intunehelp in Microsoft Edge to see the policies and settings that applied.' },
  ],
  status: 'published',
  reviewNotes: 'Written 11 Dec 2026 from Microsoft Learn: create app protection policies (path, tabs, targeting, no enrolment needed, delivery timing) and the data protection framework (Level 1 and Level 2 settings, ring rollout, Core Microsoft Apps, about:Intunehelp). Licensing line is general Intune licensing; costGbp 0 assumes Intune is already licensed, as for the other Intune guides.',
}
