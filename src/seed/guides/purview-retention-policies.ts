/**
 * G2: Microsoft Purview retention policies (deploy). Sources checked 11 Dec 2026 against Microsoft Learn: Create and
 * configure retention policies (Solutions → Data Lifecycle Management → Policies → Retention policies → New retention
 * policy; Adaptive or Static; locations list; not all locations in one policy, Teams and Viva Engage need separate
 * static policies; retain / retain then delete / delete only; up to seven days to apply; Set-RetentionCompliancePolicy
 * -RetryDistribution), Learn about retention (four principles; Preservation Hold library; Recoverable Items;
 * SubstrateHolds; Preservation Lock can't be turned off), Get started with data lifecycle management (Compliance
 * Administrator; Retention Management; View-Only Retention Management), and the New-RetentionCompliancePolicy /
 * New-RetentionComplianceRule cmdlet pages (ExchangeLocation/SharePointLocation/OneDriveLocation All; RetentionDuration
 * days; RetentionComplianceAction Keep/Delete/KeepAndDelete; ExpirationDateOption CreationAgeInDays/ModificationAgeInDays).
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  create: { title: 'Create and configure retention policies', url: `${LEARN}/purview/create-retention-policies` },
  learn: { title: 'Learn about retention policies and retention labels', url: `${LEARN}/purview/retention` },
  start: { title: 'Get started with data lifecycle management', url: `${LEARN}/purview/get-started-with-data-lifecycle-management` },
  newPolicy: { title: 'New-RetentionCompliancePolicy', url: `${LEARN}/powershell/module/exchangepowershell/new-retentioncompliancepolicy` },
  newRule: { title: 'New-RetentionComplianceRule', url: `${LEARN}/powershell/module/exchangepowershell/new-retentioncompliancerule` },
}

export const purviewRetentionPolicies: GuideSeed = {
  slug: 'purview-retention-policies',
  title: 'Microsoft Purview retention policies',
  summary: 'Keep email, SharePoint, OneDrive and Teams content for as long as you need it, and delete it when you don’t, with Microsoft Purview retention policies: agree a period, create an organisation-wide policy for mail and files, a separate one for Teams, then check they’ve applied.',
  outcome: 'By the end mail, files and Teams messages are kept for your agreed period even if someone deletes them, and removed automatically once that period ends.',
  inShort: 'To create a retention policy, sign in to the Microsoft Purview portal and go to Solutions → Data Lifecycle Management → Policies → Retention policies → New retention policy. Choose a static scope, pick Exchange mailboxes, SharePoint sites and OneDrive accounts, and set it to retain items for your period and then delete them. Teams needs its own policy. Policies can take up to seven days to apply.',
  keyPoints: [
    { point: 'Agree the period with the business and legal first: deletion at the end is permanent.' },
    { point: 'One static policy can cover Exchange, SharePoint and OneDrive; Teams needs a separate one.' },
    { point: 'Retention wins over deletion, and the longest retention period wins.' },
    { point: 'Kept copies live in the Preservation Hold library (SharePoint, OneDrive) and Recoverable Items (Exchange).' },
    { point: 'Policies can take up to seven days to apply. Don’t add Preservation Lock unless a regulation demands it; it can’t be undone.' },
  ],
  guideType: 'deploy',
  category: 'microsoft-365',
  vendors: ['microsoft'],
  product: 'Microsoft Purview',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'Depends on your Microsoft 365 subscription; check the Microsoft Purview service description',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Microsoft Purview portal, Exchange Online, SharePoint, OneDrive, Teams (December 2026)',
  licences: 'A Microsoft 365 subscription that includes retention policies; see the Microsoft Purview service description.',
  roles: [{ role: 'Compliance Administrator role group (or a role group with Retention Management)' }],
  prerequisites: [
    { item: 'An agreed retention period, signed off by whoever owns records and legal risk.' },
    { item: 'Security & Compliance PowerShell (ExchangeOnlineManagement module), if you use the commands.' },
  ],
  blastRadius: 'Every mailbox, site and OneDrive in the policy. At the end of the period, content is deleted permanently.',
  productionWarning: 'Choosing “retain then delete” removes content automatically when the period ends. If you only want to stop things being lost, choose retain only.',
  sceneSlug: 'guide-purview-retention',
  variables: [
    { key: 'policyName', label: 'Mail and files policy name', default: 'Retain mail and files 7 years', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
    { key: 'teamsPolicyName', label: 'Teams policy name', default: 'Retain Teams 7 years', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
    { key: 'retentionDays', label: 'Retention period (days)', default: '2555', pattern: '^[0-9]{1,5}$' },
  ],
  steps: [
    {
      key: 'decide',
      title: 'Agree what to keep, and for how long',
      diagramFocus: ['policy'],
      why: 'Retention is a records and legal decision, not just a setting. If several policies apply, retention wins over deletion and the longest retention period wins.',
      portal: {
        breadcrumb: [{ item: 'Your retention schedule' }],
        settings: [
          { setting: 'Period', value: '{{retentionDays}} days' },
          { setting: 'At the end', value: 'Delete, or keep doing nothing (retain only)' },
        ],
      },
      verify: { expected: 'The period and end action are written down and signed off.' },
      rollback: 'Nothing to undo: this step is planning.',
      sources: [S.learn],
    },
    {
      key: 'mail-files',
      title: 'Create the policy for mail and files',
      diagramFocus: ['policy', 'exchange', 'spo'],
      why: 'One static policy can cover every mailbox, SharePoint site and OneDrive account.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Purview portal' }, { item: 'Solutions' }, { item: 'Data Lifecycle Management' }, { item: 'Policies' }, { item: 'Retention policies' }, { item: 'New retention policy' }],
        settings: [
          { setting: 'Name', value: '{{policyName}}' },
          { setting: 'Policy scope', value: 'Static' },
          { setting: 'Locations', value: 'Exchange mailboxes, SharePoint sites, OneDrive accounts' },
          { setting: 'Retention', value: 'Retain items for {{retentionDays}} days, then delete (or retain only)' },
        ],
      },
      powershell: 'Connect-IPPSSession\nNew-RetentionCompliancePolicy -Name "{{policyName}}" -ExchangeLocation All -SharePointLocation All -OneDriveLocation All\nNew-RetentionComplianceRule -Name "{{policyName}} rule" -Policy "{{policyName}}" -RetentionDuration {{retentionDays}} -RetentionComplianceAction KeepAndDelete -ExpirationDateOption CreationAgeInDays',
      watchOut: 'For retain only, use -RetentionComplianceAction Keep. ModificationAgeInDays counts from the last change instead of creation.',
      verify: { shell: 'powershell', code: 'Get-RetentionCompliancePolicy -Identity "{{policyName}}" | Format-List Name, Enabled, DistributionStatus', expected: 'Enabled : True' },
      rollback: 'Delete the policy before its period ends (unless Preservation Lock was applied).',
      sources: [S.create, S.newPolicy, S.newRule],
    },
    {
      key: 'teams',
      title: 'Create a separate policy for Teams',
      diagramFocus: ['policy', 'teams'],
      why: 'A static policy can’t mix Teams with other locations, so Teams chats and channel messages need their own.',
      portal: {
        breadcrumb: [{ item: 'Retention policies' }, { item: 'New retention policy' }],
        settings: [
          { setting: 'Name', value: '{{teamsPolicyName}}' },
          { setting: 'Policy scope', value: 'Static' },
          { setting: 'Locations', value: 'Teams channel messages, Teams chats' },
          { setting: 'Retention', value: 'Same as your mail and files policy, unless agreed otherwise' },
        ],
      },
      verify: { shell: 'powershell', code: 'Get-RetentionCompliancePolicy -Identity "{{teamsPolicyName}}" | Format-List Name, Enabled, DistributionStatus', expected: 'Enabled : True' },
      rollback: 'Delete the policy.',
      sources: [S.create],
    },
    {
      key: 'apply',
      title: 'Wait for the policies to apply',
      diagramFocus: ['policy'],
      why: 'Policies can take up to seven days to reach every location.',
      portal: {
        breadcrumb: [{ item: 'Retention policies' }, { item: '{{policyName}}' }],
        settings: [{ setting: 'Status', value: 'Check it’s on, not pending or with errors' }],
      },
      watchOut: 'If distribution fails, retry it rather than recreating the policy: Set-RetentionCompliancePolicy -Identity "{{policyName}}" -RetryDistribution',
      verify: { expected: 'Both policies show as on, with no distribution errors, within seven days.' },
      rollback: 'Nothing to undo.',
      sources: [S.create],
    },
    {
      key: 'where',
      title: 'Know where kept content goes',
      diagramFocus: ['exchange', 'spo', 'teams'],
      why: 'When someone deletes something still under retention, a copy is kept out of their sight. Admins and eDiscovery need to know where.',
      portal: {
        breadcrumb: [{ item: 'Where retained copies live' }],
        settings: [
          { setting: 'SharePoint and OneDrive', value: 'Preservation Hold library' },
          { setting: 'Exchange', value: 'Recoverable Items folder' },
          { setting: 'Teams', value: 'SubstrateHolds, inside Recoverable Items' },
        ],
      },
      verify: { expected: 'A test file deleted from a site appears in its Preservation Hold library.' },
      rollback: 'Nothing to undo.',
      sources: [S.learn],
    },
    {
      key: 'lock',
      title: 'Only add Preservation Lock if a regulation requires it',
      diagramFocus: ['policy'],
      why: 'Preservation Lock stops anyone, administrators included, turning off, deleting or weakening the policy. It’s for regulatory requirements, not convenience.',
      portal: {
        breadcrumb: [{ item: 'Preservation Lock (PowerShell, after the policy exists)' }],
        settings: [{ setting: 'Default', value: 'Don’t lock' }],
      },
      watchOut: 'Once locked, a policy can’t be turned off or made less restrictive. Get written sign-off before locking.',
      verify: { expected: 'Either the policy isn’t locked, or there is a documented regulatory reason that it is.' },
      rollback: 'None once locked. That’s the point of it.',
      sources: [S.learn],
    },
  ],
  goodLooksLike: [
    { item: 'A signed-off retention period, matched by the policies.' },
    { item: 'One policy for Exchange, SharePoint and OneDrive, and one for Teams, both applied without errors.' },
    { item: 'Admins know about the Preservation Hold library and Recoverable Items.' },
    { item: 'Preservation Lock only where a regulation needs it.' },
  ],
  teardown: 'For a trial, delete both policies in the Purview portal, or:\n\nRemove-RetentionCompliancePolicy -Identity "{{policyName}}"\nRemove-RetentionCompliancePolicy -Identity "{{teamsPolicyName}}"\n\nA policy with Preservation Lock can’t be removed.',
  related: {
    tools: ['purview-label-planner', 'backup-retention-calculator'],
    walkthroughs: ['sensitivity-labels-dlp', 'gdpr-subject-access-request'],
    articles: ['uk-data-retention-schedule', 'sensitivity-and-retention-labels-plan'],
    cheatSheets: ['graph-powershell-m365'],
    guides: ['purview-sensitivity-labels', 'teams-external-access-guest-settings'],
  },
  nextSteps: [
    { label: 'Microsoft Purview sensitivity labels', href: '/guides/purview-sensitivity-labels' },
    { label: 'UK data retention schedule', href: '/articles/uk-data-retention-schedule' },
    { label: 'Retention & Sensitivity Label Planner', href: '/apps/purview-label-planner' },
  ],
  faqs: [
    { question: 'How do I create a retention policy in Microsoft 365?', answer: 'In the Microsoft Purview portal, go to Solutions → Data Lifecycle Management → Policies → Retention policies → New retention policy, choose the locations and set how long to keep content and what happens at the end.' },
    { question: 'Why does Teams need its own retention policy?', answer: 'A static retention policy can’t combine Teams with other locations, so Teams chats and channel messages go in a separate policy.' },
    { question: 'How long does a retention policy take to apply?', answer: 'Up to seven days.' },
    { question: 'Where do retained files go when users delete them?', answer: 'For SharePoint and OneDrive, the Preservation Hold library; for Exchange, the Recoverable Items folder. Teams copies go to SubstrateHolds inside Recoverable Items.' },
    { question: 'What happens if two retention policies conflict?', answer: 'Retention wins over deletion, and the longest retention period wins. Among deletions, the shortest period wins.' },
    { question: 'What is Preservation Lock?', answer: 'A setting that stops anyone, administrators included, turning off, deleting or weakening a retention policy. It can’t be undone, so only use it where a regulation requires it.' },
  ],
  status: 'published',
  reviewNotes: 'Written 11 Dec 2026 from Microsoft Learn: create retention policies (path, scope, locations, Teams separate, retain/delete options, seven days, RetryDistribution), retention overview (principles, Preservation Hold, Recoverable Items, SubstrateHolds, Preservation Lock), DLM permissions, cmdlet pages for New-RetentionCompliancePolicy/Rule.',
}
