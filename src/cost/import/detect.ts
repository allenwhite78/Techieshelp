/** Which export a file is, from its column names alone (and, for Azure, which of its two datasets). */
import type { CostFormat } from '../model'

export type Detection = { format: CostFormat | 'azure'; version?: string } | { unsupported: string }

export function detectFormat(headers: string[]): Detection {
  const h = new Set(headers.map((x) => x.toLowerCase()))
  const has = (...cols: string[]) => cols.every((c) => h.has(c.toLowerCase()))
  if (has('BilledCost', 'EffectiveCost', 'ChargePeriodStart')) {
    const version = has('ServiceProviderName') ? '1.3 or later' : has('ChargeClass') ? '1.0–1.2' : '1.0 preview'
    return { format: 'focus', version }
  }
  if (has('line_item_unblended_cost', 'bill_billing_period_start_date')) return { format: 'aws-cur2' }
  if (has('lineItem/UnblendedCost') || has('lineitem_unblendedcost')) return { unsupported: 'This is a legacy AWS Cost and Usage Report. Export CUR 2.0 or FOCUS from AWS Data Exports instead (both work here).' }
  if (has('ChargeType') && (has('CostInBillingCurrency') || has('Cost') || has('PreTaxCost')) && (has('SubscriptionId') || has('SubscriptionName') || has('MeterCategory'))) return { format: 'azure' }
  if (has('Cost', 'Service description', 'SKU description') || has('cost', 'service.description')) return { unsupported: 'Google Cloud billing exports are coming in a later release. A FOCUS export from BigQuery works now.' }
  return { unsupported: 'We couldn’t recognise this file. Supported: FOCUS exports (any version from 1.0), AWS CUR 2.0, and Azure cost details (actual or amortized).' }
}
