/**
 * How each supported export becomes the `costs` table. Each mapping returns one SELECT that produces exactly
 * COST_COLUMNS, in order, from a file read with every column as text. The column-by-column reasoning, with the
 * provider documentation each rule comes from and the date it was checked, is in ./MAPPINGS.md; keep the two
 * in step (mappings.test.ts checks every rule there names a column used here).
 */
import { ident, lit } from '../../engines/sql/engine'
import type { CostFormat } from '../model'
import { is, money, picker, ts } from './sqlutil'

export type MappingInput = { headers: string[]; source: string; sourceName: string; format: CostFormat }
export type Mapping = {
  /** SELECT producing COST_COLUMNS from {source}. */
  select: string
  /** The file's own total for reconciliation: the column the provider invoices on, summed exactly. */
  rawCost: string
  /** Which mapped column must add up to rawCost: Azure's amortized file is an amortized total. */
  reconcileWith: 'BilledCost' | 'EffectiveCost'
}

const CHARGE_PERIOD_END_FROM_START = (start: string) => `${start} + INTERVAL 1 DAY`

export function mapping(m: MappingInput): Mapping {
  switch (m.format) {
    case 'focus': return focus(m)
    case 'aws-cur2': return awsCur2(m)
    case 'azure-actual':
    case 'azure-amortized': return azure(m)
    case 'gcp-billing': return google(m)
    case 'oci-cost': return oci(m)
  }
}

/** FOCUS 1.0–1.5: names already match; ProviderName became ServiceProviderName in 1.3. */
function focus({ headers, source, sourceName, format }: MappingInput): Mapping {
  const { col } = picker(headers)
  const cat = col('ChargeCategory')
  const cls = col('ChargeClass')
  const select = `SELECT
    ${col('ServiceProviderName', 'ProviderName')} AS ProviderName,
    ${col('BillingAccountId')}, ${col('BillingAccountName')}, ${col('SubAccountId')}, ${col('SubAccountName')},
    ${col('BillingCurrency')},
    ${ts(col('BillingPeriodStart'))}, ${ts(col('ChargePeriodStart'))}, ${ts(col('ChargePeriodEnd'))},
    ${cat} AS ChargeCategory, ${cls} AS ChargeClass, ${col('ChargeDescription')},
    ${col('ServiceName')}, ${col('RegionId', 'RegionName')} AS RegionId, ${col('ResourceId')}, ${col('ResourceName')}, ${col('Tags')},
    ${col('CommitmentDiscountId')}, ${col('CommitmentDiscountName')}, ${col('CommitmentDiscountType')}, ${col('CommitmentDiscountStatus')},
    ${money(col('ConsumedQuantity'))}, ${col('ConsumedUnit')},
    ${money(col('BilledCost'))}, ${money(col('EffectiveCost'))}, ${money(col('ListCost'))}, ${col('InvoiceId')}, ${ts(col('x_CommitmentEndDate'))} AS x_CommitmentEndDate,
    CASE WHEN ${is(cls, 'Correction')} THEN 'refund' WHEN ${is(cat, 'Usage')} THEN 'usage' WHEN ${is(cat, 'Purchase')} THEN 'purchase'
      WHEN ${is(cat, 'Tax')} THEN 'tax' WHEN ${is(cat, 'Credit')} THEN 'credit' ELSE 'adjustment' END AS x_ChargeKind,
    ${lit(sourceName)} AS x_SourceFile, ${lit(format)} AS x_SourceFormat
  FROM ${source}`
  return { select, rawCost: money(col('BilledCost')), reconcileWith: 'BilledCost' }
}

/** AWS Cost and Usage Report 2.0 (Data Exports, CSV or Parquet). */
function awsCur2({ headers, source, sourceName, format }: MappingInput): Mapping {
  const { col } = picker(headers)
  const type = col('line_item_line_item_type')
  const unblended = money(col('line_item_unblended_cost'))
  const zero = '0::DECIMAL(38,10)'
  const product = col('product')
  // Service name: the product map's product_name (CUR 2.0 writes maps as {"key":"value"} or {key=value}),
  // then the service code, then the line item's product code.
  const productName = `NULLIF(REGEXP_EXTRACT(COALESCE(${product}, ''), '"?product_name"?\\s*[:=]\\s*"?([^",}]+)', 1), '')`
  const riArn = col('reservation_reservation_a_r_n')
  const spArn = col('savings_plan_savings_plan_a_r_n')
  const select = `SELECT
    'AWS' AS ProviderName,
    ${col('bill_payer_account_id')} AS BillingAccountId, ${col('bill_payer_account_name')} AS BillingAccountName,
    ${col('line_item_usage_account_id')} AS SubAccountId, ${col('line_item_usage_account_name')} AS SubAccountName,
    ${col('line_item_currency_code')} AS BillingCurrency,
    ${ts(col('bill_billing_period_start_date'))} AS BillingPeriodStart,
    ${ts(col('line_item_usage_start_date'))} AS ChargePeriodStart, ${ts(col('line_item_usage_end_date'))} AS ChargePeriodEnd,
    CASE WHEN ${is(type, 'Usage', 'DiscountedUsage', 'SavingsPlanCoveredUsage', 'SavingsPlanNegation')} THEN 'Usage'
      WHEN ${is(type, 'Fee', 'RIFee', 'SavingsPlanUpfrontFee', 'SavingsPlanRecurringFee', 'FlateRateSubscription')} THEN 'Purchase'
      WHEN ${is(type, 'Tax')} THEN 'Tax' WHEN ${is(type, 'Credit', 'Discount', 'BundledDiscount', 'Refund')} THEN 'Credit' ELSE 'Adjustment' END AS ChargeCategory,
    CASE WHEN ${is(type, 'Refund')} THEN 'Correction' END AS ChargeClass,
    ${col('line_item_line_item_description')} AS ChargeDescription,
    COALESCE(${productName}, ${col('product_servicecode')}, ${col('line_item_product_code')}) AS ServiceName,
    ${col('product_region_code')} AS RegionId,
    ${col('line_item_resource_id')} AS ResourceId,
    NULLIF(REGEXP_EXTRACT(COALESCE(${col('line_item_resource_id')}, ''), '([^/:]+)$', 1), '') AS ResourceName,
    ${col('resource_tags', 'tags')} AS Tags,
    CASE WHEN ${is(type, 'DiscountedUsage', 'RIFee')} OR (${is(type, 'Fee')} AND ${riArn} IS NOT NULL) THEN ${riArn} WHEN ${is(type, 'SavingsPlanCoveredUsage', 'SavingsPlanRecurringFee', 'SavingsPlanUpfrontFee', 'SavingsPlanNegation')} THEN ${spArn} END AS CommitmentDiscountId,
    NULL::VARCHAR AS CommitmentDiscountName,
    CASE WHEN ${is(type, 'DiscountedUsage', 'RIFee')} OR (${is(type, 'Fee')} AND ${riArn} IS NOT NULL) THEN 'Reservation' WHEN ${is(type, 'SavingsPlanCoveredUsage', 'SavingsPlanRecurringFee', 'SavingsPlanUpfrontFee', 'SavingsPlanNegation')} THEN 'Savings Plan' END AS CommitmentDiscountType,
    CASE WHEN ${is(type, 'DiscountedUsage', 'SavingsPlanCoveredUsage')} THEN 'Used' END AS CommitmentDiscountStatus,
    CASE WHEN ${is(type, 'Usage', 'DiscountedUsage', 'SavingsPlanCoveredUsage')} THEN ${money(col('line_item_usage_amount'))} END AS ConsumedQuantity,
    ${col('pricing_unit')} AS ConsumedUnit,
    ${unblended} AS BilledCost,
    CASE
      WHEN ${is(type, 'SavingsPlanCoveredUsage')} THEN ${money(col('savings_plan_savings_plan_effective_cost'))}
      WHEN ${is(type, 'SavingsPlanRecurringFee')} THEN ${money(col('savings_plan_total_commitment_to_date'))} - ${money(col('savings_plan_used_commitment'))}
      WHEN ${is(type, 'SavingsPlanNegation', 'SavingsPlanUpfrontFee')} THEN ${zero}
      WHEN ${is(type, 'DiscountedUsage')} THEN ${money(col('reservation_effective_cost'))}
      WHEN ${is(type, 'RIFee')} THEN COALESCE(${money(col('reservation_unused_amortized_upfront_fee_for_billing_period'))}, ${zero}) + COALESCE(${money(col('reservation_unused_recurring_fee'))}, ${zero})
      WHEN ${is(type, 'Fee')} AND ${riArn} IS NOT NULL THEN ${zero}
      ELSE ${unblended} END AS EffectiveCost,
    ${money(col('pricing_public_on_demand_cost'))} AS ListCost,
    ${col('bill_invoice_id')} AS InvoiceId,
    COALESCE(${ts(col('reservation_end_time'))}, ${ts(col('savings_plan_end_time'))}) AS x_CommitmentEndDate,
    CASE WHEN ${is(type, 'Refund')} THEN 'refund' WHEN ${is(type, 'Tax')} THEN 'tax' WHEN ${is(type, 'Credit', 'Discount', 'BundledDiscount')} THEN 'credit'
      WHEN ${is(type, 'Fee', 'RIFee', 'SavingsPlanUpfrontFee', 'SavingsPlanRecurringFee', 'FlateRateSubscription')} THEN 'purchase'
      WHEN ${is(type, 'Usage', 'DiscountedUsage', 'SavingsPlanCoveredUsage', 'SavingsPlanNegation')} THEN 'usage' ELSE 'adjustment' END AS x_ChargeKind,
    ${lit(sourceName)} AS x_SourceFile, ${lit(format)} AS x_SourceFormat
  FROM ${source}`
  return { select, rawCost: unblended, reconcileWith: 'BilledCost' }
}

/**
 * Azure cost details, actual or amortized (EA and MCA), following Microsoft's FOCUS conversion rules. When a
 * project has both datasets for the same billing period, combine() in ./import.ts keeps all amortized rows and only
 * the reservation and savings plan purchases and refunds from the actual rows, as Microsoft describes.
 */
function azure({ headers, source, sourceName, format }: MappingInput): Mapping {
  const { col, has } = picker(headers)
  const mca = has('CostInPricingCurrency') || has('ProductId') || has('costInUsd')
  const cost = money(col('CostInBillingCurrency', 'Cost', 'PreTaxCost'))
  const chargeType = col('ChargeType')
  const pricingModel = col('PricingModel')
  const commitment = is(pricingModel, 'Reservation', 'SavingsPlan')
  const benefitId = col('BenefitId', 'ReservationId')
  const date = ts(col('Date', 'UsageDateTime'))
  const resourceId = col('ResourceId', 'InstanceId')
  const tags = col('Tags')
  const zero = '0::DECIMAL(38,10)'
  const select = `SELECT
    'Microsoft' AS ProviderName,
    ${mca ? col('BillingProfileId') : col('BillingAccountId')} AS BillingAccountId,
    ${mca ? col('BillingProfileName') : col('BillingAccountName')} AS BillingAccountName,
    ${col('SubscriptionId', 'SubscriptionGuid')} AS SubAccountId, ${col('SubscriptionName')} AS SubAccountName,
    ${col('BillingCurrency', 'BillingCurrencyCode', 'Currency')} AS BillingCurrency,
    ${ts(col('BillingPeriodStartDate'))} AS BillingPeriodStart,
    ${date} AS ChargePeriodStart, ${CHARGE_PERIOD_END_FROM_START(date)} AS ChargePeriodEnd,
    CASE WHEN ${is(chargeType, 'Usage', 'Purchase', 'Credit', 'Tax')} THEN ${chargeType}
      WHEN ${is(chargeType, 'UnusedReservation', 'UnusedSavingsPlan')} THEN 'Usage'
      WHEN ${is(chargeType, 'Refund')} THEN 'Purchase' ELSE 'Adjustment' END AS ChargeCategory,
    CASE WHEN ${is(chargeType, 'Refund')} THEN 'Correction' END AS ChargeClass,
    ${col('ProductName', 'MeterName')} AS ChargeDescription,
    ${col('ServiceName', 'MeterCategory', 'ConsumedService')} AS ServiceName,
    NULLIF(REPLACE(LOWER(${col('ResourceLocationNormalized', 'ResourceLocation', 'Location')}), ' ', ''), '') AS RegionId,
    ${resourceId} AS ResourceId,
    COALESCE(${col('ResourceName')}, NULLIF(REGEXP_EXTRACT(COALESCE(${resourceId}, ''), '([^/]+)$', 1), '')) AS ResourceName,
    CASE WHEN ${tags} IS NULL THEN NULL WHEN LEFT(${tags}, 1) = '{' THEN ${tags} ELSE '{' || ${tags} || '}' END AS Tags,
    ${benefitId} AS CommitmentDiscountId, ${col('BenefitName', 'ReservationName')} AS CommitmentDiscountName,
    CASE WHEN LOWER(COALESCE(${benefitId}, '')) LIKE '%/microsoft.capacity/%' THEN 'Reservation'
      WHEN LOWER(COALESCE(${benefitId}, '')) LIKE '%/microsoft.billingbenefits/%' THEN 'Savings Plan'
      WHEN ${is(pricingModel, 'Reservation')} THEN 'Reservation' WHEN ${is(pricingModel, 'SavingsPlan')} THEN 'Savings Plan' END AS CommitmentDiscountType,
    CASE WHEN ${is(chargeType, 'UnusedReservation', 'UnusedSavingsPlan')} THEN 'Unused' WHEN ${commitment} THEN 'Used' END AS CommitmentDiscountStatus,
    CASE WHEN ${is(chargeType, 'Usage')} THEN ${money(col('Quantity', 'UsageQuantity'))} END AS ConsumedQuantity,
    ${col('UnitOfMeasure')} AS ConsumedUnit,
    CASE WHEN (${is(chargeType, 'Usage')} AND ${commitment}) OR ${is(chargeType, 'UnusedReservation', 'UnusedSavingsPlan')} THEN ${zero} ELSE ${cost} END AS BilledCost,
    CASE WHEN ${is(chargeType, 'Purchase', 'Refund')} AND ${commitment} THEN ${zero} ELSE ${cost} END AS EffectiveCost,
    ${money(col('PaygCostInBillingCurrency'))} AS ListCost,
    ${col('InvoiceId')} AS InvoiceId,
    NULL::TIMESTAMP AS x_CommitmentEndDate,
    CASE WHEN ${is(chargeType, 'Refund')} THEN 'refund' WHEN ${is(chargeType, 'Tax')} THEN 'tax' WHEN ${is(chargeType, 'Credit')} THEN 'credit'
      WHEN ${is(chargeType, 'Purchase')} THEN 'purchase' WHEN ${is(chargeType, 'Usage', 'UnusedReservation', 'UnusedSavingsPlan')} THEN 'usage' ELSE 'adjustment' END AS x_ChargeKind,
    ${lit(sourceName)} AS x_SourceFile, ${lit(format)} AS x_SourceFormat
  FROM ${source}`
  return { select, rawCost: cost, reconcileWith: format === 'azure-amortized' ? 'EffectiveCost' : 'BilledCost' }
}

/**
 * Google Cloud billing export (BigQuery standard or detailed usage cost table). ./google.ts has already flattened
 * each export row into a "cost" line and one "credit" line per credit, with gcp_ column names, so BilledCost adds
 * up to Google's own total, cost plus credits.
 */
function google({ headers, source, sourceName, format }: MappingInput): Mapping {
  const { col } = picker(headers)
  const line = col('gcp_line')
  const costType = col('gcp_cost_type')
  const amount = money(col('gcp_amount'))
  const credit = is(line, 'credit')
  const creditType = col('gcp_credit_type')
  const month = col('gcp_invoice_month')
  const select = `SELECT
    'Google Cloud' AS ProviderName,
    ${col('gcp_billing_account_id')} AS BillingAccountId, NULL::VARCHAR AS BillingAccountName,
    ${col('gcp_project_id')} AS SubAccountId, ${col('gcp_project_name')} AS SubAccountName,
    ${col('gcp_currency')} AS BillingCurrency,
    TRY_STRPTIME(${month} || '01', '%Y%m%d') AS BillingPeriodStart,
    ${ts(col('gcp_usage_start_time'))} AS ChargePeriodStart, ${ts(col('gcp_usage_end_time'))} AS ChargePeriodEnd,
    CASE WHEN ${credit} THEN 'Credit' WHEN ${is(costType, 'tax')} THEN 'Tax' WHEN ${is(costType, 'adjustment', 'rounding error')} THEN 'Adjustment' ELSE 'Usage' END AS ChargeCategory,
    CASE WHEN NOT ${credit} AND ${is(costType, 'adjustment')} THEN 'Correction' END AS ChargeClass,
    CASE WHEN ${credit} THEN COALESCE(${col('gcp_credit_name')}, ${creditType}) WHEN ${is(costType, 'adjustment')} THEN COALESCE(${col('gcp_adjustment_description')}, ${col('gcp_sku_description')}) ELSE ${col('gcp_sku_description')} END AS ChargeDescription,
    ${col('gcp_service_description')} AS ServiceName,
    ${col('gcp_region', 'gcp_location')} AS RegionId,
    ${col('gcp_resource_name')} AS ResourceId,
    NULLIF(REGEXP_EXTRACT(COALESCE(${col('gcp_resource_name')}, ''), '([^/]+)$', 1), '') AS ResourceName,
    ${col('gcp_labels')} AS Tags,
    CASE WHEN ${credit} AND ${is(creditType, 'COMMITTED_USAGE_DISCOUNT', 'COMMITTED_USAGE_DISCOUNT_DOLLAR_BASE')} THEN ${col('gcp_credit_id')} END AS CommitmentDiscountId,
    CASE WHEN ${credit} AND ${is(creditType, 'COMMITTED_USAGE_DISCOUNT', 'COMMITTED_USAGE_DISCOUNT_DOLLAR_BASE')} THEN ${col('gcp_credit_name')} END AS CommitmentDiscountName,
    CASE WHEN ${credit} AND ${is(creditType, 'COMMITTED_USAGE_DISCOUNT', 'COMMITTED_USAGE_DISCOUNT_DOLLAR_BASE')} THEN 'Committed use discount' END AS CommitmentDiscountType,
    NULL::VARCHAR AS CommitmentDiscountStatus,
    CASE WHEN NOT ${credit} AND NOT ${is(costType, 'tax', 'adjustment', 'rounding error')} THEN ${money(col('gcp_usage_amount_in_pricing_units'))} END AS ConsumedQuantity,
    CASE WHEN NOT ${credit} THEN ${col('gcp_pricing_unit')} END AS ConsumedUnit,
    ${amount} AS BilledCost, ${amount} AS EffectiveCost,
    CASE WHEN NOT ${credit} THEN ${money(col('gcp_cost_at_list'))} END AS ListCost,
    NULL::VARCHAR AS InvoiceId, NULL::TIMESTAMP AS x_CommitmentEndDate,
    CASE WHEN ${credit} THEN 'credit' WHEN ${is(costType, 'tax')} THEN 'tax' WHEN ${is(costType, 'adjustment', 'rounding error')} THEN 'adjustment' ELSE 'usage' END AS x_ChargeKind,
    ${lit(sourceName)} AS x_SourceFile, ${lit(format)} AS x_SourceFormat
  FROM ${source}`
  return { select, rawCost: amount, reconcileWith: 'BilledCost' }
}

/**
 * OCI cost report (the CSV.gz files on OCI's Cost and Usage Reports page; not the FOCUS report, which reads as
 * FOCUS). Corrections are their own rows (lineItem/isCorrection), so summing cost/myCost over every row gives the
 * corrected total. Tags are one column each (tags/<namespace>.<key>), gathered into one JSON object.
 */
function oci({ headers, source, sourceName, format }: MappingInput): Mapping {
  const { col } = picker(headers)
  const cost = money(col('cost/myCost'))
  const start = ts(col('lineItem/intervalUsageStart'))
  const correction = is(col('lineItem/isCorrection'), 'true', 'y', 'yes', '1')
  // JSON text built by hand: the engine is locked and has no JSON extension.
  const jsonStr = (x: string) => `'"' || replace(replace(replace(replace(replace(${x}, '\\', '\\\\'), '"', '\\"'), chr(10), '\\n'), chr(13), '\\r'), chr(9), '\\t') || '"'`
  const tagCols = headers.filter((h) => /^tags\//i.test(h))
  const tags = tagCols.length
    ? `NULLIF('{' || array_to_string(list_filter([${tagCols.map((h) => `CASE WHEN NULLIF(TRIM(${ident(h)}), '') IS NOT NULL THEN ${jsonStr(lit(h.replace(/^tags\//i, '')))} || ':' || ${jsonStr(`TRIM(${ident(h)})`)} END`).join(', ')}], x -> x IS NOT NULL), ',') || '}', '{}')`
    : 'NULL::VARCHAR'
  const select = `SELECT
    'Oracle Cloud Infrastructure' AS ProviderName,
    ${col('lineItem/tenantId')} AS BillingAccountId, NULL::VARCHAR AS BillingAccountName,
    ${col('product/compartmentId')} AS SubAccountId, ${col('product/compartmentName')} AS SubAccountName,
    ${col('cost/currencyCode')} AS BillingCurrency,
    date_trunc('month', ${start}) AS BillingPeriodStart,
    ${start} AS ChargePeriodStart, ${ts(col('lineItem/intervalUsageEnd'))} AS ChargePeriodEnd,
    'Usage' AS ChargeCategory,
    CASE WHEN ${correction} THEN 'Correction' END AS ChargeClass,
    ${col('product/description')} AS ChargeDescription,
    ${col('product/service')} AS ServiceName,
    ${col('product/region')} AS RegionId,
    ${col('product/resourceId')} AS ResourceId, NULL::VARCHAR AS ResourceName,
    ${tags} AS Tags,
    NULL::VARCHAR AS CommitmentDiscountId, NULL::VARCHAR AS CommitmentDiscountName, NULL::VARCHAR AS CommitmentDiscountType, NULL::VARCHAR AS CommitmentDiscountStatus,
    ${money(col('usage/billedQuantity'))} AS ConsumedQuantity, ${col('cost/skuUnitDescription', 'cost/billingUnitReadable')} AS ConsumedUnit,
    ${cost} AS BilledCost, ${cost} AS EffectiveCost, NULL::DECIMAL(38,10) AS ListCost,
    NULL::VARCHAR AS InvoiceId, NULL::TIMESTAMP AS x_CommitmentEndDate,
    CASE WHEN ${correction} THEN 'refund' ELSE 'usage' END AS x_ChargeKind,
    ${lit(sourceName)} AS x_SourceFile, ${lit(format)} AS x_SourceFormat
  FROM ${source}`
  return { select, rawCost: cost, reconcileWith: 'BilledCost' }
}
