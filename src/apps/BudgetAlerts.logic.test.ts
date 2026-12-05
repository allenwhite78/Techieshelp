import { describe, expect, it } from 'vitest'
import { DEFAULT_THRESHOLDS, alertAmounts, generate, validate, type Spec } from './BudgetAlerts.logic'

const base: Spec = {
  cloud: 'azure', format: 'cli', name: 'prod-monthly', amount: 5000, currency: 'GBP', period: 'monthly', start: '2027-01',
  thresholds: DEFAULT_THRESHOLDS, emails: 'finops@contoso.com; ops@contoso.com', resourceGroup: '', billingAccount: '', project: '',
}
const balanced = (s: string) => [...s].filter((c) => c === '{').length === [...s].filter((c) => c === '}').length

describe('Budget & alert generator', () => {
  it('validates', () => {
    expect(validate(base)).toEqual([])
    expect(validate({ ...base, thresholds: [...DEFAULT_THRESHOLDS, { pct: 90, forecast: false }, { pct: 120, forecast: false }] })[0]).toMatch(/5 alerts/)
    expect(validate({ ...base, thresholds: [{ pct: 80, forecast: false }, { pct: 80, forecast: false }] })[0]).toMatch(/twice/)
    expect(validate({ ...base, emails: '' })[0]).toMatch(/email/)
    expect(validate({ ...base, cloud: 'gcp', emails: '' })).toEqual([])
    expect(validate({ ...base, emails: 'nope' })[0]).toMatch(/nope/)
    expect(validate({ ...base, start: '2027-13' })[0]).toMatch(/Start month/)
    expect(validate({ ...base, cloud: 'gcp', billingAccount: '123' })[0]).toMatch(/Billing account/)
  })
  it('works out alert amounts, actual before forecast', () => {
    expect(alertAmounts(base).map((a) => a.value)).toEqual([2500, 4000, 5000, 5000])
    expect(alertAmounts(base)[3].forecast).toBe(true)
  })
  it('generates Azure REST, Terraform and Bicep', () => {
    const cli = generate(base)
    expect(cli).toContain('Microsoft.Consumption/budgets/prod-monthly?api-version=2023-11-01')
    expect(cli).toContain('"thresholdType": "Forecasted"')
    expect(cli).toContain('"startDate": "2027-01-01T00:00:00Z"')
    const tf = generate({ ...base, format: 'terraform', resourceGroup: 'rg-app' })
    expect(tf).toContain('azurerm_consumption_budget_resource_group')
    expect(tf).toContain('contact_emails = ["finops@contoso.com", "ops@contoso.com"]')
    expect(balanced(tf)).toBe(true)
    const bicep = generate({ ...base, format: 'bicep' })
    expect(bicep).toContain("targetScope = 'subscription'")
    expect(bicep).toContain('Actual_GreaterThan_80_Percent: {')
    expect(balanced(bicep)).toBe(true)
  })
  it('generates AWS', () => {
    const cli = generate({ ...base, cloud: 'aws', currency: 'USD', period: 'quarterly' })
    expect(cli).toContain('"TimeUnit": "QUARTERLY"')
    expect(cli).toContain('"NotificationType": "FORECASTED"')
    const tf = generate({ ...base, cloud: 'aws', format: 'terraform' })
    expect(tf).toContain('time_period_start = "2027-01-01_00:00"')
    expect(balanced(tf)).toBe(true)
  })
  it('generates GCP', () => {
    const g = { ...base, cloud: 'gcp' as const, billingAccount: '012345-6789AB-CDEF01', project: 'my-project-1' }
    const cli = generate(g)
    expect(cli).toContain('--budget-amount=5000GBP')
    expect(cli).toContain('--threshold-rule=percent=1,basis=forecasted-spend')
    expect(cli).toContain('--filter-projects=projects/my-project-1')
    expect(cli.trim().endsWith('\\')).toBe(false)
    const tf = generate({ ...g, format: 'terraform' })
    expect(tf).toContain('spend_basis       = "FORECASTED_SPEND"')
    expect(tf).toContain('google_monitoring_notification_channel.budget_2.id')
    expect(balanced(tf)).toBe(true)
  })
})
