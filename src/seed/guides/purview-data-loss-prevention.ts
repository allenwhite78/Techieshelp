/**
 * G2: Microsoft Purview data loss prevention (deploy). Sources checked 11 Dec 2026 against Microsoft Learn: Create and
 * deploy DLP policies (role groups and roles; policy states "Keep it off", "Run the policy in simulation mode", "…and
 * show policy tips while in simulation mode", "Turn it on right away"; actions Audit only / Block with override / Block;
 * the six-step rollout: off and review, simulation, tune, simulation with tips for a pilot, tune, turn on and monitor
 * alerts and Activity explorer), DLP policy reference (locations: Exchange Online, SharePoint, OneDrive, Teams chat and
 * channel messages, Devices…), the Learn training module "Create and manage DLP policies" (Solutions → Data Loss
 * Prevention → Policies → + Create policy; template or custom; Microsoft 365 E3 or higher for Exchange, SharePoint and
 * OneDrive), and the New-DlpCompliancePolicy / New-DlpComplianceRule cmdlet pages (-Mode Enable, Disable,
 * TestWithNotifications, TestWithoutNotifications; locations accept All; ContentContainsSensitiveInformation syntax).
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  deploy: { title: 'Create and deploy data loss prevention policies', url: `${LEARN}/purview/dlp-create-deploy-policy` },
  ref: { title: 'Data loss prevention policy reference', url: `${LEARN}/purview/dlp-policy-reference` },
  train: { title: 'Create and manage DLP policies (Microsoft Learn training)', url: `${LEARN}/training/modules/m365-compliance-information-prevent-data-loss/create-manage-dlp-policies` },
  newPolicy: { title: 'New-DlpCompliancePolicy', url: `${LEARN}/powershell/module/exchangepowershell/new-dlpcompliancepolicy` },
  newRule: { title: 'New-DlpComplianceRule', url: `${LEARN}/powershell/module/exchangepowershell/new-dlpcompliancerule` },
}

export const purviewDataLossPrevention: GuideSeed = {
  slug: 'purview-data-loss-prevention',
  title: 'Microsoft Purview data loss prevention (DLP)',
  summary: 'Stop sensitive information, such as card numbers or personal data, leaving Microsoft 365 by mistake: create a DLP policy for email, SharePoint, OneDrive and Teams, run it in simulation to see what it would catch, tune it, show policy tips to a pilot group, then turn it on.',
  outcome: 'By the end a DLP policy watches email, files and Teams messages for the sensitive information you chose, people get a tip before they overshare, and the policy only blocks once you’ve seen what it catches.',
  inShort: 'To deploy DLP in Microsoft 365, sign in to the Microsoft Purview portal and go to Solutions → Data Loss Prevention → Policies → + Create policy. Start from a template or a custom policy, choose Exchange, SharePoint, OneDrive and Teams, and run it in simulation mode first. Check the simulation results and Activity explorer, tune, show policy tips to a pilot group, then turn the policy on.',
  keyPoints: [
    { point: 'Always start in simulation mode: nothing is enforced, but matches are recorded so you can tune.' },
    { point: 'Show policy tips to a pilot group before blocking anything, so people learn the rules.' },
    { point: 'Actions range from Audit only through Block with override to Block. Start with the gentlest that does the job.' },
    { point: 'Check the simulation overview and Activity explorer before you turn a policy on.' },
    { point: 'Email, SharePoint and OneDrive DLP needs Microsoft 365 E3 or higher.' },
  ],
  guideType: 'deploy',
  category: 'microsoft-365',
  vendors: ['microsoft'],
  product: 'Microsoft Purview',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Included in Microsoft 365 E3 and higher for email and files; other locations can need more. Check the Microsoft Purview service description',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Microsoft Purview portal, Exchange Online, SharePoint, OneDrive, Teams (December 2026)',
  licences: 'Microsoft 365 E3 or higher for Exchange, SharePoint and OneDrive. Teams and devices can need more; see the Microsoft Purview service description.',
  roles: [{ role: 'Compliance Administrator role group (or Information Protection Admins, or a role group with DLP Compliance Management)' }],
  prerequisites: [
    { item: 'Agreement on which information must not leave, for example card numbers or national insurance numbers, and who owns the decision.' },
    { item: 'A pilot group, for example {{pilotGroup}}.' },
    { item: 'Security & Compliance PowerShell (ExchangeOnlineManagement module), if you use the commands.' },
  ],
  blastRadius: 'Everyone in the policy’s locations. In simulation nothing is enforced; once on, blocking actions can stop email being sent or files being shared.',
  productionWarning: 'Don’t switch straight to “Turn it on right away”. A policy that blocks too much stops legitimate work, so simulate and pilot first.',
  sceneSlug: 'guide-purview-dlp',
  variables: [
    { key: 'policyName', label: 'Policy name', default: 'DLP - card numbers', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
    { key: 'sensitiveType', label: 'Sensitive information type', default: 'Credit Card Number', pattern: '^[A-Za-z0-9 .,()&/-]{3,80}$' },
    { key: 'pilotGroup', label: 'Pilot group', default: 'DLP pilot', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
  ],
  steps: [
    {
      key: 'decide',
      title: 'Decide what to protect and the least disruptive action',
      diagramFocus: ['policy'],
      why: 'A focused policy for one kind of information is easier to tune than a broad one. Microsoft’s actions run from Audit only, through Block with override, to Block.',
      portal: {
        breadcrumb: [{ item: 'Your data protection plan' }],
        settings: [
          { setting: 'Information', value: '{{sensitiveType}} (start with one or two types)' },
          { setting: 'Eventual action', value: 'Audit only, Block with override, or Block' },
        ],
      },
      verify: { expected: 'You have one sentence for the policy: what it protects, where, and what should happen.' },
      rollback: 'Nothing to undo: this step is planning.',
      sources: [S.deploy],
    },
    {
      key: 'create',
      title: 'Create the policy in simulation mode',
      diagramFocus: ['policy', 'exchange', 'spo', 'teams'],
      why: 'Simulation records every match without enforcing anything, so you see the effect before anyone is blocked.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Purview portal' }, { item: 'Solutions' }, { item: 'Data Loss Prevention' }, { item: 'Policies' }, { item: '+ Create policy' }],
        settings: [
          { setting: 'Start with', value: 'A template for your data, or a custom policy' },
          { setting: 'Name', value: '{{policyName}}' },
          { setting: 'Locations', value: 'Exchange email, SharePoint sites, OneDrive accounts, Teams chat and channel messages' },
          { setting: 'Rule condition', value: 'Content contains {{sensitiveType}}' },
          { setting: 'Policy mode', value: 'Run the policy in simulation mode' },
        ],
      },
      powershell: 'Connect-IPPSSession\nNew-DlpCompliancePolicy -Name "{{policyName}}" -ExchangeLocation All -SharePointLocation All -OneDriveLocation All -Mode TestWithoutNotifications\nNew-DlpComplianceRule -Name "{{policyName}} rule" -Policy "{{policyName}}" -ContentContainsSensitiveInformation @(@{Name="{{sensitiveType}}"; minCount="1"})',
      watchOut: 'The commands cover email, SharePoint and OneDrive. Add Teams in the portal, or check the cmdlet reference for -TeamsLocation first.',
      verify: { shell: 'powershell', code: 'Get-DlpCompliancePolicy -Identity "{{policyName}}" | Format-List Name, Mode', expected: 'Mode : TestWithoutNotifications' },
      rollback: 'Remove-DlpCompliancePolicy -Identity "{{policyName}}"',
      sources: [S.train, S.ref, S.newPolicy, S.newRule],
    },
    {
      key: 'tune',
      title: 'Review the simulation and tune',
      diagramFocus: ['policy'],
      why: 'Too many matches mean false positives; too few mean the condition is too strict. Fix it while nobody is affected.',
      portal: {
        breadcrumb: [{ item: 'Data Loss Prevention' }, { item: 'Policies' }, { item: '{{policyName}}' }],
        settings: [
          { setting: 'Simulation overview', value: 'Check how many items match, and where' },
          { setting: 'Activity explorer', value: 'Open a sample of matches and check they’re real' },
          { setting: 'Tune', value: 'Raise the instance count, narrow locations or add exclusions' },
        ],
      },
      verify: { expected: 'A sample of matches is mostly genuine, and you know which teams the policy will affect.' },
      rollback: 'Change the rule back.',
      sources: [S.deploy],
    },
    {
      key: 'tips',
      title: 'Show policy tips to a pilot group',
      diagramFocus: ['users', 'policy'],
      why: 'Policy tips tell people when they’re about to share something the policy covers, without blocking them yet. Pilot feedback shows whether the wording and matches make sense.',
      portal: {
        breadcrumb: [{ item: 'Policies' }, { item: '{{policyName}}' }, { item: 'Edit policy' }],
        settings: [
          { setting: 'Scope', value: 'Limit to {{pilotGroup}} for this stage' },
          { setting: 'User notifications', value: 'On, with policy tips' },
          { setting: 'Policy mode', value: 'Run the policy in simulation mode and show policy tips while in simulation mode' },
        ],
      },
      powershell: 'Set-DlpCompliancePolicy -Identity "{{policyName}}" -Mode TestWithNotifications',
      verify: { expected: 'A pilot user who drafts an email with a test {{sensitiveType}} sees a policy tip in Outlook.' },
      rollback: 'Set-DlpCompliancePolicy -Identity "{{policyName}}" -Mode TestWithoutNotifications',
      sources: [S.deploy, S.newPolicy],
    },
    {
      key: 'enable',
      title: 'Turn the policy on and watch it',
      diagramFocus: ['policy', 'users'],
      why: 'Only once the pilot is happy does the policy enforce its action for everyone in scope.',
      portal: {
        breadcrumb: [{ item: 'Policies' }, { item: '{{policyName}}' }, { item: 'Edit policy' }],
        settings: [
          { setting: 'Scope', value: 'Widen from {{pilotGroup}} to everyone, in stages if you can' },
          { setting: 'Policy mode', value: 'Turn it on right away' },
          { setting: 'Monitor', value: 'DLP alerts and Activity explorer' },
        ],
      },
      powershell: 'Set-DlpCompliancePolicy -Identity "{{policyName}}" -Mode Enable',
      verify: { shell: 'powershell', code: 'Get-DlpCompliancePolicy -Identity "{{policyName}}" | Format-List Name, Mode', expected: 'Mode : Enable' },
      rollback: 'Set-DlpCompliancePolicy -Identity "{{policyName}}" -Mode TestWithNotifications',
      sources: [S.deploy, S.newPolicy],
    },
  ],
  goodLooksLike: [
    { item: 'Each policy protects one clear kind of information, with an owner.' },
    { item: 'Every policy went through simulation and a pilot before enforcement.' },
    { item: 'People see policy tips before they’re blocked, and can override where the business allows.' },
    { item: 'Someone checks DLP alerts and Activity explorer regularly.' },
  ],
  teardown: 'To remove a trial policy:\n\nRemove-DlpCompliancePolicy -Identity "{{policyName}}"\n\nOr switch it back to simulation (TestWithoutNotifications) while you rethink it.',
  related: {
    tools: ['local-pii-detector', 'regex-tester', 'purview-label-planner'],
    walkthroughs: ['sensitivity-labels-dlp'],
    articles: ['finding-personal-data-in-text', 'sensitivity-and-retention-labels-plan'],
    cheatSheets: ['graph-powershell-m365'],
    guides: ['purview-sensitivity-labels', 'purview-retention-policies'],
  },
  nextSteps: [
    { label: 'Microsoft Purview sensitivity labels', href: '/guides/purview-sensitivity-labels' },
    { label: 'Sensitivity labels and DLP (walkthrough)', href: '/walkthroughs/sensitivity-labels-dlp' },
  ],
  faqs: [
    { question: 'How do I create a DLP policy in Microsoft 365?', answer: 'In the Microsoft Purview portal go to Solutions → Data Loss Prevention → Policies → + Create policy, start from a template or a custom policy, choose the locations, and run it in simulation mode first.' },
    { question: 'What is DLP simulation mode?', answer: 'The policy evaluates content and records matches, but no actions are enforced. You review the results, tune, and then turn the policy on.' },
    { question: 'What actions can a DLP policy take?', answer: 'Audit only, Block with override (the user can continue with a reason), or Block. On devices there is also Allow.' },
    { question: 'Which licence do I need for DLP?', answer: 'Microsoft 365 E3 or higher covers email, SharePoint and OneDrive. Other locations can need more; check the Microsoft Purview service description.' },
    { question: 'How do I roll out DLP safely?', answer: 'Keep the policy off for review, run it in simulation, tune, show policy tips to a pilot group, tune again, then turn it on and monitor alerts.' },
  ],
  status: 'published',
  reviewNotes: 'Written 11 Dec 2026 from Microsoft Learn: create and deploy DLP (roles, policy states, actions, rollout steps), DLP policy reference (locations, policy tips), the Learn training module (portal path, template/custom, E3 licensing), New-DlpCompliancePolicy (-Mode values, All locations) and New-DlpComplianceRule (sensitive information syntax).',
}
