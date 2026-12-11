/**
 * G2: Log Analytics workspace and alerts (deploy). Sources checked 10 Dec 2026 against Microsoft Learn: Collect data
 * from VMs with Azure Monitor Agent (Monitor → Data Collection Rules → Create; DCR Region must match the workspace;
 * adding VMs installs AMA and creates associations; data sources by OS; up to 10 sources; up to 5 minutes; check
 * Heartbeat then Event/Perf/Syslog; duplicate collection costs more), Create a log search alert rule (Monitor →
 * Alerts → Create → Alert rule; Custom log search; measure, aggregation, dimensions up to six; static or dynamic
 * threshold; frequency 1 min–24 h; default 5-minute lookback and override up to 2 days; Actions tab; managed identity
 * recommended and needs Reader on the workspace; each dimension combination charged separately), and the
 * az monitor log-analytics workspace and az monitor action-group references.
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  dcr: { title: 'Collect data from virtual machines with Azure Monitor Agent', url: `${LEARN}/azure/azure-monitor/vm/data-collection` },
  alert: { title: 'Create or edit a log search alert rule', url: `${LEARN}/azure/azure-monitor/alerts/alerts-create-log-alert-rule` },
  wsCli: { title: 'az monitor log-analytics workspace', url: `${LEARN}/cli/azure/monitor/log-analytics/workspace` },
  agCli: { title: 'az monitor action-group', url: `${LEARN}/cli/azure/monitor/action-group` },
}

export const azureLogAnalyticsAlerts: GuideSeed = {
  slug: 'azure-log-analytics-alerts',
  title: 'Log Analytics workspace and alerts',
  summary: 'Send your VMs’ events, performance counters and syslog to a Log Analytics workspace with the Azure Monitor Agent, then get an email when a server stops reporting, using a log search alert and an action group.',
  outcome: 'By the end your VMs report into a Log Analytics workspace through a data collection rule, and an alert emails the operations mailbox within minutes of a VM going quiet.',
  inShort: 'To monitor VMs with Log Analytics, create a workspace (az monitor log-analytics workspace create), create a data collection rule in Monitor → Data Collection Rules in the same Region, add the VMs (the Azure Monitor Agent installs itself) and choose Windows events, performance counters or Syslog. Check the Heartbeat table, create an action group that emails the team, then create a log search alert on a Heartbeat query, split by Computer, with a managed identity that has Reader on the workspace.',
  keyPoints: [
    { point: 'Adding VMs to a data collection rule in the portal installs the Azure Monitor Agent for you.' },
    { point: 'The data collection rule must be in the same Region as the workspace.' },
    { point: 'Collect only what you’ll use: duplicate rules and noisy sources cost money.' },
    { point: 'Split alerts by Computer so each server alerts on its own, but avoid high-cardinality columns: every combination is charged.' },
    { point: 'Give log alerts a managed identity with Reader on the workspace.' },
  ],
  guideType: 'deploy',
  category: 'monitoring',
  vendors: ['azure'],
  product: 'Azure Monitor',
  difficulty: 'beginner',
  timeMinutes: 45,
  costNote: 'Log Analytics charges by data ingested and retained; log alert rules are charged per rule and evaluation frequency. Check the Azure pricing calculator for your Region',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Azure portal, Azure CLI, Azure Monitor Agent on Windows and Linux VMs (December 2026)',
  licences: 'None beyond your Azure subscription.',
  roles: [{ role: 'Monitoring Contributor on the resource group' }, { role: 'Log Analytics Contributor on the workspace' }, { role: 'Virtual Machine Contributor on the VMs (so the agent can be installed)' }],
  prerequisites: [
    { item: 'One or more Azure VMs to monitor (or Azure Arc-enabled servers).' },
    { item: 'A shared mailbox for alerts, for example {{alertEmail}}.' },
  ],
  blastRadius: 'Installs the Azure Monitor Agent on the selected VMs and starts sending their logs to the workspace. No other change to the VMs.',
  sceneSlug: 'guide-azure-log-analytics',
  variables: [
    { key: 'rg', label: 'Resource group', default: 'rg-monitor-uks-001', pattern: '^[A-Za-z0-9._()-]{1,89}[A-Za-z0-9_()-]$' },
    { key: 'location', label: 'Azure Region', default: 'uksouth', pattern: '^[a-z0-9]{3,30}$' },
    { key: 'workspace', label: 'Workspace name', default: 'log-ops-uks-001', pattern: '^[A-Za-z0-9-]{4,63}$' },
    { key: 'retentionDays', label: 'Retention (days)', default: '30', pattern: '^([3-9][0-9]|[1-6][0-9]{2}|7[0-2][0-9]|730)$' },
    { key: 'alertEmail', label: 'Alert mailbox', default: 'ops-alerts@contoso.example', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
  ],
  steps: [
    {
      key: 'workspace',
      title: 'Create the Log Analytics workspace',
      diagramFocus: ['workspace'],
      why: 'The workspace stores the logs and is what your queries and alerts run against.',
      cli: { tool: 'az', code: 'az group create --name {{rg}} --location {{location}}\naz monitor log-analytics workspace create --resource-group {{rg}} --workspace-name {{workspace}} \\\n  --location {{location}} --retention-time {{retentionDays}}' },
      verify: { shell: 'bash', code: 'az monitor log-analytics workspace show --resource-group {{rg}} --workspace-name {{workspace}} --query "{state:provisioningState, days:retentionInDays}" --output tsv', expected: 'Succeeded  {{retentionDays}}' },
      rollback: 'az monitor log-analytics workspace delete --resource-group {{rg}} --workspace-name {{workspace}}',
      sources: [S.wsCli],
    },
    {
      key: 'dcr',
      title: 'Create a data collection rule',
      diagramFocus: ['dcr', 'workspace'],
      why: 'The data collection rule says what to collect and where to send it. Keeping it to what you’ll actually query keeps costs down.',
      portal: {
        breadcrumb: [{ item: 'Azure portal' }, { item: 'Monitor' }, { item: 'Data Collection Rules' }, { item: 'Create' }],
        settings: [
          { setting: 'Rule name', value: 'dcr-vm-baseline' },
          { setting: 'Region', value: '{{location}}', note: 'Must match the workspace' },
          { setting: 'Collect and deliver → Add new dataflow', value: 'Windows events (Critical, Error, Warning) or Syslog; a few performance counters' },
          { setting: 'Destination', value: 'Log Analytics workspace {{workspace}}' },
        ],
      },
      watchOut: 'Don’t point two rules with the same source at one VM, or collect security events here if Microsoft Sentinel already does: duplicate data is billed twice.',
      verify: { expected: 'dcr-vm-baseline is listed under Data Collection Rules with your data sources and the workspace as destination.' },
      rollback: 'Delete the data collection rule; associated VMs stop sending that data.',
      sources: [S.dcr],
    },
    {
      key: 'vms',
      title: 'Add the VMs (the agent installs itself)',
      diagramFocus: ['vms', 'dcr'],
      why: 'Adding VMs on the rule’s Resources tab installs the Azure Monitor Agent where needed and creates the association, which Microsoft recommends over installing the agent separately.',
      portal: {
        breadcrumb: [{ item: 'Data Collection Rules' }, { item: 'dcr-vm-baseline' }, { item: 'Resources' }, { item: 'Add' }],
        settings: [{ setting: 'Resources', value: 'The VMs to monitor', note: 'For flexible scale sets, add each VM' }],
      },
      verify: { expected: 'Each VM shows under Resources, and has the AzureMonitorWindowsAgent or AzureMonitorLinuxAgent extension.' },
      rollback: 'Remove the VM from the rule’s Resources; uninstall the agent extension if nothing else uses it.',
      sources: [S.dcr],
    },
    {
      key: 'heartbeat',
      title: 'Check the data is arriving',
      diagramFocus: ['workspace'],
      why: 'The Heartbeat table proves each agent is talking to the workspace. Data can take up to five minutes to appear.',
      portal: {
        breadcrumb: [{ item: 'Log Analytics workspaces' }, { item: '{{workspace}}' }, { item: 'Logs' }],
        settings: [{ setting: 'Query', value: 'Heartbeat | summarize LastSeen = max(TimeGenerated) by Computer' }],
      },
      verify: { expected: 'One row per VM with a LastSeen time in the last few minutes; then check Event, Perf or Syslog for data.' },
      rollback: 'Nothing to undo: this step only reads.',
      sources: [S.dcr],
    },
    {
      key: 'action-group',
      title: 'Create an action group for the team',
      diagramFocus: ['actionGroup'],
      why: 'Alerts send through action groups, so one group can be reused by every rule.',
      cli: { tool: 'az', code: 'az monitor action-group create --resource-group {{rg}} --name ag-ops-email --short-name opsemail \\\n  --action email ops {{alertEmail}}' },
      verify: { shell: 'bash', code: 'az monitor action-group show --resource-group {{rg}} --name ag-ops-email --query "emailReceivers[].emailAddress" --output tsv', expected: '{{alertEmail}}' },
      rollback: 'az monitor action-group delete --resource-group {{rg}} --name ag-ops-email',
      sources: [S.agCli],
    },
    {
      key: 'alert',
      title: 'Alert when a VM stops reporting',
      diagramFocus: ['alert', 'workspace', 'actionGroup'],
      why: 'A missing heartbeat is the simplest signal that a server is down or its agent is broken. Splitting by Computer gives one alert per server.',
      portal: {
        breadcrumb: [{ item: 'Monitor' }, { item: 'Alerts' }, { item: '+ Create' }, { item: 'Alert rule' }],
        settings: [
          { setting: 'Scope', value: 'Workspace {{workspace}}' },
          { setting: 'Condition → Custom log search', value: 'Heartbeat | summarize LastSeen = max(TimeGenerated) by Computer | where LastSeen < ago(15m)' },
          { setting: 'Measure / threshold', value: 'Table rows, greater than 0' },
          { setting: 'Split by dimensions', value: 'Computer' },
          { setting: 'Frequency of evaluation', value: '5 minutes' },
          { setting: 'Override query time range', value: '24 hours', note: 'Under Advanced options. A VM that stopped reporting stays in the results for a day; with a shorter range it drops out and the alert resolves itself' },
          { setting: 'Actions', value: 'ag-ops-email' },
          { setting: 'Identity', value: 'System-assigned, with Reader on {{workspace}}' },
        ],
      },
      watchOut: 'Each dimension value becomes its own alert and is charged separately. Split by Computer, not by anything that changes every row, such as a time or a GUID.',
      verify: { expected: 'Stop a test VM: within about 20 minutes {{alertEmail}} gets an alert naming it.' },
      rollback: 'Disable or delete the rule under Monitor → Alerts → Alert rules.',
      sources: [S.alert],
    },
  ],
  goodLooksLike: [
    { item: 'Every VM is associated with a data collection rule and appears in Heartbeat.' },
    { item: 'Rules collect only what someone queries or alerts on.' },
    { item: 'A heartbeat alert, split by Computer, emails a shared mailbox through an action group.' },
    { item: 'Retention matches how long you actually need the logs.' },
  ],
  teardown: 'To remove a trial, delete the alert rule and data collection rule in the portal, then:\n\naz monitor action-group delete --resource-group {{rg}} --name ag-ops-email\naz monitor log-analytics workspace delete --resource-group {{rg}} --workspace-name {{workspace}}\n\nUninstall the Azure Monitor Agent extension from the VMs if nothing else uses it. A deleted workspace can be recovered for a short time.',
  related: {
    tools: ['regex-tester', 'windows-event-id-lookup', 'sla-downtime-calculator'],
    walkthroughs: ['azure-landing-zone', 'slo-error-budget-burn'],
    articles: ['slo-error-budget-burn-rate-alerts'],
    cheatSheets: ['kql', 'azure-cli'],
    guides: ['azure-budgets-cost-alerts', 'azure-backup-vms'],
  },
  nextSteps: [
    { label: 'KQL cheat sheet', href: '/cheat-sheets/kql' },
    { label: 'Windows Event ID Lookup', href: '/apps/windows-event-id-lookup' },
    { label: 'Azure budgets and cost alerts', href: '/guides/azure-budgets-cost-alerts' },
  ],
  faqs: [
    { question: 'Do I need to install the Azure Monitor Agent separately?', answer: 'No. Adding VMs to a data collection rule in the portal installs the agent where needed and creates the association; Microsoft recommends this method.' },
    { question: 'Why isn’t my data collection rule sending data?', answer: 'Check the rule is in the same Region as the workspace, the VM is listed under its Resources, and the Heartbeat table shows the VM. Data can take up to five minutes to arrive.' },
    { question: 'How do I alert when a VM stops sending heartbeats?', answer: 'Use a log search alert on the Heartbeat table that returns computers whose last heartbeat is older than a few minutes, split by Computer, with the query time range overridden to cover the gap.' },
    { question: 'What identity should a log alert rule use?', answer: 'A managed identity (system- or user-assigned) with Reader on every workspace the query uses. With None, the rule uses the permissions of whoever last edited it.' },
    { question: 'How do I keep Log Analytics costs down?', answer: 'Collect only the data you query or alert on, avoid duplicate data collection rules on the same VM, and set retention to what you actually need.' },
  ],
  status: 'published',
  reviewNotes: 'Written 10 Dec 2026 from Microsoft Learn: Collect data from VMs with AMA (portal path, Region match, Resources tab installs AMA and associates, data sources and destinations, ≤10 sources, ≤5 min, Heartbeat check, duplicate data billed), Create a log search alert rule (portal path, Custom log search, measure/aggregation/dimensions ≤6, threshold, frequency 1 min–24 h, default 5-minute lookback and override ≤2 days, Actions tab, managed identity recommended with Reader, each combination charged). Workspace and action group CLI per their references (flags checked by the freshness CI). The heartbeat KQL is our own query using ago() with a timespan literal, as the alert page allows.',
}
