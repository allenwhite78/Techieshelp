/**
 * G2: Microsoft Defender for Cloud baseline (baseline). Sources checked 10 Dec 2026 against Microsoft Learn: Connect
 * Azure subscriptions (enabling gives Foundational CSPM, recommendations, inventory, secure score and MCSB compliance;
 * Environment settings → Enable all or per plan; disabling stops collection but leaves extensions; 30-day trial,
 * Defender for Storage malware scanning charged from day one), Configure email notifications (Environment settings →
 * Email notifications; roles and addresses; severity and attack path thresholds; owners get high by default; daily
 * limits; Security Admin, Owner or Contributor), Secure score (where it appears; MCSB only; classic vs risk-based;
 * Max score and Potential score increase; a control counts only when all its recommendations are fixed; Fix and
 * Enforce/Deny), and az security pricing.
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  connect: { title: 'Connect your Azure subscriptions to Defender for Cloud', url: `${LEARN}/azure/defender-for-cloud/connect-azure-subscription` },
  email: { title: 'Configure email notifications for alerts and attack paths', url: `${LEARN}/azure/defender-for-cloud/configure-email-notifications` },
  score: { title: 'Secure score in Defender for Cloud', url: `${LEARN}/azure/defender-for-cloud/secure-score-security-controls` },
  pricingCli: { title: 'az security pricing', url: `${LEARN}/cli/azure/security/pricing` },
}

export const defenderForCloudBaseline: GuideSeed = {
  slug: 'defender-for-cloud-baseline',
  title: 'Microsoft Defender for Cloud baseline',
  summary: 'Get the free foundations of Microsoft Defender for Cloud working on an Azure subscription (security recommendations, secure score and the Microsoft cloud security benchmark), send alerts to a mailbox someone reads, and decide deliberately which paid Defender plans are worth turning on.',
  outcome: 'By the end the subscription is in Defender for Cloud with alert emails going to your security mailbox, you know your secure score and the controls that would raise it most, and any paid plans are on because you chose them.',
  inShort: 'To baseline Defender for Cloud, open Defender for Cloud → Environment settings → your subscription, which gives Foundational CSPM (recommendations, secure score and Microsoft cloud security benchmark compliance). Set Email notifications to your security mailbox at Medium severity or higher, work through Recommendations by Max score and Potential score increase, use Enforce or Deny to stop new problems, and enable paid plans (such as Defender for Servers) only where you need them; most have a 30-day trial.',
  keyPoints: [
    { point: 'The free Foundational CSPM gives recommendations, secure score and benchmark compliance at no cost.' },
    { point: 'By default only subscription owners get high-severity alert emails: add a security mailbox.' },
    { point: 'A secure score control only adds points when every recommendation in it is fixed for every resource.' },
    { point: 'Paid plans have a 30-day trial (Defender for Storage malware scanning is charged from day one): put a review date in the diary.' },
    { point: 'Use Enforce or Deny on recommendations to stop new non-compliant resources appearing.' },
  ],
  guideType: 'baseline',
  category: 'azure',
  vendors: ['azure'],
  product: 'Microsoft Defender for Cloud',
  difficulty: 'beginner',
  timeMinutes: 45,
  costNote: 'Foundational CSPM is free. Paid Defender plans are charged per protected resource after a 30-day trial; Defender for Storage malware scanning is charged from day one. Check the Azure pricing calculator',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Azure portal, Azure CLI (az security), Microsoft Defender portal (December 2026)',
  licences: 'None for the foundations. Paid plans are pay-as-you-go per resource.',
  roles: [{ role: 'Security Admin on the subscription (or Owner / Contributor)' }, { role: 'Security Reader to review recommendations and alerts' }],
  prerequisites: [
    { item: 'An Azure subscription, {{subscriptionId}}.' },
    { item: 'A security mailbox someone reads, for example {{securityEmail}}.' },
  ],
  blastRadius: 'Turning on paid plans deploys monitoring components to protected resources and starts charging after the trial. Enforce/Deny settings block new resources that don’t comply.',
  productionWarning: 'Deny blocks deployments that don’t meet the recommendation, including your own pipelines. Start with Enforce (fix automatically) or audit, and tell the teams who deploy.',
  sceneSlug: 'guide-defender-for-cloud',
  variables: [
    { key: 'subscriptionId', label: 'Subscription ID', default: '00000000-0000-0000-0000-000000000000', pattern: '^[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$' },
    { key: 'securityEmail', label: 'Security mailbox', default: 'security@contoso.example', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
  ],
  steps: [
    {
      key: 'foundations',
      title: 'Check the subscription is in Defender for Cloud',
      diagramFocus: ['subscription', 'dfc'],
      why: 'Enabling Defender for Cloud on a subscription gives Foundational CSPM for free: security recommendations, asset inventory, secure score and compliance with the Microsoft cloud security benchmark.',
      portal: {
        breadcrumb: [{ item: 'Azure portal' }, { item: 'Microsoft Defender for Cloud' }, { item: 'Environment settings' }, { item: 'Your subscription' }],
        settings: [{ setting: 'Plans', value: 'Review which are on; leave paid ones until step 4' }],
      },
      cli: { tool: 'az', code: 'az account set --subscription {{subscriptionId}}\naz security pricing list --output table' },
      verify: { expected: 'The subscription appears under Environment settings, and the plan list shows which plans are Free and which Standard.' },
      rollback: 'Nothing to undo: this step only reads.',
      sources: [S.connect, S.pricingCli],
    },
    {
      key: 'email',
      title: 'Send alerts to your security mailbox',
      diagramFocus: ['dfc', 'mailbox'],
      why: 'Out of the box only subscription owners get emails, and only for high-severity alerts. A shared security mailbox means alerts reach someone even when an owner is away.',
      portal: {
        breadcrumb: [{ item: 'Defender for Cloud' }, { item: 'Environment settings' }, { item: 'Your subscription' }, { item: 'Email notifications' }],
        settings: [
          { setting: 'All users with the following roles', value: 'Owner' },
          { setting: 'Additional email addresses', value: '{{securityEmail}}' },
          { setting: 'Notify about alerts with the following severity (or higher)', value: 'Medium' },
          { setting: 'Notify about attack paths with the following risk level (or higher)', value: 'High' },
        ],
      },
      watchOut: 'Emails are rate-limited per address (for example four high-severity alert emails a day), so treat email as a prompt to look in the portal, not the full record.',
      verify: { expected: 'The settings save, showing {{securityEmail}} and Medium severity.' },
      rollback: 'Remove the address or set the severity back to High.',
      sources: [S.email],
    },
    {
      key: 'score',
      title: 'Read your secure score and pick what to fix first',
      diagramFocus: ['dfc', 'recommendations'],
      why: 'The score turns hundreds of findings into one number. The controls with the biggest potential increase are usually the best use of your time.',
      portal: {
        breadcrumb: [{ item: 'Defender for Cloud' }, { item: 'Recommendations' }, { item: 'Switch to classic view' }, { item: 'Secure score recommendations' }],
        settings: [
          { setting: 'Sort by', value: 'Potential score increase (or Max score)' },
          { setting: 'Start with', value: 'The top two or three controls' },
        ],
      },
      watchOut: 'A control only adds points once every recommendation in it is fixed on every resource: finish one control rather than half of several. This is the classic secure score; the risk-based Cloud Secure Score in the Microsoft Defender portal is a different model, so don’t compare the two numbers.',
      verify: { expected: 'You have a short list of controls to work on, with owners.' },
      rollback: 'Nothing to undo: this step only reads.',
      sources: [S.score],
    },
    {
      key: 'plans',
      title: 'Decide which paid plans you need',
      diagramFocus: ['plans'],
      why: 'Paid plans add threat detection for specific resource types, such as Defender for Servers or Storage. Turn on what protects your real risks, during the free trial, and review before it ends.',
      cli: { tool: 'az', code: '# Example: Defender for Servers (choose P1 or P2 in the portal or with --subplan)\naz security pricing create --name VirtualMachines --tier standard --subplan P2' },
      portal: {
        breadcrumb: [{ item: 'Environment settings' }, { item: 'Your subscription' }],
        settings: [
          { setting: 'Each plan', value: 'On only if you’ll act on its alerts' },
          { setting: 'Trial', value: '30 days (or until a usage limit); Storage malware scanning is charged from day one' },
        ],
      },
      watchOut: 'Turning a plan off later stops its data collection, but the components it deployed stay installed until you remove them.',
      verify: { shell: 'bash', code: 'az security pricing show --name VirtualMachines --query "{tier:pricingTier, subplan:subPlan}" --output tsv', expected: 'Standard and the sub-plan you chose.' },
      rollback: 'az security pricing create --name VirtualMachines --tier free',
      sources: [S.connect, S.pricingCli],
    },
    {
      key: 'fix',
      title: 'Fix, then stop the same problems coming back',
      diagramFocus: ['recommendations'],
      why: 'Fixing existing resources raises the score; Enforce and Deny stop new resources being deployed with the same problem.',
      portal: {
        breadcrumb: [{ item: 'Recommendations' }, { item: 'A recommendation' }],
        settings: [
          { setting: 'Fix', value: 'Where offered, to remediate selected resources' },
          { setting: 'Enforce / Deny', value: 'For controls you’ve fully fixed, so new resources comply' },
        ],
      },
      verify: { expected: 'The control’s resources show as healthy, and the score rises after the next recalculation (every eight hours).' },
      rollback: 'Remove the Enforce or Deny assignment if it blocks a legitimate deployment.',
      sources: [S.score],
    },
    {
      key: 'review',
      title: 'Make it a regular review',
      diagramFocus: ['dfc'],
      why: 'Recommendations change as you add resources and as Microsoft updates the benchmark. A short regular review keeps the score honest.',
      portal: {
        settings: [
          { setting: 'Weekly', value: 'New high-severity alerts and recommendations' },
          { setting: 'Monthly', value: 'Secure score trend and the next controls to fix' },
          { setting: 'Before each trial ends', value: 'Keep or turn off each paid plan' },
        ],
      },
      verify: { expected: 'A recurring review with an owner is in the calendar.' },
      rollback: 'Nothing to undo.',
      local: true,
      sources: [S.score, S.connect],
    },
  ],
  goodLooksLike: [
    { item: 'Every subscription is in Defender for Cloud with alert emails to a security mailbox.' },
    { item: 'The secure score is tracked, with the top controls being worked through to completion.' },
    { item: 'Paid plans are on only where their alerts are acted on, and were reviewed before the trial ended.' },
    { item: 'Fully fixed controls use Enforce or Deny so they stay fixed.' },
  ],
  related: {
    tools: ['compliance-readiness-mapper', 'well-architected-checklist', 'tag-strategy-builder'],
    walkthroughs: ['azure-policy-effects', 'azure-landing-zone'],
    articles: ['cloud-tagging-strategy'],
    cheatSheets: ['azure-cli', 'kql'],
    guides: ['azure-log-analytics-alerts', 'azure-budgets-cost-alerts'],
  },
  nextSteps: [
    { label: 'Log Analytics workspace and alerts', href: '/guides/azure-log-analytics-alerts' },
    { label: 'Azure Policy effects (walkthrough)', href: '/walkthroughs/azure-policy-effects' },
    { label: 'Compliance Readiness Mapper', href: '/apps/compliance-readiness-mapper' },
  ],
  faqs: [
    { question: 'Is Microsoft Defender for Cloud free?', answer: 'The foundations are: Foundational CSPM gives recommendations, secure score, asset inventory and Microsoft cloud security benchmark compliance at no cost. Paid Defender plans are charged per resource after a 30-day trial.' },
    { question: 'Who gets Defender for Cloud alert emails by default?', answer: 'Subscription owners, for high-severity alerts and attack paths. Add a security mailbox and lower the threshold in Email notifications.' },
    { question: 'Why didn’t my secure score go up after fixing a recommendation?', answer: 'A control only adds points when all its recommendations are fixed on all resources, and scores are recalculated every eight hours.' },
    { question: 'What happens when I turn a Defender plan off?', answer: 'Data collection stops after a short time, but the extensions it deployed aren’t uninstalled.' },
    { question: 'Which recommendations count towards secure score?', answer: 'Only built-in Microsoft cloud security benchmark recommendations that are generally available, not preview ones.' },
  ],
  status: 'published',
  reviewNotes: 'Written 10 Dec 2026 from Microsoft Learn: Connect Azure subscriptions (Foundational CSPM contents, Environment settings, enable all/per plan, disabling leaves extensions, 30-day trial and malware scanning charged from day one), email notifications (path, labels, defaults, rate limits, roles), secure score (locations, MCSB only, classic vs risk-based, Max score / Potential score increase, all-recommendations rule, eight-hour recalculation, Fix and Enforce/Deny). az security pricing per its reference (example uses VirtualMachines, standard, P2); the free tier rollback value is checked by the freshness CI.',
}
