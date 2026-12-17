# Cloud Cost Explorer: column mappings (version 1)

How each supported export becomes the studio's `costs` table (FOCUS column names). Code: `mappings.ts`. **Every source column used in the code is named here** (`mappings.test.ts` checks), with the provider's documentation and the date it was last checked. Change both together, bump the version, and re-check the links.

Version 4, 16 Dec 2026 (adds OCI cost reports). Version 3, 16 Dec 2026 (adds the Google Cloud billing export). Version 2, 14 Dec 2026 (adds x_CommitmentEndDate). Version 1, 14 Dec 2026. Checked by build chat 1 on 14 Dec 2026.

## Rules for every format

- Files are read with every column as text. Money is cast to `DECIMAL(38,10)` (exact; scientific notation such as `1.23E-5` is accepted). A value that can't be read stays NULL and is counted as an unreadable row in the reconciliation line.
- Dates: ISO 8601 with or without seconds (`2024-01-01T00:00Z` and `2024-01-01T00:00:00Z`), `YYYY-MM-DD`, and Azure's `MM/DD/YYYY`. All are treated as UTC.
- **Reconciliation:** the file's own total of the column the provider invoices on must equal the imported total to the penny, or nothing is imported. Rows without a readable date are kept and counted in totals, and the reconciliation line says how many and what they're worth.
- `x_ChargeKind` (usage, purchase, tax, credit, refund, adjustment) drives the "include credits, refunds and tax" switches.
- `x_CommitmentEndDate` comes from AWS CUR 2.0 only. Azure cost details don't carry commitment end dates, and FOCUS has no standard column for them; a FOCUS file with our own custom column `x_CommitmentEndDate` (custom columns start `x_` in FOCUS; our sample has one) is read. Otherwise the reader enters end dates in the commitments view.

## FOCUS (1.0 to 1.5)

Source: FOCUS specification and column library, https://focus.finops.org/docs/specification/v1-5/ and https://focus.finops.org/docs/column-library/ (checked 14 Dec 2026; 1.5 ratified 3 Dec 2026).

Columns are taken by their FOCUS names: BillingAccountId, BillingAccountName, SubAccountId, SubAccountName, BillingCurrency, BillingPeriodStart, ChargePeriodStart, ChargePeriodEnd, ChargeCategory, ChargeClass, ChargeDescription, ServiceName, RegionId (or RegionName), ResourceId, ResourceName, Tags, CommitmentDiscountId, CommitmentDiscountName, CommitmentDiscountType, CommitmentDiscountStatus, ConsumedQuantity, ConsumedUnit, BilledCost, EffectiveCost, ListCost, InvoiceId.

- **ProviderName:** ServiceProviderName (1.3 and later), else ProviderName (1.0–1.2).
- **Reconciles on** BilledCost.
- **x_ChargeKind:** ChargeClass "Correction" → refund; otherwise from ChargeCategory.
- Version shown to the reader: "1.3 or later" when ServiceProviderName is present, "1.0–1.2" when ChargeClass is, else "1.0 preview".

## AWS Cost and Usage Report 2.0 (Data Exports)

Sources (checked 14 Dec 2026):
- Line item columns: https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-cur2-line-item.html
- Bill columns: https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-cur2-bill.html
- Product columns: https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-cur2-product.html
- Reservation columns: https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-cur2-reservation.html
- Savings plan columns: https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-cur2-savings-plan.html
- Amortized cost definition: https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-cur-dashboard.html (amortized_cost)

| FOCUS column | CUR 2.0 source |
|---|---|
| ProviderName | "AWS" |
| BillingAccountId, BillingAccountName | bill_payer_account_id, bill_payer_account_name |
| SubAccountId, SubAccountName | line_item_usage_account_id, line_item_usage_account_name |
| BillingCurrency | line_item_currency_code |
| BillingPeriodStart | bill_billing_period_start_date |
| ChargePeriodStart, ChargePeriodEnd | line_item_usage_start_date, line_item_usage_end_date (end exclusive) |
| ChargeCategory | from line_item_line_item_type: Usage, DiscountedUsage, SavingsPlanCoveredUsage, SavingsPlanNegation → Usage; Fee, RIFee, SavingsPlanUpfrontFee, SavingsPlanRecurringFee, FlateRateSubscription → Purchase; Tax → Tax; Credit, Discount, BundledDiscount, Refund → Credit; anything else → Adjustment |
| ChargeClass | "Correction" for Refund |
| ChargeDescription | line_item_line_item_description |
| ServiceName | the `product_name` key of the product map (written as `{"key":"value"}` or `{key=value}`), else product_servicecode, else line_item_product_code |
| RegionId | product_region_code |
| ResourceId | line_item_resource_id; ResourceName is its last segment |
| Tags | resource_tags (else tags), as written |
| CommitmentDiscountId | reservation_reservation_a_r_n for DiscountedUsage, RIFee and a reservation's Fee; savings_plan_savings_plan_a_r_n for the Savings Plan line types |
| CommitmentDiscountType, Status | Reservation or Savings Plan from the line type; Status "Used" on covered usage |
| ConsumedQuantity, ConsumedUnit | line_item_usage_amount (usage lines only), pricing_unit |
| **BilledCost** (reconciles) | line_item_unblended_cost: what the invoice totals, including discount, credit, refund and tax lines |
| **EffectiveCost** | SavingsPlanCoveredUsage → savings_plan_savings_plan_effective_cost; SavingsPlanRecurringFee → savings_plan_total_commitment_to_date − savings_plan_used_commitment; SavingsPlanNegation and SavingsPlanUpfrontFee → 0; DiscountedUsage → reservation_effective_cost; RIFee → reservation_unused_amortized_upfront_fee_for_billing_period + reservation_unused_recurring_fee (the unused part; the used part is on DiscountedUsage); Fee for a reservation → 0; everything else → line_item_unblended_cost |
| ListCost | pricing_public_on_demand_cost |
| InvoiceId | bill_invoice_id (blank until the bill is final) |
| x_CommitmentEndDate | reservation_end_time, else savings_plan_end_time (when the commitment ends; shown in the commitments view) |

Known limits: AWS doesn't provide the amortized upfront fields for Dedicated Host reservations, so their amortized cost is understated. Net (after-discount) columns are not used: discounts appear as their own lines in unblended cost. Legacy CUR (`lineItem/UnblendedCost` style) is refused with a message to export CUR 2.0 or FOCUS.

## Azure cost details (EA and MCA; actual and amortized)

Sources (checked 14 Dec 2026):
- Fields: https://learn.microsoft.com/en-us/azure/cost-management-billing/automate/understand-usage-details-fields
- Microsoft's conversion to FOCUS (rules followed here): https://learn.microsoft.com/cloud-computing/finops/focus/convert

| FOCUS column | Azure source |
|---|---|
| ProviderName | "Microsoft" |
| BillingAccountId, BillingAccountName | EA: BillingAccountId, BillingAccountName. MCA (detected by CostInPricingCurrency, ProductId or costInUsd): BillingProfileId, BillingProfileName |
| SubAccountId, SubAccountName | SubscriptionId (or SubscriptionGuid), SubscriptionName |
| BillingCurrency | BillingCurrency, else BillingCurrencyCode, else Currency |
| BillingPeriodStart | BillingPeriodStartDate |
| ChargePeriodStart, ChargePeriodEnd | Date (or UsageDateTime); end = start + 1 day |
| ChargeCategory | ChargeType: Usage, Purchase, Credit, Tax as is; UnusedReservation, UnusedSavingsPlan → Usage; Refund → Purchase; else Adjustment |
| ChargeClass | "Correction" for Refund |
| ChargeDescription | ProductName, else MeterName |
| ServiceName | ServiceName, else MeterCategory, else ConsumedService. **Deviation:** Microsoft maps ConsumedService and ResourceType through its services data file; we don't ship that file yet |
| RegionId | ResourceLocationNormalized, else ResourceLocation, else Location; lower case, spaces removed |
| ResourceId, ResourceName | ResourceId (or InstanceId); ResourceName, else the last segment of ResourceId |
| Tags | Tags, wrapped in `{ }` when the export leaves them off |
| CommitmentDiscountId, Name | BenefitId (or ReservationId), BenefitName (or ReservationName) |
| CommitmentDiscountType | `/microsoft.capacity/` in the id → Reservation; `/microsoft.billingbenefits/` → Savings Plan; else from PricingModel |
| CommitmentDiscountStatus | UnusedReservation, UnusedSavingsPlan → Unused; PricingModel Reservation or SavingsPlan → Used |
| ConsumedQuantity, ConsumedUnit | Quantity (or UsageQuantity) on Usage rows, UnitOfMeasure |
| Cost | CostInBillingCurrency, else Cost, else PreTaxCost |
| **BilledCost** | Cost, except 0 for Usage with PricingModel Reservation or SavingsPlan (Microsoft's rule) and **0 for UnusedReservation and UnusedSavingsPlan** (our addition: those rows spread a purchase that the actual dataset already bills, so counting them would double the invoice) |
| **EffectiveCost** | Cost, except 0 for Purchase and Refund with PricingModel Reservation or SavingsPlan (Microsoft's rule) |
| ListCost | PaygCostInBillingCurrency (MCA only) |
| InvoiceId | InvoiceId (MCA and pay-as-you-go) |

**Actual or amortized:** the reader can say which; otherwise we guess. Only the amortized dataset has UnusedReservation or UnusedSavingsPlan rows, or a cost on reservation-covered usage. With no reservations or savings plans the two datasets are the same, so "actual" is right either way. An actual file reconciles on BilledCost; an amortized file reconciles on EffectiveCost.

**Both datasets for the same billing account and period:** keep every amortized row, and from the actual rows keep only reservation and savings plan purchases and refunds (Microsoft's rule). Together, BilledCost equals the actual invoice and EffectiveCost equals the amortized total (tested). Rows set aside come back if the amortized file is removed.

## Google Cloud billing export (BigQuery standard or detailed usage cost table)

Sources (checked 16 Dec 2026):
- Fields: https://docs.cloud.google.com/billing/docs/how-to/export-data-bigquery-tables/standard-usage (the detailed table adds `resource.name`: https://docs.cloud.google.com/billing/docs/how-to/export-data-bigquery-tables/detailed-usage)
- Getting the table into a file: https://docs.cloud.google.com/bigquery/docs/exporting-data. BigQuery "cannot export nested and repeated data in CSV format", so the reader exports the table as **newline-delimited JSON or Parquet** (gzipped JSON works too). The Cloud Billing cost table CSV and flattened CSVs are refused with this advice: the cost table's invoice header and totals rows aren't documented closely enough to read safely, and a flattened CSV usually loses the credits.

`src/cost/import/google.ts` reads each export row in the browser and writes one **cost line** (the row's `cost`) and one **credit line** per entry in its `credits` list (the credit's `amount`), so the file's total is Google's own total: summed `cost` plus summed `credits.amount`. These lines use our own column names:

| Our column | Export field |
|---|---|
| gcp_line | "cost" or "credit" |
| gcp_amount | cost (cost line), credits.amount (credit line) |
| gcp_billing_account_id | billing_account_id |
| gcp_invoice_month | invoice.month (YYYYMM) |
| gcp_cost_type | cost_type: regular, tax, adjustment, rounding error |
| gcp_currency | currency |
| gcp_service_id, gcp_service_description | service.id, service.description |
| gcp_sku_id, gcp_sku_description | sku.id, sku.description |
| gcp_usage_start_time, gcp_usage_end_time | usage_start_time, usage_end_time ("YYYY-MM-DD HH:MM:SS UTC" in JSON, timestamps in Parquet) |
| gcp_project_id, gcp_project_name | project.id, project.name |
| gcp_region, gcp_location | location.region, location.location |
| gcp_resource_name | resource.name (detailed table only) |
| gcp_labels | labels (key and value pairs), written as a JSON object |
| gcp_usage_amount_in_pricing_units, gcp_pricing_unit | usage.amount_in_pricing_units, usage.pricing_unit |
| gcp_cost_at_list | cost_at_list |
| gcp_credit_type, gcp_credit_name, gcp_credit_id | credits.type, credits.full_name (else credits.name), credits.id |
| gcp_adjustment_description | adjustment_info.description |

| FOCUS column | From |
|---|---|
| ProviderName | "Google Cloud" |
| BillingAccountId | gcp_billing_account_id (the export has no account name) |
| SubAccountId, SubAccountName | gcp_project_id, gcp_project_name |
| BillingCurrency | gcp_currency |
| BillingPeriodStart | the first day of gcp_invoice_month |
| ChargePeriodStart, ChargePeriodEnd | gcp_usage_start_time, gcp_usage_end_time |
| ChargeCategory | credit line → Credit; cost_type tax → Tax; adjustment and rounding error → Adjustment; regular → Usage |
| ChargeClass | "Correction" for cost_type adjustment |
| ChargeDescription | credit: gcp_credit_name (else gcp_credit_type); adjustment: gcp_adjustment_description (else SKU); otherwise gcp_sku_description |
| ServiceName | gcp_service_description |
| RegionId | gcp_region, else gcp_location |
| ResourceId, ResourceName | gcp_resource_name, and its last path segment |
| Tags | gcp_labels |
| CommitmentDiscountId, Name, Type | credit lines whose gcp_credit_type is COMMITTED_USAGE_DISCOUNT or COMMITTED_USAGE_DISCOUNT_DOLLAR_BASE: gcp_credit_id, gcp_credit_name, "Committed use discount" |
| ConsumedQuantity, ConsumedUnit | gcp_usage_amount_in_pricing_units on regular cost lines, gcp_pricing_unit |
| **BilledCost** (reconciles), **EffectiveCost** | gcp_amount (credits are their own negative lines) |
| ListCost | gcp_cost_at_list on cost lines |
| InvoiceId, x_CommitmentEndDate | not in the export |

Known limits: commitment fees appear as ordinary usage lines (SKUs named "Commitment …"), so the commitments view shows committed use discount credits, not the fees; and committed use discount end dates aren't in the export, so the reader enters them. Google's own FOCUS export to BigQuery (`gcp_billing_export_focus_…`, https://docs.cloud.google.com/billing/docs/how-to/export-data-bigquery-tables/focus-export) is read as a FOCUS file instead; export it as Parquet so its nested fields survive.

## OCI cost report

Source: https://docs.oracle.com/en-us/iaas/Content/Billing/Concepts/costusagereportsoverview.htm (checked 16 Dec 2026). The files are `.csv.gz`, one per six hours (split at a million records), on OCI's Cost and Usage Reports page. OCI's **FOCUS reports** from the same page are read as FOCUS files.

| FOCUS column | OCI source |
|---|---|
| ProviderName | "Oracle Cloud Infrastructure" |
| BillingAccountId | lineItem/tenantId (the report has no account name) |
| SubAccountId, SubAccountName | product/compartmentId, product/compartmentName |
| BillingCurrency | cost/currencyCode |
| BillingPeriodStart | the first day of the month of lineItem/intervalUsageStart (the report has no billing period column) |
| ChargePeriodStart, ChargePeriodEnd | lineItem/intervalUsageStart, lineItem/intervalUsageEnd |
| ChargeCategory | Usage (the report lists usage only) |
| ChargeClass | "Correction" where lineItem/isCorrection is true. Corrections are new rows; lineItem/backReferenceNo points at the line they amend, so summing every row gives the corrected total |
| ChargeDescription | product/description |
| ServiceName | product/service |
| RegionId | product/region |
| ResourceId | product/resourceId (an OCID; no separate name) |
| Tags | every `tags/` column with a value, as one JSON object keyed by `<namespace>.<key>` |
| ConsumedQuantity, ConsumedUnit | usage/billedQuantity, cost/skuUnitDescription (else cost/billingUnitReadable) |
| **BilledCost** (reconciles), **EffectiveCost** | cost/myCost (OCI: billed quantity × unit price, overage included; cost/myCostOverage is part of it, not added) |
| ListCost, InvoiceId, commitments | not in the report |

x_ChargeKind: corrections → refund, as for FOCUS corrections; everything else → usage. Known limits: the report has no list price, invoice or commitment columns, and no taxes; credits and taxes are on the invoice.
