/**
 * G2: Microsoft Purview sensitivity labels (deploy). Sources checked 11 Dec 2026 against Microsoft Learn: Get started
 * with sensitivity labels (role groups Information Protection / Information Protection Admins, or Sensitivity Label
 * Administrator / Compliance Administrator / Security Administrator; three steps: create, define, publish; starting
 * names Personal, Public, General, Confidential, Highly Confidential; test names and tooltips with users; licensing
 * via the Purview service description), Create and configure sensitivity labels and their policies (Solutions →
 * Information Protection → Sensitivity labels → + Create a label; scopes Files & other data assets, Emails, Meetings;
 * Publishing policies → Publish label; allow 24 hours; Move up / Move down, label priority), Enable sensitivity
 * labels for files in SharePoint and OneDrive (Turn on now, about 15 minutes; Set-SPOTenant -EnableAIPIntegration
 * $true), and Get-Label (Security & Compliance PowerShell). Encryption is left out on purpose: it changes who can open
 * a file, so it's a separate, planned piece of work.
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  start: { title: 'Get started with sensitivity labels', url: `${LEARN}/purview/get-started-with-sensitivity-labels` },
  create: { title: 'Create and configure sensitivity labels and their policies', url: `${LEARN}/purview/create-sensitivity-labels` },
  spo: { title: 'Enable sensitivity labels for files in SharePoint and OneDrive', url: `${LEARN}/purview/sensitivity-labels-sharepoint-onedrive-files` },
  getLabel: { title: 'Get-Label', url: `${LEARN}/powershell/module/exchangepowershell/get-label` },
  encrypt: { title: 'Restrict access to content by using encryption in sensitivity labels', url: `${LEARN}/purview/encryption-sensitivity-labels` },
}

export const purviewSensitivityLabels: GuideSeed = {
  slug: 'purview-sensitivity-labels',
  title: 'Microsoft Purview sensitivity labels',
  summary: 'Create a small, clear set of sensitivity labels in Microsoft Purview, switch on labels for Office files in SharePoint and OneDrive, publish them to a pilot group, check they appear in Office, then roll them out to everyone.',
  outcome: 'By the end people in Word, Excel, PowerPoint and Outlook can mark files and emails as Public, General, Confidential or Highly Confidential, and SharePoint and OneDrive can read those labels.',
  inShort: 'To deploy sensitivity labels, sign in to the Microsoft Purview portal and go to Solutions → Information Protection → Sensitivity labels. Create a short set (for example Public, General, Confidential, Highly Confidential) scoped to files and emails, order them from least to most sensitive, then publish them with a label policy under Publishing policies → Publish label. Turn on labels for SharePoint and OneDrive, allow 24 hours, test with a pilot group, then publish to everyone.',
  keyPoints: [
    { point: 'Start small: Microsoft suggests names such as Personal, Public, General, Confidential and Highly Confidential.' },
    { point: 'Labels do nothing until a label policy publishes them to people.' },
    { point: 'Label order matters: put the least sensitive at the top and the most sensitive at the bottom.' },
    { point: 'Allow 24 hours for new labels and policies to reach Office apps.' },
    { point: 'Turn on labels for SharePoint and OneDrive so they can process labelled Office files.' },
  ],
  guideType: 'deploy',
  category: 'microsoft-365',
  vendors: ['microsoft'],
  product: 'Microsoft Purview',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Needs a per-user subscription that includes sensitivity labels; check the Microsoft Purview service description for yours',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Microsoft Purview portal, Microsoft 365 Apps, SharePoint and OneDrive (December 2026)',
  licences: 'A per-user Microsoft 365 subscription that includes sensitivity labels (see the Microsoft Purview service description). Admins need a licence too.',
  roles: [{ role: 'Information Protection Admins role group (or a role group with Sensitivity Label Administrator, or Compliance Administrator)' }, { role: 'SharePoint Administrator, to turn on labels for SharePoint and OneDrive' }],
  prerequisites: [
    { item: 'Agreement on what each label means, in plain words people will understand.' },
    { item: 'A pilot group, for example {{pilotGroup}}, with people from a few departments.' },
  ],
  blastRadius: 'Users who receive the label policy. Labels without encryption only mark content; they don’t stop anyone opening it.',
  productionWarning: 'This guide doesn’t add encryption to labels. Encryption controls who can open a file, so plan and test it separately before adding it to any label.',
  sceneSlug: 'guide-purview-labels',
  variables: [
    { key: 'pilotGroup', label: 'Pilot group', default: 'Labels pilot', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
    { key: 'spoAdminUrl', label: 'SharePoint admin URL', default: 'https://contoso-admin.sharepoint.com', pattern: '^https://[a-z0-9-]+-admin\\.sharepoint\\.com$' },
    { key: 'policyName', label: 'Label policy name', default: 'Labels - pilot', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
  ],
  steps: [
    {
      key: 'taxonomy',
      title: 'Agree a short set of labels',
      diagramFocus: ['labels'],
      why: 'People only use labels they understand. A handful with clear names and tooltips works better than a long list.',
      portal: {
        breadcrumb: [{ item: 'Your classification scheme' }],
        settings: [
          { setting: 'Starting names', value: 'Public, General, Confidential, Highly Confidential (add Personal if you want it)' },
          { setting: 'Tooltip for each', value: 'One sentence saying when to use it' },
        ],
      },
      watchOut: 'Test names and tooltips with the people who’ll apply them; some apps truncate long tooltips.',
      verify: { expected: 'Each label has a name, a one-line tooltip and an owner who agreed it.' },
      rollback: 'Nothing to undo: this step is planning.',
      sources: [S.start],
    },
    {
      key: 'spo',
      title: 'Turn on labels for SharePoint and OneDrive',
      diagramFocus: ['spo'],
      why: 'Without this, SharePoint and OneDrive can’t process labelled Office files in the browser, for co-authoring, search and eDiscovery.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Purview portal' }, { item: 'Solutions' }, { item: 'Information Protection' }, { item: 'Sensitivity labels' }],
        settings: [{ setting: 'Banner: process content in Office online files', value: 'Turn on now', note: 'Takes about 15 minutes' }],
      },
      powershell: 'Connect-SPOService -Url {{spoAdminUrl}}\nSet-SPOTenant -EnableAIPIntegration $true',
      watchOut: 'With Multi-Geo you must use PowerShell, once for each geo-location.',
      verify: { shell: 'powershell', code: '(Get-SPOTenant).EnableAIPIntegration', expected: 'True' },
      rollback: 'Set-SPOTenant -EnableAIPIntegration $false',
      sources: [S.spo],
    },
    {
      key: 'create',
      title: 'Create the labels',
      diagramFocus: ['labels'],
      why: 'Each label carries its name, tooltip and scope. Scoping to files and emails covers Office apps and Outlook.',
      portal: {
        breadcrumb: [{ item: 'Information Protection' }, { item: 'Sensitivity labels' }, { item: '+ Create a label' }],
        settings: [
          { setting: 'Name and tooltip', value: 'From your agreed set' },
          { setting: 'Scope', value: 'Files & other data assets, Emails' },
          { setting: 'Protection settings', value: 'None for now (no encryption)' },
        ],
      },
      verify: { shell: 'powershell', code: 'Connect-IPPSSession\nGet-Label | Format-Table DisplayName, Priority', expected: 'Every label is listed.' },
      rollback: 'Delete a label that hasn’t been published or used.',
      sources: [S.create, S.getLabel],
    },
    {
      key: 'order',
      title: 'Put the labels in order',
      diagramFocus: ['labels'],
      why: 'The order sets each label’s priority, and Microsoft’s guidance is that order matters: the most sensitive label goes last.',
      portal: {
        breadcrumb: [{ item: 'Sensitivity labels' }, { item: '…' }, { item: 'Move up / Move down' }],
        settings: [{ setting: 'Order', value: 'Least sensitive first: Public, General, Confidential, Highly Confidential' }],
      },
      verify: { shell: 'powershell', code: 'Get-Label | Sort-Object Priority | Format-Table DisplayName, Priority', expected: 'Priority rises from Public to Highly Confidential.' },
      rollback: 'Move them back.',
      sources: [S.create],
    },
    {
      key: 'publish',
      title: 'Publish to a pilot group',
      diagramFocus: ['policy', 'users'],
      why: 'A label policy decides who sees which labels. Starting with a pilot shows whether people understand them before everyone gets them.',
      portal: {
        breadcrumb: [{ item: 'Information Protection' }, { item: 'Publishing policies' }, { item: 'Publish label' }],
        settings: [
          { setting: 'Choose sensitivity labels to publish', value: 'Your set' },
          { setting: 'Users and groups', value: '{{pilotGroup}}' },
          { setting: 'Name', value: '{{policyName}}' },
        ],
      },
      verify: { expected: 'After up to 24 hours, pilot users see the labels under Sensitivity in Word, Excel, PowerPoint and Outlook.' },
      rollback: 'Delete the policy; the labels stop being offered.',
      sources: [S.create],
    },
    {
      key: 'rollout',
      title: 'Learn from the pilot, then publish to everyone',
      diagramFocus: ['policy', 'users', 'spo'],
      why: 'Fix confusing names or tooltips while only a few people use them, then widen the policy.',
      portal: {
        breadcrumb: [{ item: 'Publishing policies' }, { item: '{{policyName}}' }, { item: 'Edit' }],
        settings: [{ setting: 'Users and groups', value: 'All users (or your rollout groups, in stages)' }],
      },
      watchOut: 'Allow another 24 hours after each change before judging it.',
      verify: { expected: 'Everyone can label files and emails, and a labelled file in SharePoint shows its label there too.' },
      rollback: 'Narrow the policy back to {{pilotGroup}}.',
      sources: [S.create],
    },
  ],
  goodLooksLike: [
    { item: 'Four or five labels with clear tooltips, ordered least to most sensitive.' },
    { item: 'Labels published through a policy, rolled out in stages.' },
    { item: 'SharePoint and OneDrive can process labelled Office files.' },
    { item: 'Encryption planned as a separate change, not switched on in a rush.' },
  ],
  teardown: 'To end a pilot, delete the {{policyName}} label policy so the labels are no longer offered (allow 24 hours). Before deleting a label, check whether it’s already on content, and read Microsoft’s notes on removing and deleting labels first. To turn off SharePoint and OneDrive processing: Set-SPOTenant -EnableAIPIntegration $false',
  related: {
    tools: ['purview-label-planner', 'sharepoint-permission-planner'],
    walkthroughs: ['sensitivity-labels-dlp'],
    articles: ['sensitivity-and-retention-labels-plan', 'microsoft-365-copilot-readiness'],
    cheatSheets: ['graph-powershell-m365'],
    guides: ['purview-retention-policies', 'teams-external-access-guest-settings'],
  },
  nextSteps: [
    { label: 'Encryption in sensitivity labels (Microsoft Learn)', href: S.encrypt.url },
    { label: 'Microsoft Purview retention policies', href: '/guides/purview-retention-policies' },
  ],
  faqs: [
    { question: 'What sensitivity labels should I start with?', answer: 'A short set. Microsoft suggests names such as Personal, Public, General, Confidential and Highly Confidential if you don’t already have a scheme.' },
    { question: 'Why can’t users see my sensitivity labels?', answer: 'Labels have to be published with a label policy that includes those users, and changes can take up to 24 hours to reach Office apps.' },
    { question: 'Does label order matter?', answer: 'Yes. Put the least sensitive label first and the most sensitive last; the order sets each label’s priority.' },
    { question: 'Do I need to turn on labels for SharePoint and OneDrive?', answer: 'Yes, so they can process labelled Office files for co-authoring, search and eDiscovery. Use Turn on now in the Purview portal or Set-SPOTenant -EnableAIPIntegration $true.' },
    { question: 'Should my labels encrypt files?', answer: 'Not to start with. Encryption controls who can open a file, so plan and test it as a separate change.' },
  ],
  status: 'published',
  reviewNotes: 'Written 11 Dec 2026 from Microsoft Learn: get started (role groups, three steps, starting names, test tooltips, licensing pointer), create labels and policies (portal paths, scopes, Publish label, 24 hours, Move up/down and priority), SharePoint/OneDrive enablement (Turn on now, 15 minutes, Set-SPOTenant -EnableAIPIntegration, Multi-Geo), Get-Label. Encryption deliberately out of scope.',
}
