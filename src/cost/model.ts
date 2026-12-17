/**
 * Cloud Cost Explorer's internal table: a subset of FOCUS (FinOps Open Cost and Usage Specification) columns,
 * named as FOCUS names them, so the SQL console reads like the spec. Every import, whatever its format, lands
 * here (premium studios handoff §3.2). Money is DECIMAL(38,10): exact, never floating point.
 */
export const COSTS_TABLE = 'costs'

export type CostFormat = 'focus' | 'aws-cur2' | 'azure-actual' | 'azure-amortized' | 'gcp-billing' | 'oci-cost'
export const FORMAT_LABEL: Record<CostFormat, string> = {
  focus: 'FOCUS export',
  'aws-cur2': 'AWS Cost and Usage Report 2.0',
  'azure-actual': 'Azure cost details (actual cost)',
  'azure-amortized': 'Azure cost details (amortized cost)',
  'gcp-billing': 'Google Cloud billing export (BigQuery)',
  'oci-cost': 'OCI cost report',
}

/** The columns of `costs`, in order, with their SQL types. */
export const COST_COLUMNS = [
  ['ProviderName', 'VARCHAR'],
  ['BillingAccountId', 'VARCHAR'],
  ['BillingAccountName', 'VARCHAR'],
  ['SubAccountId', 'VARCHAR'],
  ['SubAccountName', 'VARCHAR'],
  ['BillingCurrency', 'VARCHAR'],
  ['BillingPeriodStart', 'TIMESTAMP'],
  ['ChargePeriodStart', 'TIMESTAMP'],
  ['ChargePeriodEnd', 'TIMESTAMP'],
  ['ChargeCategory', 'VARCHAR'],
  ['ChargeClass', 'VARCHAR'],
  ['ChargeDescription', 'VARCHAR'],
  ['ServiceName', 'VARCHAR'],
  ['RegionId', 'VARCHAR'],
  ['ResourceId', 'VARCHAR'],
  ['ResourceName', 'VARCHAR'],
  ['Tags', 'VARCHAR'],
  ['CommitmentDiscountId', 'VARCHAR'],
  ['CommitmentDiscountName', 'VARCHAR'],
  ['CommitmentDiscountType', 'VARCHAR'],
  ['CommitmentDiscountStatus', 'VARCHAR'],
  ['ConsumedQuantity', 'DECIMAL(38,10)'],
  ['ConsumedUnit', 'VARCHAR'],
  ['BilledCost', 'DECIMAL(38,10)'],
  ['EffectiveCost', 'DECIMAL(38,10)'],
  ['ListCost', 'DECIMAL(38,10)'],
  ['InvoiceId', 'VARCHAR'],
  ['x_CommitmentEndDate', 'TIMESTAMP'],
  ['x_ChargeKind', 'VARCHAR'],
  ['x_SourceFile', 'VARCHAR'],
  ['x_SourceFormat', 'VARCHAR'],
] as const

/**
 * x_ChargeKind: one plain value per row for the "include credits, refunds and tax" switches, whatever the source
 * called it: usage, purchase, tax, credit, refund, adjustment.
 */
export const CHARGE_KINDS = ['usage', 'purchase', 'tax', 'credit', 'refund', 'adjustment'] as const

export type CostColumn = (typeof COST_COLUMNS)[number][0]
