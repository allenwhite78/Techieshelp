/** Cloud budgets and threshold alerts for Azure, AWS and Google Cloud, as CLI, Terraform or Bicep. Pure functions. */

export type Cloud = 'azure' | 'aws' | 'gcp'
export type Format = 'cli' | 'terraform' | 'bicep'
export type Period = 'monthly' | 'quarterly' | 'annual'
export type Threshold = { pct: number; forecast: boolean }

export type Spec = {
  cloud: Cloud
  format: Format
  name: string
  amount: number
  currency: string
  period: Period
  start: string // YYYY-MM
  thresholds: Threshold[]
  emails: string
  resourceGroup: string // Azure: empty = whole subscription
  billingAccount: string // GCP
  project: string // GCP: empty = whole billing account
}

export const DEFAULT_THRESHOLDS: Threshold[] = [{ pct: 50, forecast: false }, { pct: 80, forecast: false }, { pct: 100, forecast: false }, { pct: 100, forecast: true }]
export const MAX_NOTIFICATIONS: Record<Cloud, number> = { azure: 5, aws: 5, gcp: 50 }

export const emailsOf = (s: Spec) => s.emails.split(/[,;\s]+/).map((e) => e.trim()).filter(Boolean)
const EMAIL = /^[^\s@"'`$]+@[^\s@"'`$]+\.[^\s@"'`$]+$/
export const sorted = (t: Threshold[]) => [...t].sort((a, b) => Number(a.forecast) - Number(b.forecast) || a.pct - b.pct)

export function validate(s: Spec): string[] {
  const e: string[] = []
  if (!/^[A-Za-z0-9][A-Za-z0-9 _.-]{0,62}$/.test(s.name.trim())) e.push('Budget name: up to 63 letters, digits, spaces, dots, hyphens or underscores.')
  if (!(s.amount > 0)) e.push('Enter a budget amount above zero.')
  if (!/^[A-Z]{3}$/.test(s.currency)) e.push('Currency is a three-letter code, such as GBP or USD.')
  if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(s.start)) e.push('Start month should look like 2027-01.')
  if (!s.thresholds.length) e.push('Add at least one alert threshold.')
  if (s.thresholds.length > MAX_NOTIFICATIONS[s.cloud]) e.push(`${s.cloud === 'azure' ? 'Azure' : 'AWS'} allows ${MAX_NOTIFICATIONS[s.cloud]} alerts per budget. Create a second budget for more.`)
  if (s.thresholds.some((t) => !(t.pct > 0) || t.pct > 1000)) e.push('Thresholds must be between 1% and 1000%.')
  const keys = s.thresholds.map((t) => `${t.pct}${t.forecast}`)
  if (new Set(keys).size !== keys.length) e.push('Each threshold is listed twice.')
  const emails = emailsOf(s)
  if (s.cloud !== 'gcp' && !emails.length) e.push('Add at least one email address for the alerts.')
  for (const m of emails) if (!EMAIL.test(m)) e.push(`${m} doesn’t look like an email address.`)
  if (s.cloud === 'aws' && emails.length > 10) e.push('AWS allows 10 email subscribers per alert. Use an SNS topic or a distribution list.')
  if (s.cloud === 'azure' && emails.length > 50) e.push('Azure allows 50 email addresses per alert.')
  if (s.cloud === 'azure' && s.resourceGroup && !/^[\w().-]{1,90}$/.test(s.resourceGroup)) e.push('Resource group names are letters, digits, underscores, hyphens, dots and brackets.')
  if (s.cloud === 'gcp' && s.billingAccount && !/^[A-F0-9]{6}-[A-F0-9]{6}-[A-F0-9]{6}$/i.test(s.billingAccount)) e.push('Billing account IDs look like 012345-6789AB-CDEF01.')
  if (s.cloud === 'gcp' && s.project && !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(s.project)) e.push('GCP project IDs are 6–30 lower-case letters, digits and hyphens.')
  if (s.cloud === 'aws' && s.format === 'bicep') e.push('Bicep is Azure only.')
  return e
}

/** What each alert means in money. */
export const alertAmounts = (s: Spec) => sorted(s.thresholds).map((t) => ({ ...t, value: (s.amount * t.pct) / 100 }))

const AZ_GRAIN: Record<Period, string> = { monthly: 'Monthly', quarterly: 'Quarterly', annual: 'Annually' }
const AWS_UNIT: Record<Period, string> = { monthly: 'MONTHLY', quarterly: 'QUARTERLY', annual: 'ANNUALLY' }
const GCP_PERIOD: Record<Period, string> = { monthly: 'MONTH', quarterly: 'QUARTER', annual: 'YEAR' }
const startIso = (s: Spec) => `${s.start}-01T00:00:00Z`
const id = (s: Spec) => s.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'budget'
const notifName = (t: Threshold) => `${t.forecast ? 'Forecasted' : 'Actual'}_GreaterThan_${t.pct}_Percent`
const list = (xs: string[]) => `[${xs.map((x) => `"${x}"`).join(', ')}]`

function azureBody(s: Spec) {
  return {
    properties: {
      category: 'Cost',
      amount: s.amount,
      timeGrain: AZ_GRAIN[s.period],
      timePeriod: { startDate: startIso(s) },
      notifications: Object.fromEntries(sorted(s.thresholds).map((t) => [notifName(t), { enabled: true, operator: 'GreaterThan', threshold: t.pct, thresholdType: t.forecast ? 'Forecasted' : 'Actual', contactEmails: emailsOf(s) }])),
    },
  }
}

function azure(s: Spec): string {
  const rg = s.resourceGroup.trim()
  if (s.format === 'bicep') {
    return [
      `targetScope = '${rg ? 'resourceGroup' : 'subscription'}'`,
      '',
      `// Deploy: az deployment ${rg ? `group create -g ${rg}` : 'sub create -l uksouth'} -f budget.bicep`,
      `// The amount is in the billing currency of the subscription (${s.currency} assumed).`,
      `resource budget 'Microsoft.Consumption/budgets@2023-11-01' = {`,
      `  name: '${s.name.trim()}'`,
      '  properties: {',
      "    category: 'Cost'",
      `    amount: ${s.amount}`,
      `    timeGrain: '${AZ_GRAIN[s.period]}'`,
      '    timePeriod: {',
      `      startDate: '${startIso(s)}'`,
      '    }',
      '    notifications: {',
      ...sorted(s.thresholds).flatMap((t) => [
        `      ${notifName(t)}: {`,
        '        enabled: true',
        "        operator: 'GreaterThan'",
        `        threshold: ${t.pct}`,
        `        thresholdType: '${t.forecast ? 'Forecasted' : 'Actual'}'`,
        `        contactEmails: [${emailsOf(s).map((m) => `'${m}'`).join(', ')}]`,
        '      }',
      ]),
      '    }',
      '  }',
      '}',
    ].join('\n') + '\n'
  }
  if (s.format === 'terraform') {
    const res = rg ? 'azurerm_consumption_budget_resource_group' : 'azurerm_consumption_budget_subscription'
    return [
      rg ? `data "azurerm_resource_group" "budget" {\n  name = "${rg}"\n}\n` : 'data "azurerm_subscription" "current" {}\n',
      `# The amount is in the billing currency of the subscription (${s.currency} assumed).`,
      `resource "${res}" "${id(s)}" {`,
      `  name       = "${s.name.trim()}"`,
      rg ? '  resource_group_id = data.azurerm_resource_group.budget.id' : '  subscription_id = data.azurerm_subscription.current.id',
      `  amount     = ${s.amount}`,
      `  time_grain = "${AZ_GRAIN[s.period]}"`,
      '',
      '  time_period {',
      `    start_date = "${startIso(s)}"`,
      '  }',
      ...sorted(s.thresholds).flatMap((t) => [
        '',
        '  notification {',
        '    enabled        = true',
        '    operator       = "GreaterThan"',
        `    threshold      = ${t.pct}`,
        `    threshold_type = "${t.forecast ? 'Forecasted' : 'Actual'}"`,
        `    contact_emails = ${list(emailsOf(s))}`,
        '  }',
      ]),
      '}',
    ].join('\n') + '\n'
  }
  const scope = rg ? `/subscriptions/$SUB/resourceGroups/${rg}` : '/subscriptions/$SUB'
  return [
    '#!/usr/bin/env bash',
    '# Creates or updates the budget with the Consumption REST API (az consumption budget create has no alert options).',
    'set -euo pipefail',
    'SUB=$(az account show --query id -o tsv)',
    '',
    "cat > budget.json <<'EOF'",
    JSON.stringify(azureBody(s), null, 2),
    'EOF',
    '',
    `az rest --method put \\`,
    `  --url "https://management.azure.com${scope}/providers/Microsoft.Consumption/budgets/${encodeURIComponent(s.name.trim())}?api-version=2023-11-01" \\`,
    '  --body @budget.json',
  ].join('\n') + '\n'
}

function aws(s: Spec): string {
  if (s.format === 'terraform') {
    return [
      `resource "aws_budgets_budget" "${id(s)}" {`,
      `  name         = "${s.name.trim()}"`,
      '  budget_type  = "COST"',
      `  limit_amount = "${s.amount}"`,
      `  limit_unit   = "${s.currency}" # must match your billing currency (usually USD)`,
      `  time_unit    = "${AWS_UNIT[s.period]}"`,
      `  time_period_start = "${s.start}-01_00:00"`,
      ...sorted(s.thresholds).flatMap((t) => [
        '',
        '  notification {',
        '    comparison_operator        = "GREATER_THAN"',
        `    threshold                  = ${t.pct}`,
        '    threshold_type             = "PERCENTAGE"',
        `    notification_type          = "${t.forecast ? 'FORECASTED' : 'ACTUAL'}"`,
        `    subscriber_email_addresses = ${list(emailsOf(s))}`,
        '  }',
      ]),
      '}',
    ].join('\n') + '\n'
  }
  const budget = { BudgetName: s.name.trim(), BudgetLimit: { Amount: String(s.amount), Unit: s.currency }, TimeUnit: AWS_UNIT[s.period], BudgetType: 'COST', TimePeriod: { Start: `${s.start}-01T00:00:00Z` } }
  const notifs = sorted(s.thresholds).map((t) => ({
    Notification: { NotificationType: t.forecast ? 'FORECASTED' : 'ACTUAL', ComparisonOperator: 'GREATER_THAN', Threshold: t.pct, ThresholdType: 'PERCENTAGE' },
    Subscribers: emailsOf(s).map((m) => ({ SubscriptionType: 'EMAIL', Address: m })),
  }))
  return [
    '#!/usr/bin/env bash',
    '# Run in the management (payer) account to budget the whole organisation, or in a member account for just that account.',
    'set -euo pipefail',
    'ACCOUNT=$(aws sts get-caller-identity --query Account --output text)',
    '',
    "cat > budget.json <<'EOF'",
    JSON.stringify(budget, null, 2),
    'EOF',
    "cat > notifications.json <<'EOF'",
    JSON.stringify(notifs, null, 2),
    'EOF',
    '',
    'aws budgets create-budget --account-id "$ACCOUNT" \\',
    '  --budget file://budget.json \\',
    '  --notifications-with-subscribers file://notifications.json',
  ].join('\n') + '\n'
}

function gcp(s: Spec): string {
  const ba = s.billingAccount.trim() || '012345-6789AB-CDEF01'
  const emails = emailsOf(s)
  if (s.format === 'terraform') {
    return [
      ...(s.project ? [`data "google_project" "budget" {\n  project_id = "${s.project}"\n}\n`] : []),
      ...emails.map((m, i) => `resource "google_monitoring_notification_channel" "budget_${i + 1}" {\n  display_name = "Budget alerts: ${m}"\n  type         = "email"\n  labels = {\n    email_address = "${m}"\n  }\n}\n`),
      `resource "google_billing_budget" "${id(s)}" {`,
      `  billing_account = "${ba}"`,
      `  display_name    = "${s.name.trim()}"`,
      '',
      '  budget_filter {',
      ...(s.project ? ['    projects        = ["projects/${data.google_project.budget.number}"]'] : []),
      `    calendar_period = "${GCP_PERIOD[s.period]}"`,
      '  }',
      '',
      '  amount {',
      '    specified_amount {',
      `      currency_code = "${s.currency}" # must match the billing account currency`,
      `      units         = "${Math.round(s.amount)}"`,
      '    }',
      '  }',
      ...sorted(s.thresholds).flatMap((t) => ['', '  threshold_rules {', `    threshold_percent = ${t.pct / 100}`, `    spend_basis       = "${t.forecast ? 'FORECASTED_SPEND' : 'CURRENT_SPEND'}"`, '  }']),
      ...(emails.length ? ['', '  all_updates_rule {', `    monitoring_notification_channels = [${emails.map((_, i) => `google_monitoring_notification_channel.budget_${i + 1}.id`).join(', ')}]`, '    disable_default_iam_recipients   = false # billing admins still get emails', '  }'] : []),
      '}',
    ].join('\n') + '\n'
  }
  return [
    '#!/usr/bin/env bash',
    '# Alerts go to billing account admins and users by default.',
    emails.length ? `# For ${emails.join(', ')}: create email notification channels in Cloud Monitoring and add\n#   --notifications-rule-monitoring-notification-channels=projects/PROJECT/notificationChannels/CHANNEL_ID` : '',
    `gcloud billing budgets create --billing-account=${ba} \\`,
    `  --display-name="${s.name.trim()}" \\`,
    `  --budget-amount=${s.amount}${s.currency} \\`,
    `  --calendar-period=${GCP_PERIOD[s.period].toLowerCase()} \\`,
    ...(s.project ? [`  --filter-projects=projects/${s.project} \\`] : []),
    ...sorted(s.thresholds).map((t, i, a) => `  --threshold-rule=percent=${t.pct / 100}${t.forecast ? ',basis=forecasted-spend' : ''}${i < a.length - 1 ? ' \\' : ''}`),
  ].filter(Boolean).join('\n') + '\n'
}

export function generate(s: Spec): string {
  if (s.cloud === 'aws') return aws(s)
  if (s.cloud === 'gcp') return gcp(s)
  return azure(s)
}

export const filename = (s: Spec) => (s.format === 'bicep' ? 'budget.bicep' : s.format === 'terraform' ? 'budget.tf' : 'create-budget.sh')
