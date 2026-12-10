/**
 * G2: Azure budgets and cost alerts (operate). Sources checked 10 Dec 2026 against Microsoft Learn: Tutorial: Create
 * and manage budgets (scopes, roles, reset periods, 5 thresholds / 5 emails, actual vs forecasted, action groups at
 * subscription and resource group scope only, 8–24 h data latency, evaluated every 24 h, budgets don't stop
 * resources, actual cost without amortisation, single currency), Budgets – Create Or Update REST API
 * (api-version 2026-06-01, body shape, startDate rules) and az rest.
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  tutorial: { title: 'Tutorial: Create and manage budgets', url: `${LEARN}/azure/cost-management-billing/costs/tutorial-acm-create-budgets` },
  api: { title: 'Budgets – Create Or Update (REST API)', url: `${LEARN}/rest/api/consumption/budgets/create-or-update` },
  azRest: { title: 'az rest', url: `${LEARN}/cli/azure/reference-index#az-rest` },
  actionGroups: { title: 'Action groups', url: `${LEARN}/azure/azure-monitor/alerts/action-groups` },
}

const API = '2026-06-01'

export const azureBudgetsCostAlerts: GuideSeed = {
  slug: 'azure-budgets-cost-alerts',
  title: 'Azure budgets and cost alerts',
  summary: 'Set a monthly budget on an Azure subscription with email alerts at 50%, 80% and 100% of actual spend, plus an early warning when the forecast says you’ll overspend, so a runaway resource is spotted in days, not on the invoice.',
  outcome: 'By the end your subscription has a monthly budget with actual and forecast alerts going to a shared mailbox, optionally an action group for Teams or automation, and you know what budgets can and can’t do.',
  inShort: 'To set up Azure cost alerts, open the subscription in the Azure portal → Budgets → Add, choose a Monthly reset period and an amount, then add alert conditions: Actual at 50%, 80% and 100%, and Forecasted at 100%, sent to a shared mailbox (up to 5 conditions and 5 emails per budget). Add azure-noreply@microsoft.com to approved senders. Budgets only notify: they never stop resources. Costs arrive 8–24 hours late and budgets are checked once a day.',
  keyPoints: [
    { point: 'Budgets warn; they never stop or delete anything. Use an action group if you want automation.' },
    { point: 'Add a forecasted alert: it warns you mid-month that you’re heading over, before you are.' },
    { point: 'Cost data lags 8–24 hours and budgets are checked every 24 hours, so alerts aren’t instant.' },
    { point: 'Send alerts to a shared mailbox, not one person who might be on leave.' },
    { point: 'Budgets use actual cost without amortisation, and every subscription in scope must use one currency.' },
  ],
  guideType: 'operate',
  category: 'azure',
  vendors: ['azure'],
  product: 'Microsoft Cost Management',
  difficulty: 'beginner',
  timeMinutes: 20,
  costNote: 'Budgets and alerts are free; action groups that send SMS or voice calls are charged',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Azure portal, Azure CLI with az rest, Budgets REST API version 2026-06-01 (December 2026)',
  licences: 'None: Cost Management budgets are included with Azure subscriptions.',
  roles: [{ role: 'Cost Management Contributor (or Contributor / Owner) on the subscription to create budgets' }, { role: 'Cost Management Reader to view them' }],
  prerequisites: [
    { item: 'A subscription at least 48 hours old: newer ones can’t have budgets yet.' },
    { item: 'A shared mailbox for alerts, for example {{alertEmail}}.' },
    { item: 'A rough idea of normal monthly spend: Cost analysis shows the last few months.' },
  ],
  blastRadius: 'None to resources: budgets only send notifications. The only side effect is email (and anything an action group you add does).',
  sceneSlug: 'guide-azure-budgets',
  variables: [
    { key: 'subscriptionId', label: 'Subscription ID', default: '00000000-0000-0000-0000-000000000000', pattern: '^[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$' },
    { key: 'budgetName', label: 'Budget name', default: 'budget-monthly-subscription', pattern: '^[A-Za-z0-9_-]{1,63}$' },
    { key: 'amount', label: 'Monthly amount (billing currency)', default: '500', pattern: '^[0-9]{1,9}(\\.[0-9]{1,2})?$' },
    { key: 'startDate', label: 'Start month (first day)', default: '2027-01-01', pattern: '^20[2-9][0-9]-(0[1-9]|1[0-2])-01$', help: 'The first of a month: this month, or up to 12 months ahead.' },
    { key: 'alertEmail', label: 'Alert mailbox', default: 'cloud-costs@contoso.example', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
  ],
  steps: [
    {
      key: 'plan',
      title: 'Pick the scope, amount and thresholds',
      diagramFocus: ['subscription', 'budget'],
      why: 'A budget set too high never fires and one set too low fires every month and gets ignored. Base it on recent spend and pick thresholds that give you time to act.',
      portal: {
        breadcrumb: [{ item: 'Azure portal' }, { item: 'Cost Management' }, { item: 'Cost analysis' }],
        settings: [
          { setting: 'Scope', value: 'Subscription {{subscriptionId}}', note: 'Management group, subscription and resource group scopes are supported' },
          { setting: 'Amount', value: '{{amount}} a month', note: 'A little above normal spend' },
          { setting: 'Alerts', value: 'Actual 50%, 80%, 100%; Forecasted 100%', note: 'Up to 5 per budget' },
        ],
      },
      verify: { expected: 'You have an amount based on the last few months of Cost analysis.' },
      rollback: 'Nothing to undo: this step only reads.',
      local: true,
      sources: [S.tutorial],
    },
    {
      key: 'create',
      title: 'Create the budget',
      diagramFocus: ['budget'],
      why: 'The budget tracks actual cost against your amount and resets every month.',
      portal: {
        breadcrumb: [{ item: 'Azure portal' }, { item: 'Subscriptions' }, { item: 'Your subscription' }, { item: 'Budgets' }, { item: 'Add' }],
        settings: [
          { setting: 'Name', value: '{{budgetName}}' },
          { setting: 'Reset period', value: 'Monthly' },
          { setting: 'Creation date', value: '{{startDate}}' },
          { setting: 'Expiration date', value: 'Leave the default, or set one', note: 'Expired budgets are deleted automatically' },
          { setting: 'Amount', value: '{{amount}}', note: 'The portal suggests one from the forecast: replace it with yours' },
        ],
      },
      verify: { expected: 'The budget appears in the Budgets list with the right amount and Monthly reset.' },
      rollback: 'Delete the budget from the Budgets list. Nothing else changes.',
      sources: [S.tutorial],
    },
    {
      key: 'alerts',
      title: 'Add actual and forecasted alerts',
      diagramFocus: ['budget', 'mailbox'],
      why: 'Actual alerts tell you what’s been spent; a forecasted alert warns you mid-month that you’re on course to overspend, while there’s still time to act.',
      portal: {
        breadcrumb: [{ item: 'Budgets' }, { item: '{{budgetName}}' }, { item: 'Set alerts' }],
        settings: [
          { setting: 'Alert conditions', value: 'Actual 50%, Actual 80%, Actual 100%, Forecasted 100%' },
          { setting: 'Alert recipients (email)', value: '{{alertEmail}}', note: 'Up to 5 addresses' },
          { setting: 'Language', value: 'English (United Kingdom)' },
        ],
      },
      watchOut: 'Add azure-noreply@microsoft.com to the mailbox’s approved senders, or alerts may land in Junk Email.',
      verify: { expected: 'Four alert conditions and {{alertEmail}} show on the budget.' },
      rollback: 'Remove the alert conditions from the budget.',
      sources: [S.tutorial],
    },
    {
      key: 'action-group',
      title: 'Optional: add an action group for Teams, SMS or automation',
      diagramFocus: ['actionGroup'],
      why: 'An action group can post to a webhook, send a push notification or run an automation runbook or Logic App when a threshold is hit. Only subscription and resource group budgets support them.',
      portal: {
        breadcrumb: [{ item: 'Budgets' }, { item: '{{budgetName}}' }, { item: 'Set alerts' }, { item: 'Manage action group' }, { item: 'Add action group' }],
        settings: [
          { setting: 'Actions', value: 'Webhook, Logic App or runbook, as your team uses', note: 'SMS and voice are charged' },
          { setting: 'Use on', value: 'The 100% conditions only', note: 'Keep the earlier ones as email' },
        ],
      },
      watchOut: 'Be careful with automation that shuts things down: test it on a non-production subscription first, and never point it at anything that keeps people signed in or backed up.',
      verify: { expected: 'The action group is listed against the 100% conditions.' },
      rollback: 'Remove the action group from the alert conditions; delete it from Monitor → Alerts → Action groups if nothing else uses it.',
      sources: [S.tutorial, S.actionGroups],
    },
    {
      key: 'script',
      title: 'Or create the same budget from the command line',
      diagramFocus: ['budget', 'mailbox'],
      why: 'Microsoft recommends the Budgets REST API for scripted budgets, because the CLI and PowerShell budget commands can lag behind the latest API. az rest calls it with your Azure CLI sign-in.',
      cli: {
        tool: 'az',
        code: `az account set --subscription {{subscriptionId}}\naz rest --method put \\\n  --url "https://management.azure.com/subscriptions/{{subscriptionId}}/providers/Microsoft.Consumption/budgets/{{budgetName}}?api-version=${API}" \\\n  --body '{"properties":{"category":"Cost","amount":{{amount}},"timeGrain":"Monthly","timePeriod":{"startDate":"{{startDate}}T00:00:00Z"},"notifications":{\n    "Actual_50":{"enabled":true,"operator":"GreaterThan","threshold":50,"thresholdType":"Actual","locale":"en-gb","contactEmails":["{{alertEmail}}"]},\n    "Actual_80":{"enabled":true,"operator":"GreaterThan","threshold":80,"thresholdType":"Actual","locale":"en-gb","contactEmails":["{{alertEmail}}"]},\n    "Actual_100":{"enabled":true,"operator":"GreaterThan","threshold":100,"thresholdType":"Actual","locale":"en-gb","contactEmails":["{{alertEmail}}"]},\n    "Forecast_100":{"enabled":true,"operator":"GreaterThan","threshold":100,"thresholdType":"Forecasted","locale":"en-gb","contactEmails":["{{alertEmail}}"]}}}}'`,
      },
      watchOut: 'startDate must be the first of a month, in the current month or up to 12 months ahead. Leaving out endDate makes the budget run for 10 years.',
      verify: { shell: 'bash', code: `az rest --method get --url "https://management.azure.com/subscriptions/{{subscriptionId}}/providers/Microsoft.Consumption/budgets/{{budgetName}}?api-version=${API}" --query "{amount:properties.amount, grain:properties.timeGrain, alerts:length(properties.notifications)}"`, expected: 'amount {{amount}}, grain "Monthly", alerts 4.' },
      rollback: `az rest --method delete --url "https://management.azure.com/subscriptions/{{subscriptionId}}/providers/Microsoft.Consumption/budgets/{{budgetName}}?api-version=${API}"`,
      sources: [S.api, S.azRest, S.tutorial],
    },
    {
      key: 'teams',
      title: 'Give big teams their own resource group budgets',
      diagramFocus: ['rgBudget'],
      why: 'A subscription budget tells you spend is high, not whose. Resource group budgets, or a filter by tag or service, send the alert to the team that can fix it.',
      portal: {
        breadcrumb: [{ item: 'Resource groups' }, { item: 'The team’s resource group' }, { item: 'Budgets' }, { item: 'Add' }],
        settings: [
          { setting: 'Filters', value: 'Optional: a service or tag', note: 'For Azure consumption only, filter Publisher Type = Azure and Charge Type = Usage' },
          { setting: 'Recipients', value: 'The owning team’s shared mailbox' },
        ],
      },
      verify: { expected: 'Each large team’s resource group has a budget that emails that team.' },
      rollback: 'Delete the resource group budget.',
      sources: [S.tutorial],
    },
    {
      key: 'verify',
      title: 'Check it’s working',
      diagramFocus: ['budget', 'mailbox'],
      why: 'Budgets are quiet until a threshold is crossed, so check the tracking rather than waiting for an email.',
      portal: {
        breadcrumb: [{ item: 'Subscriptions' }, { item: 'Your subscription' }, { item: 'Budgets' }],
        settings: [
          { setting: 'Current cost vs budget', value: 'Shows this month’s spend so far', note: 'Data is typically 8–24 hours behind' },
          { setting: 'Alerts', value: 'Sent within about an hour of the daily evaluation' },
        ],
      },
      verify: { expected: 'The budget shows a current-month percentage, and the next alert you expect matches your spend.' },
      rollback: 'Nothing to undo: this step only reads.',
      sources: [S.tutorial],
    },
  ],
  goodLooksLike: [
    { item: 'Every subscription has a monthly budget with actual alerts at 50/80/100% and a forecasted alert at 100%.' },
    { item: 'Alerts go to a shared mailbox that allows azure-noreply@microsoft.com.' },
    { item: 'Large teams have resource group budgets that email them directly.' },
    { item: 'Nobody expects the budget to stop resources.' },
  ],
  related: {
    tools: ['budget-alert-generator', 'tag-strategy-builder', 'idle-resource-finder', 'dev-test-shutdown-savings'],
    walkthroughs: ['finops-cost-allocation', 'azure-landing-zone', 'azure-policy-effects'],
    articles: ['cloud-budgets-and-alerts', 'cloud-tagging-strategy', 'find-idle-cloud-resources-waste'],
    cheatSheets: ['azure-cli'],
    guides: ['azure-hub-and-spoke-network'],
  },
  nextSteps: [
    { label: 'Cloud Budget & Alert Generator', href: '/apps/budget-alert-generator' },
    { label: 'Cloud Tagging Strategy Builder', href: '/apps/tag-strategy-builder' },
    { label: 'Idle Cloud Resource Finder', href: '/apps/idle-resource-finder' },
  ],
  faqs: [
    { question: 'Will an Azure budget stop my resources when I hit it?', answer: 'No. Budgets only send notifications; resources keep running and consumption isn’t stopped. An action group can trigger your own automation if you want something to happen.' },
    { question: 'Why didn’t my alert fire straight away?', answer: 'Cost data typically arrives 8–24 hours after use, budgets are evaluated every 24 hours, and emails go out within about an hour of that evaluation.' },
    { question: 'What’s the difference between an actual and a forecasted alert?', answer: 'An actual alert fires when spend so far crosses the threshold. A forecasted alert fires when Azure projects that spend will cross it by the end of the period.' },
    { question: 'How many alerts can one budget have?', answer: 'Up to five thresholds and five email addresses per budget. Thresholds can be from 0.01% to 1000%.' },
    { question: 'Do budgets include reservations?', answer: 'Budgets use actual cost, which now includes reservation and purchase charges, without amortisation. Filter to Charge Type = Usage to track consumption only.' },
  ],
  status: 'published',
  reviewNotes: 'Written 10 Dec 2026 from Microsoft Learn: Create and manage budgets (portal path, scopes, Reader/Contributor/Owner and Cost Management roles, reset periods, expiry deletes, 5 thresholds 0.01–1000% and 5 emails, actual vs forecasted, azure-noreply@microsoft.com, action groups only at subscription/RG scope, 8–24 h latency, 24 h evaluation, ~1 h email, 48 h for new subscriptions, budgets don’t stop resources, actual cost without amortisation incl. RI/purchases, Publisher Type/Charge Type filter, single currency, REST recommended over CLI/PowerShell). REST body and startDate/endDate rules from Budgets – Create Or Update, api-version 2026-06-01. The GET/DELETE URLs follow the same resource path (standard ARM pattern; not shown on the create page). The tutorial also says budgets created with PowerShell don’t send notifications, so the guide doesn’t use New-AzConsumptionBudget.',
}
